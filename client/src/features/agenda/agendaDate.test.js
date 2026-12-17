import assert from 'node:assert/strict';
import test from 'node:test';
import { formatAgendaDate } from './agendaDate.js';

test('appointment dates render in the time zone returned by the server', () => {
  const instant = '2027-01-15T13:00:00.000Z';
  const paraguayTime = formatAgendaDate(instant, 'America/Asuncion');
  const utcTime = formatAgendaDate(instant, 'UTC');
  assert.notEqual(paraguayTime, utcTime);
  assert.match(paraguayTime, /2027/);
});
