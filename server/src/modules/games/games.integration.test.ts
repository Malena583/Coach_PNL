import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { In } from 'typeorm';
import { app } from '../../app';
import { ContentStatus } from '../../common/crud/ContentStatus';
import { env } from '../../config/env';
import { dataSource } from '../../database/dataSource';
import { User } from '../auth/entity/User';
import { Technique, TechniqueVak } from '../techniques/entity/Technique';
import { Game, GameKind } from './entity/Game';
import { GameProgress } from './entity/GameProgress';

let server: Server;
let baseUrl: string;
let clientAId: string;
let clientBId: string;
let adminId: string;
let clientAToken: string;
let clientBToken: string;
let adminToken: string;
let gameIds: string[] = [];
let techniqueIds: string[] = [];
let publishedGameId: string;
let publishedGameSlug: string;
let draftGameId: string;
let draftGameSlug: string;
let publishedTechniqueSlug: string;

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function progressUrl(gameId?: string, action = '') {
  const suffix = gameId ? `/${gameId}${action}` : '';
  return `${baseUrl}/api/games/me/progress${suffix}`;
}

async function createUser(role: 'CLIENT' | 'ADMIN', name: string) {
  const id = randomUUID();
  await dataSource.getRepository(User).save({
    id,
    name,
    email: `${id}@example.invalid`,
    passwordHash: 'integration-test-hash',
    role,
    isActive: true,
    privacyAcceptedAt: new Date(),
  });
  const token = jwt.sign({}, env.ACCESS_TOKEN_SECRET, {
    subject: id,
    expiresIn: '2m',
    algorithm: 'HS256',
  });
  return { id, token };
}

