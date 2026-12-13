import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import jwt from 'jsonwebtoken';
import { app } from '../../app';
import { env } from '../../config/env';
import { dataSource } from '../../database/dataSource';
import { CaseFile } from './entity/CaseFile';
import { CaseFileAudit } from './entity/CaseFileAudit';
import { User } from '../auth/entity/User';
import { caseFileService } from './service/caseFile.service';

let server: Server;
let clientId: string;
let adminId: string;
let caseFileId: string | null = null;
let baseUrl: string;
let token: string;
const sensitiveMarker = `secret-${randomUUID()}`;
const sessionMarker = `observation-${randomUUID()}`;

before(async () => {
  await dataSource.initialize();
  clientId = randomUUID();
  await dataSource.getRepository(User).save({
    id: clientId,
    name: 'Integration CLIENT',
    email: `${clientId}@example.invalid`,
    passwordHash: 'integration-test-hash',
    role: 'CLIENT',
    isActive: true,
    privacyAcceptedAt: new Date(),
  });
  adminId = randomUUID();
  await dataSource.getRepository(User).save({
    id: adminId,
    name: 'Integration ADMIN',
    email: `${adminId}@example.invalid`,
    passwordHash: 'integration-test-hash',
    role: 'ADMIN',
    isActive: true,
    privacyAcceptedAt: new Date(),
  });
  token = jwt.sign({}, env.ACCESS_TOKEN_SECRET, {
    subject: clientId,
    expiresIn: '2m',
    algorithm: 'HS256',
  });
  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (caseFileId) {
    await dataSource.transaction(async (manager) => {
      await manager.delete(CaseFileAudit, { caseFileId });
      await manager.delete(CaseFile, { id: caseFileId });
    });
  }
  if (clientId) {
    await dataSource.getRepository(User).delete({ id: clientId });
  }
  if (adminId) {
    await dataSource.getRepository(User).delete({ id: adminId });
  }
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (dataSource.isInitialized) await dataSource.destroy();
});

test('CLIENT receives 403 on the private case file route', async () => {
  const response = await fetch(`${baseUrl}/api/consultorio/casefiles`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 403);
  const payload = await response.json();
  assert.equal(payload.error.code, 'FORBIDDEN');
});

test('sensitive sections are encrypted in PostgreSQL and decrypt for an ADMIN service read', async () => {
  const created = await caseFileService.create(adminId, {
    userId: null,
    name: 'Integration case file',
    birthDate: '1980-01-02',
    contact: '555-0100',
    occupation: 'Integration testing',
    startDate: '2026-03-01',
    referredBy: 'Consulta directa',
    consentAcceptedAt: new Date(),
    guardianName: null,
    guardianConsent: false,
    frequency: 'Semanal',
    sessionDuration: 60,
    fee: 150,
    currency: 'PYG',
    status: 'ACTIVE',
  });
  caseFileId = created.id;

  await caseFileService.updateSection(adminId, caseFileId, 'demand', {
    demand: sensitiveMarker,
    presentState: '',
    desiredState: '',
    objective: '',
    checks: {
      positive: false,
      verifiable: false,
      underControl: false,
      ecological: false,
    },
    evidence: '',
  });

  const [stored] = await dataSource.query(
    'SELECT encrypted_sections FROM consultorio_case_files WHERE id = $1',
    [caseFileId],
  );
  assert.equal(typeof stored.encrypted_sections, 'string');
  assert.equal(stored.encrypted_sections.includes(sensitiveMarker), false);

  await caseFileService.updateSection(adminId, caseFileId, 'sessions', [
    {
      number: 1,
      date: '2026-03-01',
      topic: '',
      techniqueIds: [],
      verbalChanges: sessionMarker,
      nonverbalChanges: '',
      task: '',
      nextPlan: '',
    },
  ]);
  const [storedSession] = await dataSource.query(
    'SELECT encrypted_content FROM consultorio_sessions WHERE case_file_id = $1',
    [caseFileId],
  );
  assert.equal(storedSession.encrypted_content.includes(sessionMarker), false);

  const opened = await caseFileService.get(adminId, caseFileId);
  assert.equal(opened.demand.demand, sensitiveMarker);
  assert.equal(opened.sessions[0].verbalChanges, sessionMarker);

  const audits = await dataSource.getRepository(CaseFileAudit).find({
    where: { caseFileId },
    order: { createdAt: 'ASC' },
  });
  assert.deepEqual(
    audits.map(({ action }) => action),
    ['CREATE', 'UPDATE', 'UPDATE', 'READ'],
  );
});
