import { randomUUID } from 'node:crypto';
import {
  Brackets,
  In,
  type DeepPartial,
  type FindOptionsWhere,
  type Repository,
} from 'typeorm';
import * as yup from 'yup';
import { HttpError } from '../HttpError';
import { ContentBase } from './ContentBase';
import { ContentStatus } from './ContentStatus';
import { assertPublicContent } from './publicContent';

export interface PageMeta extends Record<string, unknown> {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PageResult<T> {
  items: T[];
  meta: PageMeta;
}

export interface ReorderItem {
  id: string;
  order: number;
}

export interface ContentServiceConfig<TEntity extends ContentBase> {
  searchFields: readonly (keyof TEntity & string)[];
  filterFields: readonly (keyof TEntity & string)[];
  filterSchemas?: Partial<
    Record<keyof TEntity & string, yup.AnySchema>
  >;
  slugSource: (input: Partial<TEntity>) => string | undefined;
}

export class ContentService<TEntity extends ContentBase> {
  constructor(
    private readonly repository: Repository<TEntity>,
    private readonly config: ContentServiceConfig<TEntity>,
  ) {}

  async listPublic(query: Record<string, unknown>): Promise<PageResult<TEntity>> {
    return this.list(query, true);
  }

  async listAdmin(query: Record<string, unknown>): Promise<PageResult<TEntity>> {
    return this.list(query, false);
  }

  async getPublicBySlug(slug: string): Promise<TEntity> {
    const content = await this.repository.findOne({
      where: { slug } as FindOptionsWhere<TEntity>,
      withDeleted: true,
    });

    if (!content) {
      throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
    }

    return assertPublicContent(content);
  }

  async getAdminById(id: string): Promise<TEntity> {
    const content = await this.repository.findOne({
      where: { id } as FindOptionsWhere<TEntity>,
    });
    if (!content) {
      throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
    }
    return content;
  }

  async create(input: Partial<TEntity>): Promise<TEntity> {
    const slug = await this.makeUniqueSlug(this.config.slugSource(input) ?? '');
    const rawMaxOrder = await this.repository
      .createQueryBuilder('content')
      .select('MAX(content.order)', 'maxOrder')
      .getRawOne<{ maxOrder: string | null }>();
    const order = Number(rawMaxOrder?.maxOrder ?? -1) + 1;
    return this.repository.save(
      this.repository.create(
        { ...input, id: randomUUID(), slug, order } as DeepPartial<TEntity>,
      ),
    );
  }

  async update(id: string, input: Partial<TEntity>): Promise<TEntity> {
    const content = await this.getAdminById(id);
    const slugSource = this.config.slugSource(input);
    const slug = slugSource
      ? await this.makeUniqueSlug(slugSource, id)
      : content.slug;
    Object.assign(content, input, { slug });
    return this.repository.save(content);
  }

  async softDelete(id: string): Promise<void> {
    const result = await this.repository.softDelete(id);
    if (result.affected !== 1) {
      throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
    }
  }

  async setStatus(id: string, status: ContentStatus): Promise<TEntity> {
    const content = await this.getAdminById(id);
    content.status = status;
    return this.repository.save(content);
  }

  async reorder(items: ReorderItem[]): Promise<TEntity[]> {
    const ids = items.map((item) => item.id);
    if (new Set(ids).size !== ids.length) {
      throw new HttpError(400, 'INVALID_ORDER', 'No se permiten IDs repetidos');
    }

    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(this.repository.target);
      const records = await repository.findBy({
        id: In(ids),
      } as FindOptionsWhere<TEntity>);
      if (records.length !== ids.length) {
        throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
      }

      const orderById = new Map(items.map(({ id, order }) => [id, order]));
      for (const record of records) {
        const order = orderById.get(record.id);
        if (order === undefined) {
          throw new HttpError(400, 'INVALID_ORDER', 'Falta el orden de un elemento');
        }
        record.order = order;
      }
      return repository.save(records);
    });
  }

  private async list(
    query: Record<string, unknown>,
    publicOnly: boolean,
  ): Promise<PageResult<TEntity>> {
    const allowedKeys = new Set([
      'page',
      'limit',
      'q',
      ...this.config.filterFields,
      ...(!publicOnly ? ['status'] : []),
    ]);
    const unknownKey = Object.keys(query).find((key) => !allowedKeys.has(key));
    if (unknownKey) {
      throw new HttpError(
        400,
        'INVALID_FILTER',
        `El filtro "${unknownKey}" no está permitido`,
      );
    }

    const queryFields: Record<string, yup.AnySchema> = {
      page: yup.number().integer().min(1).default(1),
      limit: yup.number().integer().min(1).max(100).default(20),
      q: yup.string().trim().max(120).default(''),
      status: yup
        .mixed<ContentStatus>()
        .oneOf([ContentStatus.DRAFT, ContentStatus.PUBLISHED]),
    };
    for (const field of this.config.filterFields) {
      queryFields[field] =
        this.config.filterSchemas?.[field] ?? yup.string().trim().max(120);
    }

    let filters: Record<string, unknown> & {
      page: number;
      limit: number;
      q: string;
      status?: ContentStatus;
    };
    try {
      filters = (await yup.object(queryFields).validate(query, {
        abortEarly: false,
        stripUnknown: true,
      })) as typeof filters;
    } catch (error: unknown) {
      if (error instanceof yup.ValidationError) {
        throw new HttpError(
          400,
          'INVALID_QUERY',
          'Revisa los parámetros de búsqueda',
          error.errors,
        );
      }
      throw error;
    }
    const builder = this.repository.createQueryBuilder('content');

    if (publicOnly) {
      builder.andWhere('content.status = :publishedStatus', {
        publishedStatus: ContentStatus.PUBLISHED,
      });
    } else if (filters.status) {
      builder.andWhere('content.status = :status', { status: filters.status });
    }

    if (filters.q) {
      builder.andWhere(
        new Brackets((search) => {
          for (const field of this.config.searchFields) {
            search.orWhere(`content.${field}::text ILIKE :search`, {
              search: `%${filters.q}%`,
            });
          }
        }),
      );
    }

    for (const field of this.config.filterFields) {
      const value = filters[field];
      if (value !== undefined && value !== '') {
        builder.andWhere(`content.${field} = :${field}`, { [field]: value });
      }
    }

    const [items, total] = await builder
      .orderBy('content.order', 'ASC')
      .addOrderBy('content.createdAt', 'DESC')
      .skip((filters.page - 1) * filters.limit)
      .take(filters.limit)
      .getManyAndCount();

    return {
      items,
      meta: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  }

  private async makeUniqueSlug(source: string, excludeId?: string): Promise<string> {
    const baseSlug =
      source
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 160) || 'contenido';

    for (let suffix = 1; ; suffix += 1) {
      const slug = suffix === 1 ? baseSlug : `${baseSlug}-${suffix}`;
      const existing = await this.repository.findOne({
        where: { slug } as FindOptionsWhere<TEntity>,
        withDeleted: true,
      });
      if (!existing || existing.id === excludeId) return slug;
    }
  }
}
