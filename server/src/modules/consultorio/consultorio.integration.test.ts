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
import { CaseFileErasureAudit } from './entity/CaseFileErasureAudit';
import { CaseFileErasureRequest } from './entity/CaseFileErasureRequest';
import { ConsentRecord } from './entity/ConsentRecord';
import { PrivacyPolicy } from './entity/PrivacyPolicy';
import { User } from '../auth/entity/User';
import { caseFileService } from './service/caseFile.service';

let server: Server;
let clientId: string;
let otherClientId: string;
let adminId: string;
let clientCaseFileId: string | null = null;
let otherCaseFileId: string | null = null;
let baseUrl: string;
let token: string;
let otherToken: string;
let adminToken: string;
const sensitiveMarker = `secret-${randomUUID()}`;
const sessionMarker = `observation-${randomUUID()}`;

function pdfContainsText(pdf: Buffer, text: string): boolean {
  const raw = pdf.toString('latin1');
  const encodedText = [...raw.matchAll(/<([0-9a-f]+)>/gi)]
    .map(([, hex]) => Buffer.from(hex, 'hex').toString('latin1'))
    .join('');
  const normalize = (value: string) =>
    value.toLocaleLowerCase().replace(/\s+/g, '');
  return normalize(raw).includes(normalize(text)) ||
    normalize(encodedText).includes(normalize(text));
}

function authHeaders(value: string) {
  return { Authorization: `Bearer ${value}` };
}

