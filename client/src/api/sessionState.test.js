import assert from 'node:assert/strict';
import test from 'node:test';
import { SessionState } from './sessionState.js';

test('changing users cancels pending requests and rejects stale responses', () => {
  const session = new SessionState();
  session.setIdentity('user-one');
  session.setAccessToken('token-one');
  const request = session.prepareRequest({ url: '/api/private' });

  session.setIdentity('user-two');

  assert.equal(request.signal.aborted, true);
  assert.equal(session.accessToken, null);
  assert.equal(session.isCurrent(request), false);
});

test('logout clears the token and cancels in-flight private requests', () => {
  const session = new SessionState();
  session.setIdentity('user-one');
  session.setAccessToken('token-one');
  const request = session.prepareRequest({ url: '/api/private' });

  session.clear();

  assert.equal(request.signal.aborted, true);
  assert.equal(session.userId, null);
  assert.equal(session.accessToken, null);
  assert.equal(session.isCurrent(request), false);
});
