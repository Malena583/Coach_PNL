import { Router } from 'express';
import { createContentModule } from '../../common/crud/createContentModule';
import { HttpError } from '../../common/HttpError';
import { dataSource } from '../../database/dataSource';
import { Game, GameKind } from './entity/Game';
import { GameProgress } from './entity/GameProgress';
import {
  createGameSchema,
  gameDurationQuerySchema,
  gameKindQuerySchema,
  updateGameSchema,
} from './schema/game.schema';
import gameProgressRouter from './routes/gameProgress.routes';

const gameModule = createContentModule<Game>({
  path: '/api/games',
  entity: Game,
  searchFields: ['title', 'objective'],
  filterFields: ['kind', 'durationMinutes'],
  filterSchemas: {
    kind: gameKindQuerySchema,
    durationMinutes: gameDurationQuerySchema,
  },
  filterOperators: { durationMinutes: 'lessThanOrEqual' },
  relations: ['techniques'],
  relationIdFields: { techniques: 'techniqueIds' },
  slugSource: (input) => input.title,
  prepareInput: (input) => prepareNewGame(input),
  prepareUpdateInput: (previous, input) =>
    prepareGameUpdate(previous, input),
  createSchema: createGameSchema,
  updateSchema: updateGameSchema,
  afterDelete: async (game) => {
    await dataSource.getRepository(GameProgress).delete({ gameId: game.id });
  },
  permissions: {
    read: 'game:manage',
    create: 'game:create',
    update: 'game:update',
    delete: 'game:delete',
  },
});

const router = Router();
router.use('/me/progress', gameProgressRouter);
router.use(gameModule.router);

export const contentModule = { path: '/api/games', router };

function prepareNewGame(input: Partial<Game>): Partial<Game> {
  return {
    ...input,
    materials: input.materials ?? [],
    closingQuestions: input.closingQuestions ?? [],
    ...normalizeGroupSize(input.kind, input.groupSizeMin, input.groupSizeMax),
  };
}

function prepareGameUpdate(
  previous: Game,
  input: Partial<Game>,
): Partial<Game> {
  const prepared = { ...input };
  const kind = input.kind ?? previous.kind;
  const kindChanged = input.kind !== undefined && input.kind !== previous.kind;
  const sizeWasSupplied =
    input.groupSizeMin !== undefined || input.groupSizeMax !== undefined;
  const minWasSupplied = Object.prototype.hasOwnProperty.call(
    input,
    'groupSizeMin',
  );
  const maxWasSupplied = Object.prototype.hasOwnProperty.call(
    input,
    'groupSizeMax',
  );

  if (kind === GameKind.INDIVIDUAL || kind === GameKind.PAIR) {
    const expectedSize = kind === GameKind.INDIVIDUAL ? 1 : 2;
    const min = minWasSupplied ? input.groupSizeMin : previous.groupSizeMin;
    const max = maxWasSupplied ? input.groupSizeMax : previous.groupSizeMax;
    if (
      (min != null && min !== expectedSize) ||
      (max != null && max !== expectedSize)
    ) {
      throw new HttpError(
        400,
        'INVALID_GAME_GROUP_SIZE',
        kind === GameKind.INDIVIDUAL
          ? 'Un juego individual es para una persona'
          : 'Un juego en pareja es para dos personas',
      );
    }
    if (kindChanged || sizeWasSupplied) {
      Object.assign(
        prepared,
        normalizeGroupSize(kind, input.groupSizeMin, input.groupSizeMax),
      );
    }
    return prepared;
  }

  if (kindChanged && previous.kind !== GameKind.GROUP) {
    prepared.groupSizeMin = minWasSupplied ? input.groupSizeMin : null;
    prepared.groupSizeMax = maxWasSupplied ? input.groupSizeMax : null;
  }
  const min = minWasSupplied ? input.groupSizeMin : previous.groupSizeMin;
  const max = maxWasSupplied ? input.groupSizeMax : previous.groupSizeMax;
  if (min != null && max != null && min > max) {
    throw new HttpError(
      400,
      'INVALID_GAME_GROUP_SIZE',
      'El tamaño máximo no puede ser menor que el mínimo',
    );
  }
  return prepared;
}

function normalizeGroupSize(
  kind: GameKind | undefined,
  min: number | null | undefined,
  max: number | null | undefined,
): Partial<Pick<Game, 'groupSizeMin' | 'groupSizeMax'>> {
  if (kind === GameKind.INDIVIDUAL) {
    return { groupSizeMin: 1, groupSizeMax: 1 };
  }
  if (kind === GameKind.PAIR) {
    return { groupSizeMin: 2, groupSizeMax: 2 };
  }
  return {
    ...(min !== undefined ? { groupSizeMin: min } : {}),
    ...(max !== undefined ? { groupSizeMax: max } : {}),
  };
}