before(async () => {
  await dataSource.initialize();
  clientId = randomUUID();
  otherClientId = randomUUID();
  adminId = randomUUID();
  const users = dataSource.getRepository(User);
  await users.save([
    ...[clientId, otherClientId].map((id) =>
      users.create({
        id,
        name: 'Integration CLIENT',
        email: `${id}@example.invalid`,
        passwordHash: 'integration-test-hash',
        role: 'CLIENT',
        isActive: true,
        privacyAcceptedAt: new Date(),
      }),
    ),
    users.create({
      id: adminId,
      name: 'Integration ADMIN',
      email: `${adminId}@example.invalid`,
      passwordHash: 'integration-test-hash',
      role: 'ADMIN',
      isActive: true,
      privacyAcceptedAt: new Date(),
    }),
  ]);
  await caseFileService.publishPolicy({
    text: 'Finalidad: gestionar el proceso de consultoría. Responsable: el coach. Destinatarios: personal autorizado. Los datos sensibles son facultativos. Derechos de acceso, rectificación y supresión.',
    requiresReconsent: true,
  });
  adminToken = jwt.sign({}, env.ACCESS_TOKEN_SECRET, {
    subject: adminId,
    expiresIn: '2m',
    algorithm: 'HS256',
  });
  token = jwt.sign({}, env.ACCESS_TOKEN_SECRET, {
    subject: clientId,
    expiresIn: '2m',
    algorithm: 'HS256',
  });
  otherToken = jwt.sign({}, env.ACCESS_TOKEN_SECRET, {
    subject: otherClientId,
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
  for (const id of [clientCaseFileId, otherCaseFileId]) {
    if (!id) continue;
    await dataSource.getRepository(CaseFileAudit).delete({ caseFileId: id });
    await dataSource.getRepository(CaseFile).delete({ id });
  }
  if (adminId) {
    await dataSource.getRepository(CaseFileAudit).delete({
      actorUserId: adminId,
    });
    await dataSource.getRepository(CaseFileErasureAudit).delete({
      actorUserId: adminId,
    });
  }
  for (const id of [clientId, otherClientId]) {
    if (id) {
      await dataSource
        .getRepository(CaseFileErasureRequest)
        .delete({ clientUserId: id });
    }
  }
  if (clientId) {
    await dataSource.getRepository(User).delete({ id: clientId });
  }
  if (otherClientId) {
    await dataSource.getRepository(User).delete({ id: otherClientId });
  }
  if (adminId) {
    await dataSource.getRepository(User).delete({ id: adminId });
  }
  if (server?.listening) {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (dataSource.isInitialized) await dataSource.destroy();
});

test('CLIENT workflow is private, append-only, and isolated from coach data', async () => {
  const privateRoute = await fetch(`${baseUrl}/api/consultorio/casefiles`, {
    headers: authHeaders(token),
  });
  assert.equal(privateRoute.status, 403);

  const policyResponse = await fetch(
    `${baseUrl}/api/consultorio/policies/active`,
    { headers: authHeaders(token) },
  );
  assert.equal(policyResponse.status, 200);
  assert.equal((await policyResponse.json()).data.isActive, true);

  const updateResponse = await fetch(`${baseUrl}/api/consultorio/me`, {
    method: 'PUT',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Persona cliente',
      birthDate: '1980-01-02',
      contact: '555-0100',
      occupation: 'Integración',
      startDate: '2026-03-01',
      referredBy: 'Consulta directa',
      guardianName: null,
      guardianConsent: false,
      frequency: 'Semanal',
      sessionDuration: 60,
      fee: 150,
      demand: {
        demand: sensitiveMarker,
        presentState: 'Estado presente',
        desiredState: 'Estado deseado',
        objective: 'Objetivo verificable',
      },
      history: { context: 'Contexto privado' },
    }),
  });
  assert.equal(updateResponse.status, 200);
  const ownFile = (await updateResponse.json()).data;
  clientCaseFileId = ownFile.id;
  assert.equal(ownFile.status, 'DRAFT');
  assert.equal(ownFile.declared.currency, 'ARS');

  const coachKeys = ['profile', 'sessions', 'progress', 'privateCoach'];
  for (const key of coachKeys) assert.equal(key in ownFile, false);

  const accepted = await fetch(`${baseUrl}/api/consultorio/me/consent`, {
    method: 'POST',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ accepted: true }),
  });
  assert.equal(accepted.status, 200);
  const acceptedPayload = (await accepted.json()).data;
  assert.equal(acceptedPayload.consent.isCurrent, true);
  assert.equal(acceptedPayload.consent.latest.medium, 'DIGITAL');

  const submitted = await fetch(`${baseUrl}/api/consultorio/me/submit`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  assert.equal(submitted.status, 200);
  assert.equal((await submitted.json()).data.status, 'SUBMITTED');

  const updatedPolicy = await caseFileService.publishPolicy({
    text: 'Versión dos: finalidad, responsable, destinatarios, datos sensibles y derechos.',
    requiresReconsent: true,
  });
  const draftAgain = await fetch(`${baseUrl}/api/consultorio/me`, {
    method: 'PUT',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ contact: '555-0101' }),
  });
  assert.equal(draftAgain.status, 200);
  const oldConsentSubmit = await fetch(`${baseUrl}/api/consultorio/me/submit`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  assert.equal(oldConsentSubmit.status, 409);

  const renewedConsent = await fetch(`${baseUrl}/api/consultorio/me/consent`, {
    method: 'POST',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ accepted: true }),
  });
  assert.equal(renewedConsent.status, 200);
  assert.equal(
    (await renewedConsent.json()).data.consent.latest.policyVersion,
    updatedPolicy.version,
  );
  const resubmitted = await fetch(`${baseUrl}/api/consultorio/me/submit`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  assert.equal(resubmitted.status, 200);

  const clientDto = await caseFileService.getMe(clientId);
  assert.equal(clientDto.id, clientCaseFileId);
  for (const key of coachKeys) {
    assert.equal(key in clientDto, false);
    assert.equal(key in clientDto.declared, false);
  }

  const otherCaseFile = await caseFileService.create(adminId, {
    clientUserId: otherClientId,
    name: 'Otra persona',
    birthDate: '1985-06-07',
    contact: '555-0200',
    occupation: 'Integración',
    startDate: '2026-03-01',
    referredBy: 'Consulta directa',
    guardianName: null,
    guardianConsent: false,
    frequency: 'Quincenal',
    sessionDuration: 60,
    fee: 100,
    currency: 'ARS',
    consentMedium: 'PAPER',
  });
  otherCaseFileId = otherCaseFile.id;
  const forbiddenOtherFile = await fetch(
    `${baseUrl}/api/consultorio/casefiles/${otherCaseFileId}`,
    { headers: authHeaders(token) },
  );
  assert.equal(forbiddenOtherFile.status, 403);
  assert.equal(clientDto.id === otherCaseFileId, false);

  const inboxResponse = await fetch(`${baseUrl}/api/consultorio/inbox`, {
    headers: authHeaders(adminToken),
  });
  assert.equal(inboxResponse.status, 200);
  assert.ok(
    (await inboxResponse.json()).data.some(
      (caseFile: { id: string }) => caseFile.id === clientCaseFileId,
    ),
  );
  const activationResponse = await fetch(
    `${baseUrl}/api/consultorio/casefiles/${clientCaseFileId}/activate`,
    { method: 'POST', headers: authHeaders(adminToken) },
  );
  assert.equal(activationResponse.status, 200);
  assert.equal((await activationResponse.json()).data.status, 'ACTIVE');

  const clientFileId = clientCaseFileId;
  assert.ok(clientFileId);
  const erasureRequestResponse = await fetch(
    `${baseUrl}/api/consultorio/me/erasure-request`,
    { method: 'POST', headers: authHeaders(token) },
  );
  assert.equal(erasureRequestResponse.status, 201);
  const pendingRequest = (await erasureRequestResponse.json()).data;
  assert.equal(pendingRequest.status, 'PENDING');
  assert.ok(new Date(pendingRequest.requestedAt).getTime() > 0);
  assert.equal(await dataSource.getRepository(CaseFile).countBy({
    id: clientFileId,
  }), 1);
  assert.equal(
    (await dataSource.getRepository(CaseFile).findOneByOrFail({
      id: clientFileId,
    })).status,
    'ACTIVE',
  );
  const duplicateErasureRequest = await fetch(
    `${baseUrl}/api/consultorio/me/erasure-request`,
    { method: 'POST', headers: authHeaders(token) },
  );
  assert.equal(duplicateErasureRequest.status, 409);

  const otherClientRequestStatus = await fetch(
    `${baseUrl}/api/consultorio/me/erasure-request`,
    { headers: authHeaders(otherToken) },
  );
  assert.equal(otherClientRequestStatus.status, 200);
  assert.equal((await otherClientRequestStatus.json()).data.request, null);
  const clientForbiddenInbox = await fetch(
    `${baseUrl}/api/consultorio/erasure-requests`,
    { headers: authHeaders(token) },
  );
  assert.equal(clientForbiddenInbox.status, 403);

  const pendingInbox = await fetch(
    `${baseUrl}/api/consultorio/erasure-requests`,
    { headers: authHeaders(adminToken) },
  );
  assert.equal(pendingInbox.status, 200);
  assert.ok(
    (await pendingInbox.json()).data.some(
      (request: { caseFileId: string }) => request.caseFileId === clientFileId,
    ),
  );
  const resolvedResponse = await fetch(
    `${baseUrl}/api/consultorio/casefiles/${clientFileId}/erasure-request/resolve`,
    { method: 'POST', headers: authHeaders(adminToken) },
  );
  assert.equal(resolvedResponse.status, 200);
  const resolvedRequest = (await resolvedResponse.json()).data;
  assert.equal(resolvedRequest.status, 'RESOLVED');
  assert.ok(new Date(resolvedRequest.resolvedAt).getTime() > 0);
  const storedRequest = await dataSource
    .getRepository(CaseFileErasureRequest)
    .findOneByOrFail({ caseFileId: clientFileId });
  assert.equal(storedRequest.clientUserId, clientId);
  assert.equal(storedRequest.resolvedByUserId, adminId);
  assert.equal(storedRequest.status, 'RESOLVED');
  assert.ok(storedRequest.resolvedAt instanceof Date);
  assert.ok(
    await dataSource.getRepository(CaseFileErasureAudit).countBy({
      actorUserId: adminId,
    }),
  );
  assert.equal(await dataSource.getRepository(CaseFile).countBy({
    id: clientFileId,
  }), 0);
  const resolvedStatusResponse = await fetch(
    `${baseUrl}/api/consultorio/me/erasure-request`,
    { headers: authHeaders(token) },
  );
  assert.equal(
    (await resolvedStatusResponse.json()).data.request.status,
    'RESOLVED',
  );
  const erasedOwnFile = await fetch(`${baseUrl}/api/consultorio/me`, {
    headers: authHeaders(token),
  });
  assert.equal(erasedOwnFile.status, 404);

  const consent = await dataSource.getRepository(ConsentRecord).findOneByOrFail({
    caseFileId: clientFileId,
  });
  await assert.rejects(
    dataSource.query(
      'UPDATE consultorio_consent_records SET revoked_at = now() WHERE id = $1',
      [consent.id],
    ),
  );
  const activePolicies = await dataSource.getRepository(PrivacyPolicy).countBy({
    isActive: true,
  });
  assert.equal(activePolicies, 1);
  const activePolicy = await dataSource.getRepository(PrivacyPolicy).findOneByOrFail({
    isActive: true,
  });
  await assert.rejects(
    dataSource.query(
      'UPDATE consultorio_privacy_policies SET text = $1 WHERE version = $2',
      ['Attempted mutation', activePolicy.version],
    ),
  );
  await assert.rejects(
    dataSource.query(
      'DELETE FROM consultorio_privacy_policies WHERE version = $1',
      [activePolicy.version],
    ),
  );
});

