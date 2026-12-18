import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import test, { after, before } from 'node:test';
import jwt from 'jsonwebtoken';
import { In } from 'typeorm';
import { app } from '../../app';
import { ContentStatus } from '../../common/crud/ContentStatus';
import { env } from '../../config/env';
import { dataSource } from '../../database/dataSource';
import { User } from '../auth/entity/User';
import { Technique, TechniqueVak } from '../techniques/entity/Technique';
import { Inquiry } from './entity/Inquiry';

let server: Server;
let baseUrl: string;
let clientAId: string;
let clientBId: string;
let adminId: string;
let clientAToken: string;
let clientBToken: string;
let adminToken: string;
let publishedTechniqueId: string;
let draftTechniqueId: string;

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
    expiresIn: '5m',
    algorithm: 'HS256',
  });
  return { id, token };
}

before(async () => {
  await dataSource.initialize();
  const clientA = await createUser('CLIENT', 'Consulta cliente A');
  const clientB = await createUser('CLIENT', 'Consulta cliente B');
  const admin = await createUser('ADMIN', 'Consulta administrador');
  clientAId = clientA.id;
  clientBId = clientB.id;
  adminId = admin.id;
  clientAToken = clientA.token;
  clientBToken = clientB.token;
  adminToken = admin.token;
  publishedTechniqueId = randomUUID();
  draftTechniqueId = randomUUID();
  await dataSource.getRepository(Technique).save([
    {
      id: publishedTechniqueId,
      slug: `inquiry-published-${randomUUID()}`,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Técnica pública para consulta',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
    {
      id: draftTechniqueId,
      slug: `inquiry-draft-${randomUUID()}`,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Técnica borrador para consulta',
      category: 'Integración',
      vak: TechniqueVak.AUDITIVO,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
  ]);
  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Inquiry integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    if (clientAId) {
      await dataSource.getRepository(Inquiry).delete({ userId: clientAId });
    }
    const techniqueIds = [publishedTechniqueId, draftTechniqueId].filter(Boolean);
    if (techniqueIds.length) {
      await dataSource.getRepository(Technique).delete({ id: In(techniqueIds) });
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

test('inquiries are private, limited to three open, and accept only published recommendations', async () => {
  const ownUrl = `${baseUrl}/api/inquiries/me`;
  const headersA = {
    Authorization: `Bearer ${clientAToken}`,
    'Content-Type': 'application/json',
  };
  const headersB = { Authorization: `Bearer ${clientBToken}` };
  const adminHeaders = {
    Authorization: `Bearer ${adminToken}`,
    'Content-Type': 'application/json',
  };

  assert.equal((await fetch(ownUrl)).status, 401);
  assert.equal((await fetch(ownUrl, { headers: headersA })).status, 200);
  const first = await fetch(ownUrl, {
    method: 'POST',
    headers: headersA,
    body: JSON.stringify({ goal: 'Quiero trabajar mi confianza', vakChannel: 'VISUAL' }),
  });
  assert.equal(first.status, 201);
  const firstBody = await first.json();
  const firstId = firstBody.data.id as string;

  for (const goal of ['Objetivo dos', 'Objetivo tres']) {
    const response = await fetch(ownUrl, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ goal, vakChannel: 'NO_SE' }),
    });
    assert.equal(response.status, 201);
    await response.json();
  }
  const fourth = await fetch(ownUrl, {
    method: 'POST',
    headers: headersA,
    body: JSON.stringify({ goal: 'Objetivo cuatro', vakChannel: 'KINESTESICO' }),
  });
  assert.equal(fourth.status, 409);

  const otherClientList = await fetch(ownUrl, { headers: headersB });
  assert.deepEqual((await otherClientList.json()).data, []);

  const draftAnswer = await fetch(
    `${baseUrl}/api/inquiries/admin/${firstId}/answer`,
    {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({
        reply: 'Prueba de recomendación no publicada.',
        recommendedTechniqueId: draftTechniqueId,
      }),
    },
  );
  assert.equal(draftAnswer.status, 400);

  const answer = await fetch(`${baseUrl}/api/inquiries/admin/${firstId}/answer`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({
      reply: 'Te recomiendo comenzar por este ejercicio.',
      recommendedTechniqueId: publishedTechniqueId,
    }),
  });
  assert.equal(answer.status, 200);
  assert.equal((await answer.json()).data.status, 'ANSWERED');

  await dataSource
    .getRepository(Technique)
    .update({ id: publishedTechniqueId }, { status: ContentStatus.DRAFT });
  const ownList = await fetch(ownUrl, { headers: headersA });
  const ownItems = (await ownList.json()).data;
  assert.equal(ownItems.length, 3);
  const answered = ownItems.find((item: { id: string }) => item.id === firstId);
  assert.equal(answered.reply, 'Te recomiendo comenzar por este ejercicio.');
  assert.equal(answered.recommendedTechnique, null);

  const newOpenAfterAnswer = await fetch(ownUrl, {
    method: 'POST',
    headers: headersA,
    body: JSON.stringify({ goal: 'Ahora puedo abrir otra', vakChannel: 'NO_SE' }),
  });
  assert.equal(newOpenAfterAnswer.status, 201);
  await newOpenAfterAnswer.json();
});
