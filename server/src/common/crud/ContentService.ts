import { randomUUID } from 'node:crypto';
import {
  Brackets,
  type EntityTarget,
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

function isContentBase(value: unknown): value is ContentBase {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'deletedAt' in value
  );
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
  filterOperators?: Partial<
    Record<keyof TEntity & string, 'equals' | 'lessThanOrEqual'>
  >;
  slugSource: (input: Partial<TEntity>) => string | undefined;
  relations?: readonly string[];
  requiredPublicRelations?: readonly string[];
  relationIdFields?: Readonly<Record<string, string>>;
  prepareInput?: (input: Partial<TEntity>) => Partial<TEntity> | Promise<Partial<TEntity>>;
  prepareUpdateInput?: (
    previous: TEntity,
    input: Partial<TEntity>,
  ) => Partial<TEntity> | Promise<Partial<TEntity>>;
  afterUpdate?: (
    previous: TEntity,
    updated: TEntity,
  ) => Promise<void>;
  afterDelete?: (deleted: TEntity) => Promise<void>;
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
      relations: [...(this.config.relations ?? [])],
      withDeleted: true,
    });

    if (!content) {
      throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
    }

    const publicContent = assertPublicContent(content);
    for (const relation of this.config.relations ?? []) {
      const related = publicContent[relation as keyof TEntity];
      if (Array.isArray(related)) {
        Object.assign(publicContent, {
          [relation]: related.filter(
            (item: unknown) =>
              !isContentBase(item) ||
              (item.status === ContentStatus.PUBLISHED && !item.deletedAt),
          ),
        });
      } else if (
        isContentBase(related) &&
        (related.status !== ContentStatus.PUBLISHED || related.deletedAt)
      ) {
        throw new HttpError(
          404,
          'CONTENT_NOT_FOUND',
          'Contenido no encontrado',
        );
      }
    }
    return publicContent;
  }

  async getAdminById(id: string): Promise<TEntity> {
    const content = await this.repository.findOne({
      where: { id } as FindOptionsWhere<TEntity>,
      relations: [...(this.config.relations ?? [])],
    });
    if (!content) {
      throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
    }
    return content;
  }

  async create(input: Partial<TEntity>): Promise<TEntity> {
    const preparedInput = await this.prepareInput(input);
    const slug = await this.makeUniqueSlug(
      this.config.slugSource(preparedInput) ?? '',
    );
    const rawMaxOrder = await this.repository
      .createQueryBuilder('content')
      .select('MAX(content.order)', 'maxOrder')
      .getRawOne<{ maxOrder: string | null }>();
    const order = Number(rawMaxOrder?.maxOrder ?? -1) + 1;
    return this.repository.save(
      this.repository.create(
        { ...preparedInput, id: randomUUID(), slug, order } as DeepPartial<TEntity>,
      ),
    );
  }

  async update(id: string, input: Partial<TEntity>): Promise<TEntity> {
    const content = await this.getAdminById(id);
    const previous = { ...content };
    const preparedInput = this.config.prepareUpdateInput
      ? await this.prepareRelations(
          await this.config.prepareUpdateInput(previous, input),
        )
      : await this.prepareInput(input);
    const slugSource = this.config.slugSource(preparedInput);
    const slug = slugSource
      ? await this.makeUniqueSlug(slugSource, id)
      : content.slug;
    Object.assign(content, preparedInput, { slug });
    const updated = await this.repository.save(content);
    await this.config.afterUpdate?.(previous, updated);
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    const content = await this.getAdminById(id);
    const result = await this.repository.softDelete(id);
    if (result.affected !== 1) {
      throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
    }
    await this.config.afterDelete?.(content);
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
    for (const relation of this.config.relations ?? []) {
      if (publicOnly) {
        builder.leftJoinAndSelect(
          `content.${relation}`,
          relation,
          `${relation}.status = :relatedPublishedStatus AND ${relation}.deletedAt IS NULL`,
          { relatedPublishedStatus: ContentStatus.PUBLISHED },
        );
        if (this.config.requiredPublicRelations?.includes(relation)) {
          builder.andWhere(`${relation}.id IS NOT NULL`);
        }
      } else {
        builder.leftJoinAndSelect(`content.${relation}`, relation);
      }
    }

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
        const operator = this.config.filterOperators?.[field] ?? 'equals';
        const comparison = operator === 'lessThanOrEqual' ? '<=' : '=';
        builder.andWhere(`content.${field} ${comparison} :${field}`, {
          [field]: value,
        });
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

  private async prepareInput(input: Partial<TEntity>): Promise<Partial<TEntity>> {
    let preparedInput = input;
    if (this.config.prepareInput) {
      preparedInput = await this.config.prepareInput(input);
    }
    return this.prepareRelations(preparedInput);
  }

  private async prepareRelations(
    preparedInput: Partial<TEntity>,
  ): Promise<Partial<TEntity>> {
    const output = { ...preparedInput } as Record<string, unknown>;

    for (const [relationName, inputName] of Object.entries(
      this.config.relationIdFields ?? {},
    )) {
      if (!(inputName in output)) continue;
      const ids = output[inputName];
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
        throw new HttpError(
          400,
          'INVALID_RELATION',
          'La relación enviada no es válida',
        );
      }
      const relation = this.repository.metadata.findRelationWithPropertyPath(
        relationName,
      );
      if (!relation) {
        throw new Error(`Unknown content relation: ${relationName}`);
      }
      const relatedRepository = this.repository.manager.getRepository<{
        id: string;
      }>(
        relation.inverseEntityMetadata.target as EntityTarget<{ id: string }>,
      );
      const records = ids.length
        ? await relatedRepository.findBy({ id: In(ids) })
        : [];
      if (records.length !== ids.length) {
        throw new HttpError(
          400,
          'INVALID_RELATION',
          'Una o más técnicas relacionadas no existen',
        );
      }
      output[relationName] = records;
      delete output[inputName];
    }

    return output as Partial<TEntity>;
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
