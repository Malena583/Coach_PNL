import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import jwt from 'jsonwebtoken';
import { In } from 'typeorm';
import { app } from '../../app';
import { ContentService } from '../../common/crud/ContentService';
import { ContentStatus } from '../../common/crud/ContentStatus';
import { env } from '../../config/env';
import { dataSource } from '../../database/dataSource';
import { User } from '../auth/entity/User';
import { Technique, TechniqueVak } from '../techniques/entity/Technique';
import {
  LibraryItem,
  LibraryItemType,
  LibraryRightsStatus,
} from './entity/LibraryItem';
import { createLibraryAssetLifecycleHooks } from './service/assetLifecycle';

let server: Server;
let baseUrl: string;
let clientId: string;
let clientToken: string;
let libraryItemIds: string[] = [];
let techniqueIds: string[] = [];
let publishedLibrarySlug: string;
let draftLibrarySlug: string;
let publishedTechniqueSlug: string;
let draftTechniqueSlug: string;

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

before(async () => {
  await dataSource.initialize();
  const suffix = randomUUID();
  clientId = randomUUID();
  publishedLibrarySlug = `library-published-${suffix}`;
  draftLibrarySlug = `library-draft-${suffix}`;
  publishedTechniqueSlug = `library-technique-published-${suffix}`;
  draftTechniqueSlug = `library-technique-draft-${suffix}`;
  await dataSource.getRepository(User).save({
    id: clientId,
    name: 'Library integration client',
    email: `${clientId}@example.invalid`,
    passwordHash: 'integration-test-hash',
    role: 'CLIENT',
    isActive: true,
    privacyAcceptedAt: new Date(),
  });
  clientToken = jwt.sign({}, env.ACCESS_TOKEN_SECRET, {
    subject: clientId,
    expiresIn: '2m',
    algorithm: 'HS256',
  });

  const publishedTechniqueId = randomUUID();
  const draftTechniqueId = randomUUID();
  techniqueIds = [publishedTechniqueId, draftTechniqueId];
  await dataSource.getRepository(Technique).save([
    {
      id: publishedTechniqueId,
      slug: publishedTechniqueSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Técnica con lectura',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
    {
      id: draftTechniqueId,
      slug: draftTechniqueSlug,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Técnica borrador',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
  ]);

  const publishedId = randomUUID();
  const draftId = randomUUID();
  libraryItemIds = [publishedId, draftId];
  await dataSource.getRepository(LibraryItem).save([
    {
      id: publishedId,
      slug: publishedLibrarySlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Ficha publicada',
      type: LibraryItemType.BOOK,
      authors: 'Autora de prueba',
      year: 2020,
      publisher: null,
      edition: '2.ª edición',
      summary: 'Resumen propio.',
      coverUrl: null,
      coverPublicId: null,
      externalUrl: 'https://books.example.org/book/1',
      rightsStatus: LibraryRightsStatus.RESERVED,
      techniques: [
        { id: publishedTechniqueId },
        { id: draftTechniqueId },
      ],
    },
    {
      id: draftId,
      slug: draftLibrarySlug,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Ficha borrador',
      type: LibraryItemType.ARTICLE,
      authors: 'Otro autor',
      year: null,
      publisher: null,
      edition: null,
      summary: 'Resumen de borrador.',
      coverUrl: null,
      coverPublicId: null,
      externalUrl: null,
      rightsStatus: LibraryRightsStatus.UNKNOWN,
      techniques: [{ id: publishedTechniqueId }],
    },
  ]);

  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Library integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    if (libraryItemIds.length) {
      await dataSource
        .getRepository(LibraryItem)
        .delete({ id: In(libraryItemIds) });
    }
    if (techniqueIds.length) {
      await dataSource
        .getRepository(Technique)
        .delete({ id: In(techniqueIds) });
    }
    if (clientId) await dataSource.getRepository(User).delete({ id: clientId });
  }
  if (server?.listening) {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (dataSource.isInitialized) await dataSource.destroy();
});

test('visitors and CLIENTs see only published library entries and relationships', async () => {
  const searchResponse = await fetch(
    `${baseUrl}/api/library?q=Autora%20de%20prueba&type=BOOK`,
  );
  assert.equal(searchResponse.status, 200);
  const searchPayload = (await searchResponse.json()) as {
    data: Array<{ slug: string }>;
  };
  assert.deepEqual(
    searchPayload.data.map((item) => item.slug),
    [publishedLibrarySlug],
  );
  const typeFilterResponse = await fetch(
    `${baseUrl}/api/library?type=ARTICLE`,
  );
  assert.equal(typeFilterResponse.status, 200);
  const typeFilterPayload = (await typeFilterResponse.json()) as {
    data: Array<{ slug: string }>;
  };
  assert.equal(typeFilterPayload.data.length, 0);

  const clientResponse = await fetch(`${baseUrl}/api/library`, {
    headers: authHeaders(clientToken),
  });
  assert.equal(clientResponse.status, 200);
  const clientPayload = (await clientResponse.json()) as {
    data: Array<{
      slug: string;
      coverUrl: string | null;
      techniques: Array<{ slug: string }>;
    }>;
  };
  assert.ok(
    clientPayload.data.some((item) => item.slug === publishedLibrarySlug),
  );
  assert.equal(
    clientPayload.data.some((item) => item.slug === draftLibrarySlug),
    false,
  );
  const published = clientPayload.data.find(
    (item) => item.slug === publishedLibrarySlug,
  );
  assert.equal(published?.coverUrl, null);
  assert.deepEqual(
    published?.techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );

  const publicResponse = await fetch(`${baseUrl}/api/library`);
  assert.equal(publicResponse.status, 200);
  const publicPayload = (await publicResponse.json()) as {
    data: Array<{ slug: string }>;
  };
  assert.equal(
    publicPayload.data.some((item) => item.slug === draftLibrarySlug),
    false,
  );

  const publicDetailResponse = await fetch(
    `${baseUrl}/api/library/${publishedLibrarySlug}`,
  );
  assert.equal(publicDetailResponse.status, 200);
  const publicDetail = (await publicDetailResponse.json()).data as {
    techniques: Array<{ slug: string }>;
  };
  assert.deepEqual(
    publicDetail.techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );

  const draftDetailResponse = await fetch(
    `${baseUrl}/api/library/${draftLibrarySlug}`,
    { headers: authHeaders(clientToken) },
  );
  assert.equal(draftDetailResponse.status, 404);

  const techniqueDetailResponse = await fetch(
    `${baseUrl}/api/techniques/${publishedTechniqueSlug}`,
  );
  assert.equal(techniqueDetailResponse.status, 200);
  const techniqueDetail = (await techniqueDetailResponse.json()).data as {
    libraryItems: Array<{ slug: string }>;
  };
  assert.deepEqual(
    techniqueDetail.libraryItems.map((item) => item.slug),
    [publishedLibrarySlug],
  );

  const anonymousUpload = await fetch(
    `${baseUrl}/api/library/admin/cover-upload`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      body: Buffer.from('not an image'),
    },
  );
  assert.equal(anonymousUpload.status, 401);
  const clientUpload = await fetch(
    `${baseUrl}/api/library/admin/cover-upload`,
    {
      method: 'POST',
      headers: {
        ...authHeaders(clientToken),
        'Content-Type': 'image/png',
      },
      body: Buffer.from('not an image'),
    },
  );
  assert.equal(clientUpload.status, 403);
});

test('old Cloudinary cover deletion runs after the database update; empty covers skip deletion', async () => {
  const repository = dataSource.getRepository(LibraryItem);
  const events: string[] = [];
  const hooks = createLibraryAssetLifecycleHooks(async (publicId, type) => {
    const saved = await repository.findOneByOrFail({ id: libraryItemIds[0] });
    assert.equal(saved.coverPublicId, 'covers/replacement');
    assert.equal(type, 'image');
    events.push(`deleted:${publicId}`);
  });
  const service = new ContentService(repository, {
    searchFields: ['title'],
    filterFields: [],
    slugSource: (input) => input.title,
    afterUpdate: hooks.afterUpdate,
    afterDelete: hooks.afterDelete,
  });

  await repository.update(libraryItemIds[0], {
    coverUrl: 'https://res.cloudinary.com/demo/image/upload/v1/covers/replacement.jpg',
    coverPublicId: 'covers/old',
  });
  await service.update(libraryItemIds[0], {
    coverUrl:
      'https://res.cloudinary.com/demo/image/upload/v1/covers/replacement.jpg',
    coverPublicId: 'covers/replacement',
  });
  assert.deepEqual(events, ['deleted:covers/old']);

  await repository.update(libraryItemIds[1], {
    externalUrl: 'https://books.example.org/source',
    coverUrl: null,
    coverPublicId: null,
  });
  await service.update(libraryItemIds[1], {
    externalUrl: 'https://books.example.org/source',
  });
  assert.deepEqual(events, ['deleted:covers/old']);
});

test('deleting a library entry removes its Cloudinary cover only after soft-delete', async () => {
  const repository = dataSource.getRepository(LibraryItem);
  await repository.update(libraryItemIds[0], {
    coverUrl: 'https://res.cloudinary.com/demo/image/upload/v1/covers/delete.jpg',
    coverPublicId: 'covers/to-delete',
  });
  let observedDeleted = false;
  const hooks = createLibraryAssetLifecycleHooks(async (publicId, type) => {
    assert.equal(publicId, 'covers/to-delete');
    assert.equal(type, 'image');
    const deleted = await repository.findOne({
      where: { id: libraryItemIds[0] },
      withDeleted: true,
    });
    assert.ok(deleted?.deletedAt);
    observedDeleted = true;
  });
  const service = new ContentService(repository, {
    searchFields: ['title'],
    filterFields: [],
    slugSource: (input) => input.title,
    afterDelete: hooks.afterDelete,
  });
  await service.softDelete(libraryItemIds[0]);
  assert.equal(observedDeleted, true);
});
