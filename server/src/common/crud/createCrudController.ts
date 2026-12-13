import type { RequestHandler } from 'express';
import { sendSuccess } from '../response';
import { ContentStatus } from './ContentStatus';
import { ContentService } from './ContentService';
import type { ContentBase } from './ContentBase';

function handle(
  action: (
    request: Parameters<RequestHandler>[0],
    response: Parameters<RequestHandler>[1],
  ) => Promise<unknown>,
): RequestHandler {
  return async (request, response, next) => {
    try {
      await action(request, response);
    } catch (error: unknown) {
      next(error);
    }
  };
}

export function createCrudController<TEntity extends ContentBase>(
  service: ContentService<TEntity>,
) {
  return {
    listPublic: handle(async (request, response) => {
      const result = await service.listPublic(request.query);
      sendSuccess(response, result.items, 200, result.meta);
    }),
    getPublic: handle(async (request, response) => {
      const item = await service.getPublicBySlug(request.params.slug);
      sendSuccess(response, item);
    }),
    listAdmin: handle(async (request, response) => {
      const result = await service.listAdmin(request.query);
      sendSuccess(response, result.items, 200, result.meta);
    }),
    getAdmin: handle(async (request, response) => {
      const item = await service.getAdminById(request.params.id);
      sendSuccess(response, item);
    }),
    create: handle(async (request, response) => {
      const item = await service.create(request.body);
      sendSuccess(response, item, 201);
    }),
    update: handle(async (request, response) => {
      const item = await service.update(request.params.id, request.body);
      sendSuccess(response, item);
    }),
    remove: handle(async (request, response) => {
      await service.softDelete(request.params.id);
      sendSuccess(response, { deleted: true });
    }),
    publish: handle(async (request, response) => {
      const item = await service.setStatus(
        request.params.id,
        ContentStatus.PUBLISHED,
      );
      sendSuccess(response, item);
    }),
    unpublish: handle(async (request, response) => {
      const item = await service.setStatus(request.params.id, ContentStatus.DRAFT);
      sendSuccess(response, item);
    }),
    reorder: handle(async (request, response) => {
      const items = await service.reorder(request.body.items);
      sendSuccess(response, items);
    }),
  };
}