before(async () => {
  await dataSource.initialize();
  const suffix = randomUUID();
  const clientA = await createUser('CLIENT', 'Game integration client A');
  const clientB = await createUser('CLIENT', 'Game integration client B');
  const admin = await createUser('ADMIN', 'Game integration admin');
  clientAId = clientA.id;
  clientBId = clientB.id;
  adminId = admin.id;
  clientAToken = clientA.token;
  clientBToken = clientB.token;
  adminToken = admin.token;

  const publishedTechniqueId = randomUUID();
  const draftTechniqueId = randomUUID();
  techniqueIds = [publishedTechniqueId, draftTechniqueId];
  publishedTechniqueSlug = `game-technique-${suffix}`;
  await dataSource.getRepository(Technique).save([
    {
      id: publishedTechniqueId,
      slug: publishedTechniqueSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Técnica publicada relacionada',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
    {
      id: draftTechniqueId,
      slug: `game-technique-draft-${suffix}`,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Técnica borrador relacionada',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
  ]);

  publishedGameId = randomUUID();
  draftGameId = randomUUID();
  gameIds = [publishedGameId, draftGameId];
  publishedGameSlug = `game-published-${suffix}`;
  draftGameSlug = `game-draft-${suffix}`;
  await dataSource.getRepository(Game).save([
    {
      id: publishedGameId,
      slug: publishedGameSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Juego publicado',
      kind: GameKind.GROUP,
      objective: 'Explorar recursos personales.',
      durationMinutes: 25,
      groupSizeMin: 3,
      groupSizeMax: 8,
      materials: ['Hojas'],
      steps: [{ title: 'Inicio', instruction: 'Compartir una experiencia.' }],
      closingQuestions: ['¿Qué aprendiste?'],
      techniques: [
        { id: publishedTechniqueId },
        { id: draftTechniqueId },
      ],
    },
    {
      id: draftGameId,
      slug: draftGameSlug,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Juego borrador',
      kind: GameKind.INDIVIDUAL,
      objective: 'Objetivo de prueba.',
      durationMinutes: 10,
      groupSizeMin: 1,
      groupSizeMax: 1,
      materials: [],
      steps: [{ instruction: 'Probar una actividad.' }],
      closingQuestions: [],
      techniques: [],
    },
  ]);

  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Games integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    if (gameIds.length) {
      await dataSource.getRepository(Game).delete({ id: In(gameIds) });
    }
    if (techniqueIds.length) {
      await dataSource
        .getRepository(Technique)
        .delete({ id: In(techniqueIds) });
    }
    const userIds = [clientAId, clientBId, adminId].filter(Boolean);
    if (userIds.length) {
      await dataSource.getRepository(User).delete({ id: In(userIds) });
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

test('public games exclude drafts and unpublished related techniques', async () => {
  const listResponse = await fetch(
    `${baseUrl}/api/games?kind=GROUP&durationMinutes=30`,
  );
  assert.equal(listResponse.status, 200);
  const listPayload = (await listResponse.json()) as {
    data: Array<{ slug: string; techniques: Array<{ slug: string }> }>;
  };
  assert.equal(
    listPayload.data.some((game) => game.slug === publishedGameSlug),
    true,
  );
  assert.equal(
    listPayload.data.some((game) => game.slug === draftGameSlug),
    false,
  );
  assert.deepEqual(
    listPayload.data[0].techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );

  const draftResponse = await fetch(`${baseUrl}/api/games/${draftGameSlug}`);
  assert.equal(draftResponse.status, 404);
  const detailResponse = await fetch(
    `${baseUrl}/api/games/${publishedGameSlug}`,
  );
  assert.equal(detailResponse.status, 200);
  const detail = (await detailResponse.json()).data as {
    techniques: Array<{ slug: string }>;
  };
  assert.deepEqual(
    detail.techniques.map((technique) => technique.slug),
    [publishedTechniqueSlug],
  );

  const techniqueResponse = await fetch(
    `${baseUrl}/api/techniques/${publishedTechniqueSlug}`,
  );
  assert.equal(techniqueResponse.status, 200);
  const technique = (await techniqueResponse.json()).data as {
    games: Array<{ slug: string }>;
  };
  assert.deepEqual(technique.games.map((game) => game.slug), [publishedGameSlug]);
});

test('game progress is private, atomic per runId and deletable only by its owner', async () => {
  const anonymousResponse = await fetch(progressUrl());
  assert.equal(anonymousResponse.status, 401);

  const anonymousProgressResponse = await fetch(progressUrl(publishedGameId));
  assert.equal(anonymousProgressResponse.status, 401);

  const progressResponse = await fetch(progressUrl(publishedGameId), {
    headers: authHeaders(clientAToken),
  });
  assert.equal(progressResponse.status, 200);
  assert.equal(progressResponse.headers.get('cache-control'), 'no-store');
  assert.equal((await progressResponse.json()).data, null);

  const runId = randomUUID();
  const completeRequest = () =>
    fetch(progressUrl(publishedGameId, '/complete'), {
      method: 'POST',
      headers: {
        ...authHeaders(clientAToken),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ runId }),
    });
  const duplicateResponses = await Promise.all([
    completeRequest(),
    completeRequest(),
  ]);
  assert.deepEqual(
    duplicateResponses.map((response) => response.status),
    [200, 200],
  );
  assert.equal(
    (await dataSource.getRepository(GameProgress).findOneByOrFail({
      userId: clientAId,
      gameId: publishedGameId,
    })).timesCompleted,
    1,
  );
  await completeRequest();

  const notesResponse = await fetch(progressUrl(publishedGameId, '/notes'), {
    method: 'PUT',
    headers: {
      ...authHeaders(clientAToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ notes: 'Nota privada de A' }),
  });
  assert.equal(notesResponse.status, 200);
  const notesPayload = (await notesResponse.json()).data as {
    gameId: string;
    timesCompleted: number;
    notes: string;
  };
  assert.equal(notesPayload.gameId, publishedGameId);
  assert.equal(notesPayload.timesCompleted, 1);
  assert.equal(notesPayload.notes, 'Nota privada de A');
  assert.equal('userId' in notesPayload, false);
  assert.equal('lastRunId' in notesPayload, false);

  const differentRunResponse = await fetch(
    progressUrl(publishedGameId, '/complete'),
    {
      method: 'POST',
      headers: {
        ...authHeaders(clientAToken),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ runId: randomUUID() }),
    },
  );
  assert.equal(differentRunResponse.status, 200);
  const differentRunPayload = (await differentRunResponse.json()).data as {
    timesCompleted: number;
  };
  assert.equal(differentRunPayload.timesCompleted, 2);

  const clientBNotesResponse = await fetch(
    progressUrl(publishedGameId, '/notes'),
    {
      method: 'PUT',
      headers: {
        ...authHeaders(clientBToken),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ notes: 'Nota privada de B' }),
    },
  );
  assert.equal(clientBNotesResponse.status, 200);

  const adminGameList = await fetch(`${baseUrl}/api/games/admin`, {
    headers: authHeaders(adminToken),
  });
  assert.equal(adminGameList.status, 200);
  const adminPayload = await adminGameList.json();
  assert.equal(JSON.stringify(adminPayload.data).includes('Nota privada de'), false);
  assert.equal(
    adminPayload.data.some((game: Record<string, unknown>) => 'progress' in game),
    false,
  );

  const attemptedCrossUserWrite = await fetch(
    progressUrl(publishedGameId, '/notes'),
    {
      method: 'PUT',
      headers: {
        ...authHeaders(clientAToken),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        notes: 'No debe modificar la nota de B',
        userId: clientBId,
      }),
    },
  );
  assert.equal(attemptedCrossUserWrite.status, 200);
  const clientBProgress = await fetch(progressUrl(publishedGameId), {
    headers: authHeaders(clientBToken),
  });
  assert.equal(
    (await clientBProgress.json()).data.notes,
    'Nota privada de B',
  );

  for (const [url, method, body] of [
    [progressUrl(), 'GET', undefined],
    [progressUrl(publishedGameId), 'GET', undefined],
    [progressUrl(publishedGameId, '/notes'), 'PUT', { notes: 'No' }],
    [
      progressUrl(publishedGameId, '/complete'),
      'POST',
      { runId: randomUUID() },
    ],
    [progressUrl(publishedGameId), 'DELETE', undefined],
  ] as const) {
    const response = await fetch(url, {
      method,
      headers: {
        ...authHeaders(adminToken),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    assert.equal(response.status, 403);
  }

  const draftProgressResponse = await fetch(progressUrl(draftGameId), {
    headers: authHeaders(clientAToken),
  });
  assert.equal(draftProgressResponse.status, 404);
  const draftCompletionResponse = await fetch(
    progressUrl(draftGameId, '/complete'),
    {
      method: 'POST',
      headers: {
        ...authHeaders(clientAToken),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ runId: randomUUID() }),
    },
  );
  assert.equal(draftCompletionResponse.status, 404);
  assert.equal(
    await dataSource.getRepository(GameProgress).countBy({
      userId: clientAId,
      gameId: draftGameId,
    }),
    0,
  );

  const ownDeleteResponse = await fetch(progressUrl(publishedGameId), {
    method: 'DELETE',
    headers: authHeaders(clientAToken),
  });
  assert.equal(ownDeleteResponse.status, 200);
  assert.equal(
    await dataSource.getRepository(GameProgress).countBy({
      userId: clientAId,
      gameId: publishedGameId,
    }),
    0,
  );
  assert.equal(
    await dataSource.getRepository(GameProgress).countBy({
      userId: clientBId,
      gameId: publishedGameId,
    }),
    1,
  );
  assert.equal(ownDeleteResponse.headers.get('cache-control'), 'no-store');
});

test('game soft deletion removes progress and user deletion cascades progress', async () => {
  const temporaryUser = await createUser('CLIENT', 'Cascade test client');
  await dataSource.getRepository(GameProgress).save({
    id: randomUUID(),
    userId: temporaryUser.id,
    gameId: publishedGameId,
    timesCompleted: 1,
    lastCompletedAt: new Date(),
    lastRunId: randomUUID(),
    notes: 'Privada',
  });
  await dataSource.getRepository(User).delete({ id: temporaryUser.id });
  assert.equal(
    await dataSource.getRepository(GameProgress).countBy({
      userId: temporaryUser.id,
      gameId: publishedGameId,
    }),
    0,
  );

  const response = await fetch(
    `${baseUrl}/api/games/admin/${publishedGameId}`,
    {
      method: 'DELETE',
      headers: authHeaders(adminToken),
    },
  );
  assert.equal(response.status, 200);
  assert.equal(
    await dataSource.getRepository(GameProgress).countBy({
      gameId: publishedGameId,
    }),
    0,
  );
});
