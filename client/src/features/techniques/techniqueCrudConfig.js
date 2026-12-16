import * as yup from 'yup';
import { routePaths } from '../../app/routeConfig.js';
import TechniqueBlocks from './TechniqueBlocks.jsx';
import { techniqueBlocksSchema } from './techniqueBlocksSchema.js';
import TechniqueLibraryItems from '../library/TechniqueLibraryItems.jsx';

const vakValues = ['VISUAL', 'AUDITIVO', 'KINESTESICO', 'MIXTO'];

export const techniqueCrudConfig = {
  apiEndpoint: '/techniques',
  adminPath: routePaths.adminTechniques,
  publicPath: routePaths.publicTechniques,
  detailPath: routePaths.techniqueDetail,
  blocksRenderer: TechniqueBlocks,
  relatedContentRenderer: TechniqueLibraryItems,
  title: 'Técnicas',
  columns: [
    { key: 'title', label: 'Título' },
    { key: 'category', label: 'Categoría' },
    { key: 'vak', label: 'Sistema VAK' },
    { key: 'status', label: 'Estado' },
    { key: 'order', label: 'Orden' },
  ],
  fields: [
    {
      name: 'title',
      label: 'Título',
      type: 'text',
      required: true,
      maxLength: 180,
    },
    {
      name: 'category',
      label: 'Categoría',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'vak',
      label: 'Sistema representacional',
      type: 'select',
      required: true,
      options: vakValues.map((value) => ({ value, label: value })),
    },
    {
      name: 'summary',
      label: 'Resumen',
      type: 'textarea',
      required: true,
      rows: 3,
    },
    { name: 'blocks', label: 'Contenido por bloques', type: 'blocks', required: true },
  ],
  schema: yup.object({
    title: yup
      .string()
      .trim()
      .min(2, 'El título debe tener al menos 2 caracteres')
      .max(180, 'El título no puede superar 180 caracteres')
      .required('El título es obligatorio'),
    category: yup.string().trim().min(1).max(80).required('La categoría es obligatoria'),
    vak: yup
      .string()
      .oneOf(vakValues, 'Selecciona un sistema VAK válido')
      .required('El sistema VAK es obligatorio'),
    summary: yup
      .string()
      .trim()
      .min(1, 'El resumen es obligatorio')
      .max(1000, 'El resumen no puede superar 1000 caracteres')
      .required('El resumen es obligatorio'),
    blocks: techniqueBlocksSchema,
  }),
  filters: [
    {
      name: 'category',
      label: 'Categoría',
      type: 'text',
    },
    {
      name: 'vak',
      label: 'Sistema VAK',
      type: 'select',
      options: [
        { value: '', label: 'Todos' },
        ...vakValues.map((value) => ({ value, label: value })),
      ],
    },
    {
      name: 'status',
      label: 'Estado',
      type: 'select',
      adminOnly: true,
      options: [
        { value: '', label: 'Todos' },
        { value: 'DRAFT', label: 'Borrador' },
        { value: 'PUBLISHED', label: 'Publicado' },
      ],
    },
  ],
};
