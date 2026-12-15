import assert from 'node:assert/strict';
import test from 'node:test';
import { getDaysOpen } from './erasureRequestUtils.js';

test('reports pending erasure requests by calendar day', () => {
  const now = new Date('2026-03-10T12:00:00.000Z');

  assert.equal(getDaysOpen('2026-03-10T23:59:00.000Z', now), 0);
  assert.equal(getDaysOpen('2026-03-09T23:59:00.000Z', now), 1);
  assert.equal(getDaysOpen('2026-03-07T08:00:00.000Z', now), 3);
});
