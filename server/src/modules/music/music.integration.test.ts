import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import { In } from 'typeorm';
import { app } from '../../app';
import { ContentStatus } from '../../common/crud/ContentStatus';
import { dataSource } from '../../database/dataSource';
import { Technique, TechniqueVak } from '../techniques/entity/Technique';
import { MusicCategory } from './entity/MusicCategory';
import { MusicProvider, MusicTrack } from './entity/MusicTrack';

let server: Server;
let baseUrl: string;
let categoryId: string;
let techniqueIds: string[] = [];
let draftSlug: string;
let publishedSlug: string;
let publishedTechniqueSlug: string;

before(async () => {
  await dataSource.initialize();
  const suffix = randomUUID();
  categoryId = randomUUID();
  draftSlug = `music-draft-${suffix}`;
  publishedSlug = `music-published-${suffix}`;
  publishedTechniqueSlug = `technique-published-${suffix}`;
  await dataSource.getRepository(MusicCategory).save({
    id: categoryId,
    slug: `music-category-${suffix}`,
    status: ContentStatus.PUBLISHED,
    order: 0,
    title: 'Categoría de integración',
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
      title: 'Técnica publicada',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Prueba de relación pública.',
      blocks: [{ type: 'TEXT', title: 'Contenido', body: 'Texto.' }],
    },
    {
      id: draftTechniqueId,
      slug: `technique-draft-${suffix}`,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Técnica borrador',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'No debe mostrarse públicamente.',
      blocks: [{ type: 'TEXT', title: 'Contenido', body: 'Texto.' }],
    },
  ]);
  await dataSource.getRepository(MusicTrack).save([
    {
      id: randomUUID(),
      slug: draftSlug,
      status: ContentStatus.DRAFT,
      order: 0,
      title: 'Pista borrador',
      author: 'Autor',
      categoryId,
      url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
      embedUrl: 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC',
      provider: MusicProvider.SPOTIFY,
      notes: null,
      techniques: [],
    },
    {
      id: randomUUID(),
      slug: publishedSlug,
      status: ContentStatus.PUBLISHED,
      order: 1,
      title: 'Pista publicada',
      author: 'Autor',
      categoryId,
      url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
      embedUrl: 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC',
      provider: MusicProvider.SPOTIFY,
      notes: null,
      techniques: [
        { id: publishedTechniqueId },
        { id: draftTechniqueId },
      ],
    },
  ]);
  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Music integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (categoryId && dataSource.isInitialized) {
    await dataSource
      .getRepository(MusicTrack)
      .delete([{ slug: draftSlug }, { slug: publishedSlug }]);
    if (techniqueIds.length) {
      await dataSource
        .getRepository(Technique)
        .delete({ id: In(techniqueIds) });
    }
    await dataSource.getRepository(MusicCategory).delete({ id: categoryId });
  }
  if (server?.listening) {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (dataSource.isInitialized) await dataSource.destroy();
});

test('anonymous visitors can read published tracks but never drafts', async () => {
  const categoriesResponse = await fetch(`${baseUrl}/api/music/categories`);
  assert.equal(categoriesResponse.status, 200);
  const categories = (await categoriesResponse.json()) as {
    data: Array<{ title: string }>;
  };
  for (const title of ['Meditación', 'Relajación', 'Movimiento', 'Trance']) {
    assert.ok(categories.data.some((category) => category.title === title));
  }

  const listResponse = await fetch(`${baseUrl}/api/music`);
  assert.equal(listResponse.status, 200);
  const payload = (await listResponse.json()) as {
    data: Array<{ slug: string; techniques: Array<{ slug: string }> }>;
  };
  assert.ok(payload.data.some((track) => track.slug === publishedSlug));
  assert.equal(payload.data.some((track) => track.slug === draftSlug), false);
  const publishedTrack = payload.data.find((track) => track.slug === publishedSlug);
  assert.deepEqual(
    publishedTrack?.techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );

  const draftResponse = await fetch(`${baseUrl}/api/music/${draftSlug}`);
  assert.equal(draftResponse.status, 404);
  const publishedResponse = await fetch(`${baseUrl}/api/music/${publishedSlug}`);
  assert.equal(publishedResponse.status, 200);
  const publishedDetail = (await publishedResponse.json()).data as {
    techniques: Array<{ slug: string }>;
  };
  assert.deepEqual(
    publishedDetail.techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );
  const anonymousAdminResponse = await fetch(`${baseUrl}/api/music/admin`);
  assert.equal(anonymousAdminResponse.status, 401);
});
