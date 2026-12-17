import { Router } from 'express';
import { createContentModule } from '../../common/crud/createContentModule';
import { Course } from './entity/Course';
import {
  createCourseSchema,
  updateCourseSchema,
} from './schema/course.schema';
import enrollmentRouter from './routes/enrollment.routes';

const courseModule = createContentModule<Course>({
  path: '/api/courses',
  entity: Course,
  searchFields: ['title', 'summary'],
  filterFields: [],
  relations: ['techniques'],
  relationIdFields: { techniques: 'techniqueIds' },
  slugSource: (input) => input.title,
  createSchema: createCourseSchema,
  updateSchema: updateCourseSchema,
  permissions: {
    read: 'course:manage',
    create: 'course:create',
    update: 'course:update',
    delete: 'course:delete',
  },
});

const router = Router();
router.use(enrollmentRouter);
router.use(courseModule.router);

export const contentModule = { path: '/api/courses', router };
