import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../../common/middleware/authenticate';
import { authorize } from '../../../common/middleware/authorize';
import { validate, validateParams } from '../../../common/middleware/validate';
import * as controller from '../controller/gameProgress.controller';
import {
  completeGameSchema,
  gameIdParamsSchema,
  saveGameNotesSchema,
} from '../schema/gameProgress.schema';

const gameProgressLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 90,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'GAME_PROGRESS_RATE_LIMITED',
        message: 'Demasiadas solicitudes de progreso. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const gameProgressRouter = Router();
gameProgressRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
gameProgressRouter.use(gameProgressLimiter);

gameProgressRouter.get(
  '/',
  authenticate,
  authorize('game:read_progress_own'),
  controller.listOwnProgress,
);
gameProgressRouter.get(
  '/:gameId',
  authenticate,
  authorize('game:read_progress_own'),
  validateParams(gameIdParamsSchema),
  controller.getOwnProgress,
);
gameProgressRouter.put(
  '/:gameId/notes',
  authenticate,
  authorize('game:update_progress_own'),
  validateParams(gameIdParamsSchema),
  validate(saveGameNotesSchema),
  controller.saveOwnNotes,
);
gameProgressRouter.post(
  '/:gameId/complete',
  authenticate,
  authorize('game:update_progress_own'),
  validateParams(gameIdParamsSchema),
  validate(completeGameSchema),
  controller.completeOwnGame,
);
gameProgressRouter.delete(
  '/:gameId',
  authenticate,
  authorize('game:delete_progress_own'),
  validateParams(gameIdParamsSchema),
  controller.deleteOwnProgress,
);

export default gameProgressRouter;
