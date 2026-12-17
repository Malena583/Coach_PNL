import assert from 'node:assert/strict';
import test from 'node:test';
import { serviceClientSchema } from './serviceSchema.js';

test('service form validates plain text and positive duration', async () => {
  const service = {
    title: 'Sesión individual',
    summary: 'Resumen.',
    description: 'Descripción.',
    durationMinutes: 60,
  };
  assert.equal(
    (await serviceClientSchema.validate(service)).durationMinutes,
    60,
  );
  await assert.rejects(
    serviceClientSchema.validate({ ...service, description: '<b>HTML</b>' }),
  );
  await assert.rejects(
    serviceClientSchema.validate({ ...service, durationMinutes: 0 }),
  );
});
