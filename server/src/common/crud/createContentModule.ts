import type { EntityTarget } from 'typeorm';
import * as yup from 'yup';
import { dataSource } from '../../database/dataSource';
import type { Permission } from '../permissions';
import { ContentBase } from './ContentBase';
import { ContentService, type ContentServiceConfig } from './ContentService';
import { createCrudRoutes } from './createCrudRoutes';

export interface ContentModuleConfig<TEntity extends ContentBase>
  extends ContentServiceConfig<TEntity> {
  path: string;
  entity: EntityTarget<TEntity>;
  createSchema: yup.AnyObjectSchema;
  updateSchema: yup.AnyObjectSchema;
  permissions: {
    read: Permission;
    create: Permission;
    update: Permission;
    delete: Permission;
  };
}

export function createContentModule<TEntity extends ContentBase>(
  config: ContentModuleConfig<TEntity>,
) {
  const service = new ContentService(
    dataSource.getRepository(config.entity),
    config,
  );
  const router = createCrudRoutes({
    service,
    createSchema: config.createSchema,
    updateSchema: config.updateSchema,
    permissions: config.permissions,
  });

  return { path: config.path, router };
}
