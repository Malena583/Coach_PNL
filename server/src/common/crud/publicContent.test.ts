import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpError } from '../HttpError';
import { ContentStatus } from './ContentStatus';
import { assertPublicContent } from './publicContent';

test('a draft is never visible through the public content guard', () => {
  assert.throws(
    () =>
      assertPublicContent({
        status: ContentStatus.DRAFT,
        deletedAt: null,
      }),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 404 &&
      error.code === 'CONTENT_NOT_FOUND',
  );
});
