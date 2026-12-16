import assert from 'node:assert/strict';
import test from 'node:test';
import { lockScroll } from './scrollLock.js';

test('keeps scroll locked until the last consumer releases it', () => {
  const body = { style: { overflow: 'auto', paddingRight: '8px' } };
  const releaseFirst = lockScroll(body);
  const releaseSecond = lockScroll(body);

  assert.equal(body.style.overflow, 'hidden');

  releaseFirst();
  assert.equal(body.style.overflow, 'hidden');

  releaseSecond();
  assert.equal(body.style.overflow, 'auto');
  assert.equal(body.style.paddingRight, '8px');
});

test('restores styles when a consumer cleanup releases its lock', () => {
  const body = { style: { overflow: 'clip', paddingRight: '' } };
  const releaseOnUnmount = lockScroll(body);

  releaseOnUnmount();

  assert.equal(body.style.overflow, 'clip');
  assert.equal(body.style.paddingRight, '');
});