test('ADMIN keeps encrypted coach data, PDF export, audit, and erasure', async () => {
  assert.ok(otherCaseFileId);
  await caseFileService.updateSection(adminId, otherCaseFileId, 'demand', {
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
  await caseFileService.updateSection(adminId, otherCaseFileId, 'profile', {
    systems: ['V'],
    metaprograms: '',
    values: '',
    criteria: '',
    limitingBeliefs: '',
    empoweringBeliefs: '',
    logicalLevels: '',
  });
  await caseFileService.updateSection(adminId, otherCaseFileId, 'sessions', [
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
  const [stored] = await dataSource.query(
    'SELECT encrypted_client_data, encrypted_coach_data FROM consultorio_case_files WHERE id = $1',
    [otherCaseFileId],
  );
  assert.equal(stored.encrypted_client_data.includes(sensitiveMarker), false);
  assert.equal(stored.encrypted_coach_data.includes('Sistemas'), false);
  const [storedSession] = await dataSource.query(
    'SELECT encrypted_content FROM consultorio_sessions WHERE case_file_id = $1',
    [otherCaseFileId],
  );
  assert.equal(storedSession.encrypted_content.includes(sessionMarker), false);

  const details = await caseFileService.get(adminId, otherCaseFileId);
  assert.equal(details.demand.demand, sensitiveMarker);
  assert.equal(details.sessions[0].verbalChanges, sessionMarker);
  const audits = await dataSource.getRepository(CaseFileAudit).find({
    where: { caseFileId: otherCaseFileId },
    order: { createdAt: 'ASC' },
  });
  assert.deepEqual(
    audits.map(({ action }) => action),
    ['CREATE', 'UPDATE', 'UPDATE', 'UPDATE', 'READ'],
  );

  const exportResponse = await fetch(
    `${baseUrl}/api/consultorio/casefiles/${otherCaseFileId}/export`,
    { headers: authHeaders(adminToken) },
  );
  assert.equal(exportResponse.status, 200);
  assert.equal(exportResponse.headers.get('content-type'), 'application/pdf');
  assert.equal(exportResponse.headers.get('cache-control'), 'no-store');
  const pdf = Buffer.from(await exportResponse.arrayBuffer());
  assert.equal(pdf.subarray(0, 5).toString('ascii'), '%PDF-');
  for (const heading of [
    'Datos',
    'Consentimiento',
    'Demanda y objetivo',
    'Historia',
    'Perfil PNL',
    'Sesiones',
    'Progreso',
    'Notas',
    'Fecha de emisión',
    'Página 1',
  ]) {
    assert.ok(pdfContainsText(pdf, heading), `PDF is missing: ${heading}`);
  }
  assert.ok(pdfContainsText(pdf, '07/06/1985'));
  assert.ok(pdfContainsText(pdf, sensitiveMarker));
  assert.equal(pdfContainsText(pdf, otherCaseFileId), false);

  const revokeResponse = await fetch(
    `${baseUrl}/api/consultorio/me/revoke`,
    { method: 'POST', headers: authHeaders(otherToken) },
  );
  assert.equal(revokeResponse.status, 200);
  assert.equal((await revokeResponse.json()).data.status, 'ARCHIVED');
  assert.equal(
    await dataSource.getRepository(CaseFile).countBy({ id: otherCaseFileId }),
    1,
  );

  const eraseResponse = await fetch(
    `${baseUrl}/api/consultorio/casefiles/${otherCaseFileId}`,
    { method: 'DELETE', headers: authHeaders(adminToken) },
  );
  assert.equal(eraseResponse.status, 200);
  const erasedId = otherCaseFileId;
  otherCaseFileId = null;
  assert.equal(await dataSource.getRepository(CaseFile).countBy({ id: erasedId }), 0);
  const erasureAudit = await dataSource
    .getRepository(CaseFileErasureAudit)
    .findOneByOrFail({ actorUserId: adminId });
  assert.ok(erasureAudit.erasedAt instanceof Date);
  const auditColumns = await dataSource.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'consultorio_case_file_erasure_audit'
     ORDER BY ordinal_position`,
  );
  assert.deepEqual(
    auditColumns.map(({ column_name }: { column_name: string }) => column_name),
    ['id', 'actor_user_id', 'erased_at'],
  );
});
