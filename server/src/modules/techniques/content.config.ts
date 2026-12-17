import {
  createContentModule,
  type ContentModuleConfig,
} from '../../common/crud/createContentModule';
import * as yup from 'yup';
import { Technique, TechniqueVak } from './entity/Technique';
import {
  createTechniqueSchema,
  updateTechniqueSchema,
} from './schema/technique.schema';

export const techniqueConfig: ContentModuleConfig<Technique> = {
  path: '/api/techniques',
  entity: Technique,
  searchFields: ['title', 'summary', 'category', 'blocks'],
  filterFields: ['category', 'vak'],
  filterSchemas: {
    category: yup.string().trim().max(80),
    vak: yup
      .mixed<(typeof TechniqueVak)[keyof typeof TechniqueVak]>()
      .oneOf(Object.values(TechniqueVak)),
  },
  relations: ['libraryItems', 'games'],
  slugSource: (input) => input.title,
  createSchema: createTechniqueSchema,
  updateSchema: updateTechniqueSchema,
  permissions: {
    read: 'technique:manage',
    create: 'technique:create',
    update: 'technique:update',
    delete: 'technique:delete',
  },
};

export const contentModule = createContentModule(techniqueConfig);
