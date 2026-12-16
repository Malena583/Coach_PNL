import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import { In } from 'typeorm';
import { app } from '../../app';
import { ContentService } from '../../common/crud/ContentService';
import { ContentStatus } from '../../common/crud/ContentStatus';
import { dataSource } from '../../database/dataSource';
import { Technique, TechniqueVak } from '../techniques/entity/Technique';
import { Mockup, MockupType } from './entity/Mockup';

let server: Server;
let baseUrl: string;
let mockupIds: string[] = [];
let techniqueIds: string[] = [];
let publishedSlug: string;
let draftSlug: string;
let publishedTechniqueSlug: string;
let draftTechniqueSlug: string;

before(async () => {
  await dataSource.initialize();
  const suffix = randomUUID();
  publishedSlug = `mockup-published-${suffix}`;
  draftSlug = `mockup-draft-${suffix}`;
  publishedTechniqueSlug = `mockup-technique-published-${suffix}`;
  draftTechniqueSlug = `mockup-technique-draft-${suffix}`;
  const publishedTechniqueId = randomUUID();
  const draftTechniqueId = randomUUID();
  techniqueIds = [publishedTechniqueId, draftTechniqueId];
  await dataSource.getRepository(Technique).save([
    {
      id: publishedTechniqueId,
      slug: publishedTechniqueSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Técnica pública para maqueta',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Contenido publicado.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
    {
      id: draftTechniqueId,
      slug: draftTechniqueSlug,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Técnica en borrador',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'No debe mostrarse.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
  ]);

  const publishedId = randomUUID();
  const draftId = randomUUID();
  mockupIds = [publishedId, draftId];
  await dataSource.getRepository(Mockup).save([
    {
      id: publishedId,
      slug: publishedSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Maqueta publicada',
      description: 'Descripción pública.',
      imageUrl:
        'https://res.cloudinary.com/demo/image/upload/v1/mockups/published.svg',
      imagePublicId: 'mockups/published',
      type: MockupType.SVG,
      techniques: [
        { id: publishedTechniqueId },
        { id: draftTechniqueId },
      ],
    },
    {
      id: draftId,
      slug: draftSlug,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Maqueta borrador',
      description: 'Descripción privada.',
      imageUrl:
        'https://res.cloudinary.com/demo/image/upload/v1/mockups/draft.png',
      imagePublicId: 'mockups/draft',
      type: MockupType.IMAGE,
      techniques: [],
    },
  ]);

  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Mockup integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    if (mockupIds.length) {
      await dataSource.getRepository(Mockup).delete({ id: In(mockupIds) });
    }
    if (techniqueIds.length) {
      await dataSource.getRepository(Technique).delete({ id: In(techniqueIds) });
    }
  }
  if (server?.listening) {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (dataSource.isInitialized) await dataSource.destroy();
});

test('visitors see published mockups and only their published related techniques', async () => {
  const listResponse = await fetch(`${baseUrl}/api/mockups`);
  assert.equal(listResponse.status, 200);
  const payload = (await listResponse.json()) as {
    data: Array<{
      slug: string;
      type: string;
      techniques: Array<{ slug: string }>;
    }>;
  };
  assert.ok(payload.data.some((item) => item.slug === publishedSlug));
  assert.equal(payload.data.some((item) => item.slug === draftSlug), false);
  const published = payload.data.find((item) => item.slug === publishedSlug);
  assert.equal(published?.type, MockupType.SVG);
  assert.deepEqual(
    published?.techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );

  const detailResponse = await fetch(`${baseUrl}/api/mockups/${publishedSlug}`);
  assert.equal(detailResponse.status, 200);
  const detail = (await detailResponse.json()).data as {
    techniques: Array<{ slug: string }>;
  };
  assert.deepEqual(
    detail.techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );

  let afterUpdateSawCommittedRow = false;
  const service = new ContentService(dataSource.getRepository(Mockup), {
    searchFields: ['title'],
    filterFields: [],
    relations: ['techniques'],
    relationIdFields: { techniques: 'techniqueIds' },
    slugSource: (input) => input.title,
    prepareUpdateInput: (previous, input) => ({
      ...input,
      type: previous.type,
    }),
    afterUpdate: async (_previous, updated) => {
      const persisted = await dataSource
        .getRepository(Mockup)
        .findOneByOrFail({ id: updated.id });
      assert.equal(persisted.title, updated.title);
      afterUpdateSawCommittedRow = true;
    },
  });
  await service.update(mockupIds[0], {
    techniqueIds: [techniqueIds[1]],
  } as Partial<Mockup>);
  assert.equal(afterUpdateSawCommittedRow, true);
  const updatedMockup = await dataSource.getRepository(Mockup).findOne({
    where: { id: mockupIds[0] },
    relations: ['techniques'],
  });
  assert.deepEqual(
    updatedMockup?.techniques.map((technique) => technique.slug),
    [draftTechniqueSlug],
  );

  const draftResponse = await fetch(`${baseUrl}/api/mockups/${draftSlug}`);
  assert.equal(draftResponse.status, 404);
  const anonymousAdminResponse = await fetch(`${baseUrl}/api/mockups/admin`);
  assert.equal(anonymousAdminResponse.status, 401);
  const anonymousUploadResponse = await fetch(
    `${baseUrl}/api/mockups/admin/upload`,
    { method: 'POST', body: Buffer.from('not an image') },
  );
  assert.equal(anonymousUploadResponse.status, 401);
});
