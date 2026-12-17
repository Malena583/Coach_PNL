import { createContentModule } from '../../common/crud/createContentModule';
import { Service } from './entity/Service';
import {
  createServiceSchema,
  updateServiceSchema,
} from './schema/service.schema';

const serviceModule = createContentModule<Service>({
  path: '/api/services',
  entity: Service,
  searchFields: ['title', 'summary'],
  filterFields: [],
  slugSource: (input) => input.title,
  createSchema: createServiceSchema,
  updateSchema: updateServiceSchema,
  permissions: {
    read: 'service:manage',
    create: 'service:create',
    update: 'service:update',
    delete: 'service:delete',
  },
});

export const contentModule = serviceModule;
