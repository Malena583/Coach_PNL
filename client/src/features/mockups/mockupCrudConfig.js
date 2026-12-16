import * as yup from 'yup';
import { routePaths } from '../../app/routeConfig.js';
import MockupCard from './MockupCard.jsx';
import MockupDetail from './MockupDetail.jsx';

const plainText = (label, maximum) =>
  yup
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(maximum, `${label} no puede superar ${maximum} caracteres`)
    .test(
      'plain-text',
      `${label} no puede contener HTML`,
      (value) => !value || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    );

export const mockupCrudConfig = {
  apiEndpoint: '/mockups',
  adminPath: routePaths.adminMockups,
  publicPath: routePaths.publicMockups,
  detailPath: routePaths.mockupDetail,
  backLabel: 'Volver a Maquetas',
  notFoundMessage: 'No encontramos esta maqueta publicada.',
  title: 'Maquetas',
  cardRenderer: MockupCard,
  detailRenderer: MockupDetail,
  emptyMessage: 'No hay maquetas publicadas.',
  columns: [
    { key: 'title', label: 'Título' },
    { key: 'type', label: 'Tipo' },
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
      name: 'description',
      label: 'Descripción',
      type: 'textarea',
      required: true,
      rows: 4,
      maxLength: 5000,
    },
    {
      name: 'imageUrl',
      label: 'Archivo de imagen o SVG',
      type: 'image-upload',
      publicIdField: 'imagePublicId',
      assetTokenField: 'imageAssetToken',
      typeField: 'type',
      configEndpoint: '/mockups/admin/upload-config',
      uploadEndpoint: '/mockups/admin/upload',
    },
    {
      name: 'imagePublicId',
      type: 'hidden',
    },
    {
      name: 'imageAssetToken',
      type: 'hidden',
    },
    {
      name: 'techniqueIds',
      label: 'Técnicas relacionadas',
      type: 'async-multi-select',
      optionsEndpoint: '/techniques/admin',
      optionsParams: { page: 1, limit: 100, status: 'PUBLISHED' },
    },
  ],
  schema: yup.object({
    title: plainText('El título', 180).required('El título es obligatorio'),
    description: plainText('La descripción', 5000).required(
      'La descripción es obligatoria',
    ),
    imageUrl: yup.string().trim().url().required('Sube una imagen o un SVG'),
    imagePublicId: yup.string().trim().required('Sube el archivo de la maqueta'),
    imageAssetToken: yup
      .string()
      .max(4096, 'El identificador de carga no es válido')
      .trim()
      .transform((value) => (value === '' ? undefined : value))
      .optional(),
    techniqueIds: yup.array().of(yup.string().uuid()).max(30).optional(),
  }),
  filters: [],
};
