import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createServiceSchema,
  updateServiceSchema,
} from './service.schema';

test('service schemas validate plain text and positive integer duration', async () => {
  const service = {
    title: 'Sesión individual',
    summary: 'Resumen.',
    description: 'Descripción.',
    durationMinutes: 60,
  };
  assert.deepEqual(await createServiceSchema.validate(service), service);
  assert.deepEqual(
    await updateServiceSchema.validate({ durationMinutes: 45 }),
    { durationMinutes: 45 },
  );
  await assert.rejects(
    createServiceSchema.validate({ ...service, description: '<b>HTML</b>' }),
  );
  await assert.rejects(
    createServiceSchema.validate({ ...service, durationMinutes: 0 }),
  );
});
