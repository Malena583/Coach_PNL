import assert from 'node:assert/strict';
import test from 'node:test';
import * as yup from 'yup';
import {
  createGameSchema,
  gameDurationQuerySchema,
} from './game.schema';
import { GameKind } from '../entity/Game';

const validGame = {
  title: 'Dinámica de prueba',
  kind: GameKind.GROUP,
  objective: 'Explorar recursos personales.',
  durationMinutes: 30,
  groupSizeMin: 3,
  groupSizeMax: 8,
  materials: ['Hojas'],
  steps: [{ title: 'Inicio', instruction: 'Compartir una experiencia.' }],
  closingQuestions: ['¿Qué aprendiste?'],
  techniqueIds: [],
};

async function assertInvalid(value: unknown) {
  await assert.rejects(
    createGameSchema.validate(value, { abortEarly: false }),
    yup.ValidationError,
  );
}

test('game schema accepts structured ordered steps and optional lists', async () => {
  const validated = await createGameSchema.validate(validGame);
  assert.deepEqual(validated.steps, validGame.steps);
  assert.equal(await gameDurationQuerySchema.validate('45'), 45);
});

test('game validation rejects missing or excessive steps and oversized lists', async () => {
  await assertInvalid({ ...validGame, steps: [] });
  await assertInvalid({
    ...validGame,
    steps: Array.from({ length: 31 }, () => ({
      instruction: 'Paso válido.',
    })),
  });
  await assertInvalid({
    ...validGame,
    materials: Array.from({ length: 21 }, (_, index) => `Material ${index}`),
  });
  await assertInvalid({
    ...validGame,
    closingQuestions: Array.from({ length: 21 }, (_, index) => `Pregunta ${index}`),
  });
});

test('game validation rejects invalid kind, group sizes and long or HTML text', async () => {
  await assertInvalid({ ...validGame, kind: 'SOLO' });
  await assertInvalid({ ...validGame, groupSizeMin: 9, groupSizeMax: 4 });
  await assertInvalid({
    ...validGame,
    kind: GameKind.INDIVIDUAL,
    groupSizeMin: 2,
  });
  await assertInvalid({
    ...validGame,
    steps: [{ instruction: '<script>alert(1)</script>' }],
  });
  await assertInvalid({
    ...validGame,
    objective: 'x'.repeat(5001),
  });
});
