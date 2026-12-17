import assert from 'node:assert/strict';
import test from 'node:test';
import { localDateTimeToUtc, utcToLocalDateTime } from './timezone';

test('local appointment times convert to UTC and back in the configured zone', () => {
  const local = '2027-01-15T10:30';
  const utc = localDateTimeToUtc(local, 'America/Asuncion');
  assert.ok(utc);
  assert.equal(utcToLocalDateTime(utc, 'America/Asuncion'), local);
});

test('invalid and nonexistent local date-times are rejected', () => {
  assert.equal(localDateTimeToUtc('2027-02-30T10:30', 'America/Asuncion'), null);
  assert.equal(localDateTimeToUtc('2027-03-14T02:30', 'America/New_York'), null);
});
