import assert from 'node:assert/strict';
import test from 'node:test';
import * as yup from 'yup';
import {
  completeGameSchema,
  saveGameNotesSchema,
} from './gameProgress.schema';

test('game progress notes are plain text and limited to 2000 characters', async () => {
  assert.deepEqual(await saveGameNotesSchema.validate({ notes: 'Mi nota' }), {
    notes: 'Mi nota',
  });
  await assert.rejects(
    saveGameNotesSchema.validate({ notes: '<b>HTML</b>' }),
    yup.ValidationError,
  );
  await assert.rejects(
    saveGameNotesSchema.validate({ notes: 'x'.repeat(2001) }),
    yup.ValidationError,
  );
});

test('game completion requires a UUID runId', async () => {
  const runId = 'c0d0a03b-d5af-4f67-bdb4-36c61d04d852';
  assert.deepEqual(await completeGameSchema.validate({ runId }), { runId });
  await assert.rejects(
    completeGameSchema.validate({ runId: 'not-a-uuid' }),
    yup.ValidationError,
  );
});
