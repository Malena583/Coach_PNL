import { routePaths } from '../../app/routeConfig.js';
import ServiceCard from './ServiceCard.jsx';
import ServiceDetail from './ServiceDetail.jsx';
import { serviceClientSchema } from './serviceSchema.js';
import ServiceTurnosAction from './ServiceTurnosAction.jsx';

export const serviceCrudConfig = {
  apiEndpoint: '/services',
  adminPath: routePaths.adminServices,
  publicPath: routePaths.publicServices,
  detailPath: routePaths.serviceDetail,
  backLabel: 'Volver a Al servicio',
  notFoundMessage: 'No encontramos este servicio publicado.',
  title: 'Al servicio',
  headerLabel: 'Servicios profesionales',
  cardRenderer: ServiceCard,
  detailRenderer: ServiceDetail,
  itemActionsRenderer: ServiceTurnosAction,
  emptyMessage: 'No hay servicios publicados.',
  columns: [
    { key: 'title', label: 'Título' },
    { key: 'summary', label: 'Resumen' },
    { key: 'durationMinutes', label: 'Duración (min)' },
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
      name: 'summary',
      label: 'Resumen',
      type: 'textarea',
      required: true,
      rows: 3,
      maxLength: 2000,
    },
    {
      name: 'description',
      label: 'Descripción',
      type: 'textarea',
      required: true,
      rows: 7,
      maxLength: 15000,
    },
    {
      name: 'durationMinutes',
      label: 'Duración (minutos)',
      type: 'number',
      required: true,
      min: 1,
    },
  ],
  schema: serviceClientSchema,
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
