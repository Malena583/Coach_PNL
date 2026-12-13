import { Router } from 'express';
import * as yup from 'yup';
import { authorize } from '../middleware/authorize';
import { authenticate } from '../middleware/authenticate';
import { validate, validateParams } from '../middleware/validate';
import type { Permission } from '../permissions';
import type { ContentBase } from './ContentBase';
import { createCrudController } from './createCrudController';
import type { ContentService } from './ContentService';

const idParamsSchema = yup.object({
  id: yup.string().uuid().required(),
});

const slugParamsSchema = yup.object({
  slug: yup.string().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).required(),
});

const orderSchema = yup.object({
  items: yup
    .array()
    .of(
      yup.object({
        id: yup.string().uuid().required(),
        order: yup.number().integer().min(0).required(),
      }),
    )
    .min(1)
    .required(),
});

export interface CrudRouteConfig<TEntity extends ContentBase> {
  service: ContentService<TEntity>;
  createSchema: yup.AnyObjectSchema;
  updateSchema: yup.AnyObjectSchema;
  permissions: {
    read: Permission;
    create: Permission;
    update: Permission;
    delete: Permission;
  };
}

export function createCrudRoutes<TEntity extends ContentBase>(
  config: CrudRouteConfig<TEntity>,
): Router {
  const router = Router();
  const controller = createCrudController(config.service);

  router.get('/admin', authenticate, authorize(config.permissions.read), controller.listAdmin);
  router.get(
    '/admin/:id',
    authenticate,
    authorize(config.permissions.read),
    validateParams(idParamsSchema),
    controller.getAdmin,
  );
  router.post(
    '/admin',
    authenticate,
    authorize(config.permissions.create),
    validate(config.createSchema),
    controller.create,
  );
  router.patch(
    '/admin/order',
    authenticate,
    authorize(config.permissions.update),
    validate(orderSchema),
    controller.reorder,
  );
  router.patch(
    '/admin/:id/publish',
    authenticate,
    authorize(config.permissions.update),
    validateParams(idParamsSchema),
    controller.publish,
  );
  router.patch(
    '/admin/:id/unpublish',
    authenticate,
    authorize(config.permissions.update),
    validateParams(idParamsSchema),
    controller.unpublish,
  );
  router.patch(
    '/admin/:id',
    authenticate,
    authorize(config.permissions.update),
    validateParams(idParamsSchema),
    validate(config.updateSchema),
    controller.update,
  );
  router.delete(
    '/admin/:id',
    authenticate,
    authorize(config.permissions.delete),
    validateParams(idParamsSchema),
    controller.remove,
  );
  router.get('/', controller.listPublic);
  router.get('/:slug', validateParams(slugParamsSchema), controller.getPublic);

  return router;
}
