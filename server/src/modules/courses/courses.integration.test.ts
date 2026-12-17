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
import { Course } from './entity/Course';
import { Enrollment } from './entity/Enrollment';

let server: Server;
let baseUrl: string;
let clientAId: string;
let clientBId: string;
let adminId: string;
let clientAToken: string;
let clientBToken: string;
let adminToken: string;
let courseIds: string[] = [];
let techniqueIds: string[] = [];
let publishedCourseId: string;
let publishedCourseSlug: string;
let draftCourseId: string;
let draftCourseSlug: string;
let publishedTechniqueSlug: string;

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

const myEnrollmentsUrl = (courseId?: string) =>
  `${baseUrl}/api/courses/me/enrollments${courseId ? `/${courseId}` : ''}`;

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
  const clientA = await createUser('CLIENT', 'Course client A');
  const clientB = await createUser('CLIENT', 'Course client B');
  const admin = await createUser('ADMIN', 'Course admin');
  clientAId = clientA.id;
  clientBId = clientB.id;
  adminId = admin.id;
  clientAToken = clientA.token;
  clientBToken = clientB.token;
  adminToken = admin.token;

  const publishedTechniqueId = randomUUID();
  const draftTechniqueId = randomUUID();
  techniqueIds = [publishedTechniqueId, draftTechniqueId];
  publishedTechniqueSlug = `course-technique-${suffix}`;
  await dataSource.getRepository(Technique).save([
    {
      id: publishedTechniqueId,
      slug: publishedTechniqueSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Técnica pública para curso',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
    {
      id: draftTechniqueId,
      slug: `course-technique-draft-${suffix}`,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Técnica borrador para curso',
      category: 'Integración',
      vak: TechniqueVak.VISUAL,
      summary: 'Resumen.',
      blocks: [{ type: 'TEXT', title: 'Bloque', body: 'Texto.' }],
    },
  ]);

  publishedCourseId = randomUUID();
  draftCourseId = randomUUID();
  courseIds = [publishedCourseId, draftCourseId];
  publishedCourseSlug = `curso-publicado-${suffix}`;
  draftCourseSlug = `curso-borrador-${suffix}`;
  await dataSource.getRepository(Course).save([
    {
      id: publishedCourseId,
      slug: publishedCourseSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Curso publicado',
      summary: 'Resumen.',
      description: 'Descripción.',
      schedule: 'Sábados 10:00 hs',
      techniques: [
        { id: publishedTechniqueId },
        { id: draftTechniqueId },
      ],
    },
    {
      id: draftCourseId,
      slug: draftCourseSlug,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Curso borrador',
      summary: 'Resumen.',
      description: 'Descripción.',
      schedule: 'A coordinar',
      techniques: [],
    },
  ]);

  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Courses integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    if (courseIds.length) {
      await dataSource.getRepository(Course).delete({ id: In(courseIds) });
    }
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

test('draft courses are hidden and cannot be enrolled in; published techniques are filtered', async () => {
  const listResponse = await fetch(`${baseUrl}/api/courses`);
  assert.equal(listResponse.status, 200);
  const listPayload = (await listResponse.json()) as {
    data: Array<{ slug: string }>;
  };
  assert.equal(
    listPayload.data.some(({ slug }) => slug === publishedCourseSlug),
    true,
  );
  assert.equal(
    listPayload.data.some(({ slug }) => slug === draftCourseSlug),
    false,
  );
  const clientListResponse = await fetch(`${baseUrl}/api/courses`, {
    headers: authHeaders(clientAToken),
  });
  const clientListPayload = (await clientListResponse.json()) as {
    data: Array<{ slug: string }>;
  };
  assert.equal(
    clientListPayload.data.some(({ slug }) => slug === draftCourseSlug),
    false,
  );

  const draftResponse = await fetch(`${baseUrl}/api/courses/${draftCourseSlug}`);
  assert.equal(draftResponse.status, 404);
  const detailResponse = await fetch(
    `${baseUrl}/api/courses/${publishedCourseSlug}`,
  );
  assert.equal(detailResponse.status, 200);
  const detail = (await detailResponse.json()).data as {
    techniques: Array<{ slug: string }>;
  };
  assert.deepEqual(
    detail.techniques.map(({ slug }) => slug),
    [publishedTechniqueSlug],
  );

  const visitorEnroll = await fetch(myEnrollmentsUrl(publishedCourseId), {
    method: 'POST',
  });
  assert.equal(visitorEnroll.status, 401);
  const adminEnroll = await fetch(myEnrollmentsUrl(publishedCourseId), {
    method: 'POST',
    headers: authHeaders(adminToken),
  });
  assert.equal(adminEnroll.status, 403);
  const draftEnroll = await fetch(myEnrollmentsUrl(draftCourseId), {
    method: 'POST',
    headers: authHeaders(clientAToken),
  });
  assert.equal(draftEnroll.status, 404);
  assert.equal(
    await dataSource.getRepository(Enrollment).countBy({
      courseId: draftCourseId,
    }),
    0,
  );
});

test('enrollment is idempotent, reactivates in place, and remains private to its owner', async () => {
  const enroll = () =>
    fetch(myEnrollmentsUrl(publishedCourseId), {
      method: 'POST',
      headers: authHeaders(clientAToken),
    });
  const first = await enroll();
  assert.equal(first.status, 201);
  assert.equal(first.headers.get('cache-control'), 'no-store');
  const firstDto = (await first.json()).data as {
    courseId: string;
    status: string;
  };
  assert.equal(firstDto.courseId, publishedCourseId);
  assert.equal(firstDto.status, 'ACTIVE');
  assert.equal('userId' in firstDto, false);

  await enroll();
  const initialRow = await dataSource.getRepository(Enrollment).findOneByOrFail({
    userId: clientAId,
    courseId: publishedCourseId,
  });
  assert.equal(
    await dataSource.getRepository(Enrollment).countBy({
      userId: clientAId,
      courseId: publishedCourseId,
    }),
    1,
  );

  const cancel = await fetch(myEnrollmentsUrl(publishedCourseId), {
    method: 'DELETE',
    headers: authHeaders(clientAToken),
  });
  assert.equal(cancel.status, 200);
  const cancelledRow = await dataSource.getRepository(Enrollment).findOneByOrFail({
    userId: clientAId,
    courseId: publishedCourseId,
  });
  assert.equal(cancelledRow.id, initialRow.id);
  assert.equal(cancelledRow.status, 'CANCELLED');

  await enroll();
  const reactivatedRow = await dataSource.getRepository(Enrollment).findOneByOrFail({
    userId: clientAId,
    courseId: publishedCourseId,
  });
  assert.equal(reactivatedRow.id, initialRow.id);
  assert.equal(reactivatedRow.status, 'ACTIVE');

  const clientBEnroll = await fetch(myEnrollmentsUrl(publishedCourseId), {
    method: 'POST',
    headers: authHeaders(clientBToken),
  });
  assert.equal(clientBEnroll.status, 201);
  const clientBList = await fetch(myEnrollmentsUrl(), {
    headers: authHeaders(clientBToken),
  });
  assert.equal(clientBList.headers.get('cache-control'), 'no-store');
  const clientBPayload = (await clientBList.json()).data as Array<{
    courseId: string;
    status: string;
  }>;
  assert.equal(clientBPayload.length, 1);
  assert.equal(clientBPayload[0].courseId, publishedCourseId);
  assert.equal(clientBPayload[0].status, 'ACTIVE');
  assert.equal('userId' in clientBPayload[0], false);
  assert.equal('name' in clientBPayload[0], false);
  assert.equal('email' in clientBPayload[0], false);
  assert.equal(clientBPayload.length, 1);

  const clientBOwnCancel = await fetch(myEnrollmentsUrl(publishedCourseId), {
    method: 'DELETE',
    headers: authHeaders(clientBToken),
  });
  assert.equal(clientBOwnCancel.status, 200);
  assert.equal(
    (
      await dataSource.getRepository(Enrollment).findOneByOrFail({
        userId: clientAId,
        courseId: publishedCourseId,
      })
    ).status,
    'ACTIVE',
  );

  const adminResponse = await fetch(
    `${baseUrl}/api/courses/admin/${publishedCourseId}/enrollments`,
    { headers: authHeaders(adminToken) },
  );
  assert.equal(adminResponse.status, 200);
  const adminPayload = (await adminResponse.json()).data as Array<{
    name: string;
    email: string;
    createdAt: string;
    status: string;
  }>;
  assert.equal(adminPayload.length, 2);
  assert.deepEqual(
    adminPayload.map(({ name }) => name).sort(),
    ['Course client A', 'Course client B'],
  );
  assert.equal('userId' in adminPayload[0], false);

  const clientAdminList = await fetch(
    `${baseUrl}/api/courses/admin/${publishedCourseId}/enrollments`,
    { headers: authHeaders(clientAToken) },
  );
  assert.equal(clientAdminList.status, 403);
});
