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
import { RefreshToken } from './entity/RefreshToken';
import { User } from './entity/User';
import { createRefreshTokenPair } from './service/refreshToken';

let server: Server;
let baseUrl: string;
let userId: string;
let otherUserId: string;
let userToken: string;
const userPassword = 'correct profile password';

async function createUser(name: string, email: string) {
  const id = randomUUID();
  await dataSource.getRepository(User).save({
    id,
    name,
    email,
    passwordHash: await argon2.hash(userPassword),
    role: 'CLIENT',
    isActive: true,
    privacyAcceptedAt: new Date(),
  });
  return id;
}

before(async () => {
  await dataSource.initialize();
  const suffix = randomUUID();
  userId = await createUser('Perfil propio', `${suffix}-own@example.invalid`);
  otherUserId = await createUser('Otro cliente', `${suffix}-other@example.invalid`);
  userToken = jwt.sign({}, env.ACCESS_TOKEN_SECRET, {
    subject: userId,
    expiresIn: '5m',
    algorithm: 'HS256',
  });
  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Profile integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    const ids = [userId, otherUserId].filter(Boolean);
    if (ids.length) {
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

test('profile changes verify the current password, revoke sessions, and stay own-only', async () => {
  const headers = {
    Authorization: `Bearer ${userToken}`,
    'Content-Type': 'application/json',
  };
  const path = `${baseUrl}/api/auth/me`;

  const unknownIdPath = await fetch(`${path}/${otherUserId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ name: 'Cambio ajeno' }),
  });
  assert.equal(unknownIdPath.status, 404);

  const ownUpdateResponse = await fetch(path, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ id: otherUserId, name: 'Perfil actualizado' }),
  });
  assert.equal(ownUpdateResponse.status, 200);
  const ownUpdateBody = await ownUpdateResponse.json();
  assert.equal(ownUpdateBody.data.id, userId);
  assert.equal(
    (await dataSource.getRepository(User).findOneByOrFail({ id: otherUserId })).name,
    'Otro cliente',
  );

  const wrongPassword = await fetch(path, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      name: 'Perfil actualizado',
      currentPassword: 'incorrecta',
      newPassword: 'new secure password 123',
      confirmPassword: 'new secure password 123',
    }),
  });
  assert.equal(wrongPassword.status, 400);
  assert.equal(
    await dataSource.getRepository(RefreshToken).countBy({
      userId,
      revokedAt: IsNull(),
    }),
    0,
  );

  const weakPassword = await fetch(path, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      name: 'Perfil actualizado',
      currentPassword: userPassword,
      newPassword: '12345678901',
      confirmPassword: '12345678901',
    }),
  });
  assert.equal(weakPassword.status, 400);

  const refreshPairs = [
    createRefreshTokenPair(userId),
    createRefreshTokenPair(userId),
  ];
  await dataSource
    .getRepository(RefreshToken)
    .save(refreshPairs.map((pair) => pair.record));
  const changedPassword = 'new secure password 123';
  const success = await fetch(path, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      name: 'Perfil actualizado',
      currentPassword: userPassword,
      newPassword: changedPassword,
      confirmPassword: changedPassword,
    }),
  });
  assert.equal(success.status, 200);
  const body = await success.json();
  const serialized = JSON.stringify(body);
  assert.equal(body.data.id, userId);
  assert.equal(serialized.includes('passwordHash'), false);
  assert.equal(serialized.includes('password_hash'), false);
  assert.equal(serialized.includes('accessToken'), false);
  assert.equal(serialized.includes('refreshToken'), false);
  assert.equal(
    await dataSource.getRepository(RefreshToken).countBy({
      userId,
      revokedAt: IsNull(),
    }),
    0,
  );
  const storedUser = await dataSource.getRepository(User).findOne({
    where: { id: userId },
    select: ['id', 'passwordHash'],
  });
  assert.ok(storedUser);
  assert.equal(await argon2.verify(storedUser.passwordHash, changedPassword), true);
});
