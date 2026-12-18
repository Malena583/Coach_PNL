import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import argon2 from 'argon2';
import test, { after, before } from 'node:test';
import jwt from 'jsonwebtoken';
import { In, IsNull } from 'typeorm';
import { app } from '../../app';
import { env } from '../../config/env';
import { dataSource } from '../../database/dataSource';
import { RefreshToken } from '../auth/entity/RefreshToken';
import { User } from '../auth/entity/User';
import { createRefreshTokenPair } from '../auth/service/refreshToken';
import { UserAudit } from './entity/UserAudit';

let server: Server;
let baseUrl: string;
let adminId: string;
let clientId: string;
let adminToken: string;
let clientToken: string;
let clientEmail: string;
const clientPassword = 'temporary client password';

async function createUser(role: 'ADMIN' | 'CLIENT', email: string) {
  const id = randomUUID();
  await dataSource.getRepository(User).save({
    id,
    name: role === 'ADMIN' ? 'Admin de prueba' : 'Cliente de prueba',
    email,
    passwordHash: await argon2.hash(clientPassword),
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
  const suffix = randomUUID();
  const admin = await createUser('ADMIN', `${suffix}-admin@example.invalid`);
  clientEmail = `${suffix}-client@example.invalid`;
  const client = await createUser('CLIENT', clientEmail);
  adminId = admin.id;
  clientId = client.id;
  adminToken = admin.token;
  clientToken = client.token;
  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Users integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    const ids = [adminId, clientId].filter(Boolean);
    if (ids.length) {
      await dataSource.getRepository(UserAudit).delete([
        { actorUserId: In(ids) },
        { targetUserId: In(ids) },
      ]);
      await dataSource.getRepository(User).delete({ id: In(ids) });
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

test('user administration enforces roles, self-protection, account revocation, and auditing', async () => {
  const adminHeaders = {
    Authorization: `Bearer ${adminToken}`,
    'Content-Type': 'application/json',
  };
  const clientHeaders = {
    Authorization: `Bearer ${clientToken}`,
    'Content-Type': 'application/json',
  };
  const usersUrl = `${baseUrl}/api/users/admin`;

  assert.equal((await fetch(usersUrl)).status, 401);
  assert.equal((await fetch(usersUrl, { headers: clientHeaders })).status, 403);

  const listResponse = await fetch(`${usersUrl}?search=Cliente%20de%20prueba`, {
    headers: adminHeaders,
  });
  assert.equal(listResponse.status, 200);
  const listBody = await listResponse.json();
  const serializedList = JSON.stringify(listBody);
  assert.equal(serializedList.includes('passwordHash'), false);
  assert.equal(serializedList.includes('password_hash'), false);
  assert.equal(serializedList.includes(clientPassword), false);

  const selfRole = await fetch(`${usersUrl}/${adminId}/role`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ role: 'CLIENT' }),
  });
  assert.equal(selfRole.status, 403);
  const selfStatus = await fetch(`${usersUrl}/${adminId}/status`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(selfStatus.status, 403);

  const pair = createRefreshTokenPair(clientId);
  await dataSource.getRepository(RefreshToken).save(pair.record);
  const roleChange = await fetch(`${usersUrl}/${clientId}/role`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ role: 'ADMIN' }),
  });
  assert.equal(roleChange.status, 200);
  const deactivation = await fetch(`${usersUrl}/${clientId}/status`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(deactivation.status, 200);
  const statusBody = await deactivation.json();
  assert.equal(statusBody.data.isActive, false);

  assert.equal((await fetch(`${baseUrl}/api/inquiries/me`, { headers: clientHeaders })).status, 401);
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: clientEmail,
      password: clientPassword,
    }),
  });
  assert.equal(loginResponse.status, 401);
  const refreshResponse = await fetch(`${baseUrl}/api/auth/refresh`, {
    method: 'POST',
    headers: { Cookie: `refreshToken=${pair.token}` },
  });
  assert.equal(refreshResponse.status, 401);
  assert.equal(
    await dataSource.getRepository(RefreshToken).countBy({
      userId: clientId,
      revokedAt: IsNull(),
    }),
    0,
  );

  const audits = await dataSource.getRepository(UserAudit).find({
    where: { targetUserId: clientId, actorUserId: adminId },
    order: { createdAt: 'ASC' },
  });
  assert.deepEqual(
    audits.map(({ action }) => action),
    ['ROLE_CHANGED', 'STATUS_CHANGED'],
  );
  assert.deepEqual(
    audits.map(({ previousValue, newValue }) => [previousValue, newValue]),
    [['CLIENT', 'ADMIN'], ['true', 'false']],
  );

  const reactivation = await fetch(`${usersUrl}/${clientId}/status`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ isActive: true }),
  });
  assert.equal(reactivation.status, 200);
});
