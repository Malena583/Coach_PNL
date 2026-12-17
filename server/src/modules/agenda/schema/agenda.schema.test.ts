import assert from 'node:assert/strict';
import test from 'node:test';
import { createSlotSchema } from './agenda.schema';

test('slot creation accepts local date-times without an offset', async () => {
  const valid = { startsAt: '2027-01-15T10:30' };
  assert.deepEqual(await createSlotSchema.validate(valid), valid);
  await assert.rejects(
    createSlotSchema.validate({ startsAt: '2027-01-15T10:30Z' }),
  );
  await assert.rejects(createSlotSchema.validate({ startsAt: 'tomorrow' }));
});
