import * as yup from 'yup';
import { routePaths } from '../../app/routeConfig.js';
import MusicTrackCard from './MusicTrackCard.jsx';
import MusicTrackDetail from './MusicTrackDetail.jsx';

export const musicTrackCrudConfig = {
  apiEndpoint: '/music',
  adminPath: routePaths.adminMusic,
  publicPath: routePaths.publicMusic,
  detailPath: 'musica/:slug',
  backLabel: 'Volver a Música',
  notFoundMessage: 'No encontramos esta pista publicada.',
  title: 'Música',
  cardRenderer: MusicTrackCard,
  detailRenderer: MusicTrackDetail,
  emptyMessage: 'No hay música publicada para estos criterios.',
  columns: [
    { key: 'title', label: 'Título' },
    { key: 'author', label: 'Autor' },
    { key: 'category', label: 'Categoría' },
    { key: 'provider', label: 'Proveedor' },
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
      name: 'author',
      label: 'Autor',
      type: 'text',
      required: true,
      maxLength: 180,
    },
    {
      name: 'categoryId',
      label: 'Categoría',
      type: 'async-select',
      required: true,
      optionsEndpoint: '/music/categories/admin',
      optionsParams: { page: 1, limit: 100, status: 'PUBLISHED' },
    },
    {
      name: 'url',
      label: 'Enlace del reproductor',
      type: 'media-url',
      required: true,
      previewEndpoint: '/music/admin/preview',
    },
    {
      name: 'audioUpload',
      label: 'O subir audio propio',
      type: 'audio-upload',
      targetField: 'url',
      publicIdField: 'audioPublicId',
      uploadEndpoint: '/music/admin/upload',
    },
    {
      name: 'audioPublicId',
      type: 'hidden',
    },
    {
      name: 'notes',
      label: 'Notas',
      type: 'textarea',
      rows: 3,
      maxLength: 2000,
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
    title: yup.string().trim().min(2).max(180).required('El título es obligatorio'),
    author: yup.string().trim().min(1).max(180).required('El autor es obligatorio'),
    categoryId: yup.string().uuid().required('Selecciona una categoría'),
    url: yup.string().trim().url().required('Pega un enlace o sube un audio'),
    audioPublicId: yup.string().trim().max(255).nullable().optional(),
    notes: yup.string().trim().max(2000).optional(),
    techniqueIds: yup.array().of(yup.string().uuid()).max(30).optional(),
    audioUpload: yup.string().optional(),
  }),
  filters: [
    {
      name: 'categoryId',
      label: 'Categoría',
      type: 'async-select',
      optionsEndpoint: '/music/categories',
      optionsParams: { page: 1, limit: 100 },
    },
  ],
};

export const musicCategoryCrudConfig = {
  apiEndpoint: '/music/categories',
  title: 'Categorías de música',
  columns: [
    { key: 'title', label: 'Categoría' },
    { key: 'status', label: 'Estado' },
    { key: 'order', label: 'Orden' },
  ],
  fields: [
    {
      name: 'title',
      label: 'Nombre',
      type: 'text',
      required: true,
      maxLength: 100,
    },
  ],
  schema: yup.object({
    title: yup.string().trim().min(1).max(100).required('El nombre es obligatorio'),
  }),
  filters: [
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
