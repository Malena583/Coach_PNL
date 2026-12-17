import { routePaths } from '../../app/routeConfig.js';
import CourseCard from './CourseCard.jsx';
import CourseDetail from './CourseDetail.jsx';
import CourseEnrollmentsAction from './CourseEnrollmentsAction.jsx';
import { courseClientSchema } from './courseSchema.js';

export const courseCrudConfig = {
  apiEndpoint: '/courses',
  adminPath: routePaths.adminCourses,
  publicPath: routePaths.publicCourses,
  detailPath: routePaths.courseDetail,
  backLabel: 'Volver a Cursos',
  notFoundMessage: 'No encontramos este curso publicado.',
  title: 'Cursos',
  headerLabel: 'Formación',
  cardRenderer: CourseCard,
  detailRenderer: CourseDetail,
  itemActionsRenderer: CourseEnrollmentsAction,
  emptyMessage: 'No hay cursos publicados.',
  columns: [
    { key: 'title', label: 'Título' },
    { key: 'summary', label: 'Resumen' },
    { key: 'schedule', label: 'Horario' },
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
      name: 'schedule',
      label: 'Horario',
      type: 'text',
      required: true,
      maxLength: 500,
    },
    {
      name: 'techniqueIds',
      label: 'Técnicas relacionadas',
      type: 'async-multi-select',
      optionsEndpoint: '/techniques/admin',
      optionsParams: { page: 1, limit: 100, status: 'PUBLISHED' },
    },
  ],
  schema: courseClientSchema,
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
