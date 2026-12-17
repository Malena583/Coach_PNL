import assert from 'node:assert/strict';
import test from 'node:test';
import type { Repository } from 'typeorm';
import * as yup from 'yup';
import { ContentService } from './ContentService';
import { HttpError } from '../HttpError';
import { ContentBase } from './ContentBase';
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

test('public visitor queries are restricted to published content', async () => {
  const conditions: Array<{ clause: string; parameters?: Record<string, unknown> }> = [];
  const queryBuilder = {
    andWhere(clause: string, parameters?: Record<string, unknown>) {
      conditions.push({ clause, parameters });
      return this;
    },
    orderBy() {
      return this;
    },
    addOrderBy() {
      return this;
    },
    skip() {
      return this;
    },
    take() {
      return this;
    },
    getManyAndCount: async () => [[], 0] as [ContentBase[], number],
  };
  const repository = {
    createQueryBuilder: () => queryBuilder,
  } as unknown as Repository<ContentBase>;
  const service = new ContentService(repository, {
    searchFields: [],
    filterFields: [],
    slugSource: () => undefined,
  });

  await service.listPublic({});

  assert.deepEqual(conditions[0], {
    clause: 'content.status = :publishedStatus',
    parameters: { publishedStatus: ContentStatus.PUBLISHED },
  });
});

test('configured range filters use a less-than-or-equal comparison', async () => {
  const conditions: Array<{ clause: string; parameters?: Record<string, unknown> }> = [];
  const queryBuilder = {
    andWhere(clause: string, parameters?: Record<string, unknown>) {
      conditions.push({ clause, parameters });
      return this;
    },
    orderBy() {
      return this;
    },
    addOrderBy() {
      return this;
    },
    skip() {
      return this;
    },
    take() {
      return this;
    },
    getManyAndCount: async () => [[], 0] as [ContentBase[], number],
  };
  const repository = {
    createQueryBuilder: () => queryBuilder,
  } as unknown as Repository<ContentBase>;
  const service = new ContentService(repository, {
    searchFields: [],
    filterFields: ['order'],
    filterSchemas: { order: yup.number().integer().min(1) },
    filterOperators: { order: 'lessThanOrEqual' },
    slugSource: () => undefined,
  });

  await service.listPublic({ order: '30' });

  assert.ok(
    conditions.some(
      ({ clause, parameters }) =>
        clause === 'content.order <= :order' && parameters?.order === 30,
    ),
  );
});
