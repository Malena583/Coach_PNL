import assert from 'node:assert/strict';
import test from 'node:test';
import * as yup from 'yup';
import { gameClientSchema } from './gameSchema.js';

const validGame = {
  title: 'Dinámica de prueba',
  kind: 'GROUP',
  objective: 'Explorar recursos personales.',
  durationMinutes: 30,
  groupSizeMin: 3,
  groupSizeMax: 8,
  materials: ['Hojas'],
  steps: [{ title: 'Inicio', instruction: 'Compartir una experiencia.' }],
  closingQuestions: ['¿Qué aprendiste?'],
  techniqueIds: [],
};

async function assertInvalid(value) {
  await assert.rejects(
    gameClientSchema.validate(value, { abortEarly: false }),
    yup.ValidationError,
  );
}

test('client game schema accepts structured game steps and optional empty lists', async () => {
  const validated = await gameClientSchema.validate({
    ...validGame,
    materials: [],
    closingQuestions: [],
  });
  assert.deepEqual(validated.materials, []);
  assert.deepEqual(validated.steps, validGame.steps);
});

test('client game schema rejects missing/excessive steps and invalid group sizes', async () => {
  await assertInvalid({ ...validGame, steps: [] });
  await assertInvalid({
    ...validGame,
    steps: Array.from({ length: 31 }, () => ({
      instruction: 'Paso válido.',
    })),
  });
  await assertInvalid({ ...validGame, groupSizeMin: 9, groupSizeMax: 4 });
  await assertInvalid({ ...validGame, kind: 'INDIVIDUAL', groupSizeMin: 2 });
  await assertInvalid({
    ...validGame,
    materials: Array.from({ length: 21 }, (_, index) => `Material ${index}`),
  });
});

test('client game schema rejects invalid kinds, HTML and oversized text', async () => {
  await assertInvalid({ ...validGame, kind: 'SOLO' });
  await assertInvalid({
    ...validGame,
    steps: [{ instruction: '<script>alert(1)</script>' }],
  });
  await assertInvalid({
    ...validGame,
    objective: 'x'.repeat(5001),
  });
});
