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
import { Service } from '../services/entity/Service';
import { Booking, BookingStatus } from './entity/Booking';
import { Slot, SlotStatus } from './entity/Slot';
import { localDateTimeToUtc, utcToLocalDateTime } from './timezone';

let server: Server;
let baseUrl: string;
let clientAId: string;
let clientBId: string;
let adminId: string;
let clientAToken: string;
let clientBToken: string;
let adminToken: string;
let serviceIds: string[] = [];
let slotIds: string[] = [];
let publishedServiceId: string;
let publishedServiceSlug: string;
let draftServiceId: string;
let futureSlotId: string;
let adminCancelSlotId: string;
let pastSlotId: string;
let cancelledSlotId: string;
let draftSlotId: string;

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

const publicSlotsUrl = (serviceId: string) =>
  `${baseUrl}/api/agenda/services/${serviceId}/slots`;
const adminSlotsUrl = (serviceId: string) =>
  `${baseUrl}/api/agenda/admin/services/${serviceId}/slots`;
const ownBookingsUrl = (bookingId?: string) =>
  `${baseUrl}/api/agenda/me/bookings${bookingId ? `/${bookingId}` : ''}`;
const bookUrl = (slotId: string) => `${baseUrl}/api/agenda/slots/${slotId}/book`;

function futureDate(days: number): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCSeconds(0, 0);
  return date;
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
  const clientA = await createUser('CLIENT', 'Agenda client A');
  const clientB = await createUser('CLIENT', 'Agenda client B');
  const admin = await createUser('ADMIN', 'Agenda admin');
  clientAId = clientA.id;
  clientBId = clientB.id;
  adminId = admin.id;
  clientAToken = clientA.token;
  clientBToken = clientB.token;
  adminToken = admin.token;

  publishedServiceId = randomUUID();
  draftServiceId = randomUUID();
  serviceIds = [publishedServiceId, draftServiceId];
  publishedServiceSlug = `agenda-service-${suffix}`;
  await dataSource.getRepository(Service).save([
    {
      id: publishedServiceId,
      slug: publishedServiceSlug,
      status: ContentStatus.PUBLISHED,
      order: 0,
      title: 'Servicio de prueba publicado',
      summary: 'Resumen.',
      description: 'Descripción.',
      durationMinutes: 50,
    },
    {
      id: draftServiceId,
      slug: `agenda-service-draft-${suffix}`,
      status: ContentStatus.DRAFT,
      order: 1,
      title: 'Servicio borrador',
      summary: 'Resumen privado.',
      description: 'Descripción.',
      durationMinutes: 30,
    },
  ]);

  futureSlotId = randomUUID();
  adminCancelSlotId = randomUUID();
  pastSlotId = randomUUID();
  cancelledSlotId = randomUUID();
  draftSlotId = randomUUID();
  slotIds = [
    futureSlotId,
    adminCancelSlotId,
    pastSlotId,
    cancelledSlotId,
    draftSlotId,
  ];
  await dataSource.getRepository(Slot).save([
    {
      id: futureSlotId,
      serviceId: publishedServiceId,
      startsAt: futureDate(4),
      status: SlotStatus.OPEN,
    },
    {
      id: adminCancelSlotId,
      serviceId: publishedServiceId,
      startsAt: futureDate(5),
      status: SlotStatus.OPEN,
    },
    {
      id: pastSlotId,
      serviceId: publishedServiceId,
      startsAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      status: SlotStatus.OPEN,
    },
    {
      id: cancelledSlotId,
      serviceId: publishedServiceId,
      startsAt: futureDate(6),
      status: SlotStatus.CANCELLED,
    },
    {
      id: draftSlotId,
      serviceId: draftServiceId,
      startsAt: futureDate(4),
      status: SlotStatus.OPEN,
    },
  ]);

  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Agenda integration server failed to bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dataSource.isInitialized) {
    if (slotIds.length) {
      await dataSource.getRepository(Booking).delete({ slotId: In(slotIds) });
      await dataSource.getRepository(Slot).delete({ id: In(slotIds) });
    }
    if (serviceIds.length) {
      await dataSource.getRepository(Service).delete({ id: In(serviceIds) });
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

test('public services and agenda expose only published services and free future slots', async () => {
  const serviceListResponse = await fetch(`${baseUrl}/api/services`);
  assert.equal(serviceListResponse.status, 200);
  const serviceList = (await serviceListResponse.json()).data as Array<{
    slug: string;
  }>;
  assert.equal(
    serviceList.some((service) => service.slug === publishedServiceSlug),
    true,
  );
  assert.equal(
    serviceList.some((service) => service.slug.includes('agenda-service-draft')),
    false,
  );

  const availableResponse = await fetch(publicSlotsUrl(publishedServiceId));
  assert.equal(availableResponse.status, 200);
  assert.equal(availableResponse.headers.get('cache-control'), 'no-store');
  const available = (await availableResponse.json()).data as {
    timeZone: string;
    slots: Array<{ id: string; startsAt: string }>;
  };
  assert.equal(available.timeZone, env.APP_TIMEZONE);
  assert.deepEqual(
    available.slots.map((slot) => slot.id),
    [futureSlotId, adminCancelSlotId],
  );
  const draftSlotsResponse = await fetch(publicSlotsUrl(draftServiceId));
  assert.equal(draftSlotsResponse.status, 404);
  const draftServiceResponse = await fetch(
    `${baseUrl}/api/services/agenda-service-draft`,
  );
  assert.equal(draftServiceResponse.status, 404);

  const pastReservation = await fetch(bookUrl(pastSlotId), {
    method: 'POST',
    headers: authHeaders(clientAToken),
  });
  assert.equal(pastReservation.status, 409);
  const cancelledReservation = await fetch(bookUrl(cancelledSlotId), {
    method: 'POST',
    headers: authHeaders(clientAToken),
  });
  assert.equal(cancelledReservation.status, 409);
  const draftReservation = await fetch(bookUrl(draftSlotId), {
    method: 'POST',
    headers: authHeaders(clientAToken),
  });
  assert.equal(draftReservation.status, 409);
  const visitorReservation = await fetch(bookUrl(futureSlotId), {
    method: 'POST',
  });
  assert.equal(visitorReservation.status, 401);
  const adminReservation = await fetch(bookUrl(futureSlotId), {
    method: 'POST',
    headers: authHeaders(adminToken),
  });
  assert.equal(adminReservation.status, 403);
});

test('concurrent booking is exclusive, private, cancellable, and admin can cancel a reserved slot', async () => {
  const simultaneous = await Promise.all([
    fetch(bookUrl(futureSlotId), {
      method: 'POST',
      headers: authHeaders(clientAToken),
    }),
    fetch(bookUrl(futureSlotId), {
      method: 'POST',
      headers: authHeaders(clientBToken),
    }),
  ]);
  assert.deepEqual(
    simultaneous.map((response) => response.status).sort(),
    [201, 409],
  );
  const winnerIndex = simultaneous.findIndex((response) => response.status === 201);
  const loserIndex = 1 - winnerIndex;
  const winnerToken = winnerIndex === 0 ? clientAToken : clientBToken;
  const loserToken = winnerIndex === 0 ? clientBToken : clientAToken;
  const successfulResponse = simultaneous[winnerIndex];
  const booking = (await successfulResponse.json()).data as {
    bookingId: string;
    slotId: string;
    serviceTitle: string;
  };
  assert.equal(booking.slotId, futureSlotId);
  const conflictBody = await simultaneous[loserIndex].json();
  assert.equal(conflictBody.error.message, 'Ese turno ya fue reservado');

  const winnerBookingsResponse = await fetch(ownBookingsUrl(), {
    headers: authHeaders(winnerToken),
  });
  const winnerBookings = (await winnerBookingsResponse.json()).data as {
    timeZone: string;
    bookings: Array<Record<string, unknown>>;
  };
  assert.equal(winnerBookingsResponse.headers.get('cache-control'), 'no-store');
  assert.equal(winnerBookings.timeZone, env.APP_TIMEZONE);
  assert.equal(winnerBookings.bookings.length, 1);
  assert.equal('userId' in winnerBookings.bookings[0], false);
  assert.equal('name' in winnerBookings.bookings[0], false);
  assert.equal('email' in winnerBookings.bookings[0], false);
  const loserBookings = (await (
    await fetch(ownBookingsUrl(), { headers: authHeaders(loserToken) })
  ).json()).data as { bookings: unknown[] };
  assert.equal(loserBookings.bookings.length, 0);

  const stolenCancel = await fetch(ownBookingsUrl(booking.bookingId), {
    method: 'DELETE',
    headers: authHeaders(loserToken),
  });
  assert.equal(stolenCancel.status, 404);
  assert.equal(
    await dataSource.getRepository(Booking).countBy({
      slotId: futureSlotId,
      status: BookingStatus.ACTIVE,
    }),
    1,
  );

  const ownCancel = await fetch(ownBookingsUrl(booking.bookingId), {
    method: 'DELETE',
    headers: authHeaders(winnerToken),
  });
  assert.equal(ownCancel.status, 200);
  const rebook = await fetch(bookUrl(futureSlotId), {
    method: 'POST',
    headers: authHeaders(winnerToken),
  });
  assert.equal(rebook.status, 201);
  assert.equal(
    await dataSource.getRepository(Booking).countBy({
      slotId: futureSlotId,
      status: BookingStatus.ACTIVE,
    }),
    1,
  );

  const adminSlotBooking = await fetch(bookUrl(adminCancelSlotId), {
    method: 'POST',
    headers: authHeaders(loserToken),
  });
  assert.equal(adminSlotBooking.status, 201);
  const adminBookingDto = (await adminSlotBooking.json()).data as {
    bookingId: string;
  };
  const clientCreateSlot = await fetch(adminSlotsUrl(publishedServiceId), {
    method: 'POST',
    headers: {
      ...authHeaders(loserToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ startsAt: utcToLocalDateTime(futureDate(10), env.APP_TIMEZONE) }),
  });
  assert.equal(clientCreateSlot.status, 403);

  const adminSlotList = await fetch(adminSlotsUrl(publishedServiceId), {
    headers: authHeaders(adminToken),
  });
  assert.equal(adminSlotList.status, 200);
  const adminSlotData = (await adminSlotList.json()).data as {
    slots: Array<{
      id: string;
      status: string;
      booking: { name: string; email: string } | null;
    }>;
  };
  const reservedSlot = adminSlotData.slots.find(
    (slot) => slot.id === adminCancelSlotId,
  );
  assert.equal(reservedSlot?.status, 'OPEN');
  assert.equal(reservedSlot?.booking?.email.endsWith('@example.invalid'), true);

  const cancelAdminSlot = await fetch(
    `${baseUrl}/api/agenda/admin/slots/${adminCancelSlotId}/cancel`,
    { method: 'PATCH', headers: authHeaders(adminToken) },
  );
  assert.equal(cancelAdminSlot.status, 200);
  assert.equal(
    (
      await dataSource.getRepository(Booking).findOneByOrFail({
        id: adminBookingDto.bookingId,
      })
    ).status,
    BookingStatus.CANCELLED,
  );

  const pastSlotIdForCancel = randomUUID();
  slotIds.push(pastSlotIdForCancel);
  await dataSource.getRepository(Slot).save({
    id: pastSlotIdForCancel,
    serviceId: publishedServiceId,
    startsAt: new Date(Date.now() - 60 * 60 * 1000),
    status: SlotStatus.OPEN,
  });
  const oldBookingId = randomUUID();
  await dataSource.getRepository(Booking).save({
    id: oldBookingId,
    slotId: pastSlotIdForCancel,
    userId: clientAId,
    status: BookingStatus.ACTIVE,
  });
  const lateCancellation = await fetch(ownBookingsUrl(oldBookingId), {
    method: 'DELETE',
    headers: authHeaders(clientAToken),
  });
  assert.equal(lateCancellation.status, 409);

  const createdLocalDateTime = utcToLocalDateTime(
    futureDate(10),
    env.APP_TIMEZONE,
  );
  const adminSlotCreate = await fetch(adminSlotsUrl(publishedServiceId), {
    method: 'POST',
    headers: {
      ...authHeaders(adminToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ startsAt: createdLocalDateTime }),
  });
  assert.equal(adminSlotCreate.status, 201);
  const createdDto = (await adminSlotCreate.json()).data as {
    id: string;
    startsAt: string;
  };
  slotIds.push(createdDto.id);
  const expectedUtc = localDateTimeToUtc(
    createdLocalDateTime,
    env.APP_TIMEZONE,
  );
  assert.ok(expectedUtc);
  assert.equal(
    new Date(createdDto.startsAt).toISOString(),
    expectedUtc.toISOString(),
  );
  const duplicateCreate = await fetch(adminSlotsUrl(publishedServiceId), {
    method: 'POST',
    headers: {
      ...authHeaders(adminToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      startsAt: createdLocalDateTime,
    }),
  });
  assert.equal(duplicateCreate.status, 409);
  const pastCreate = await fetch(adminSlotsUrl(publishedServiceId), {
    method: 'POST',
    headers: {
      ...authHeaders(adminToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      startsAt: utcToLocalDateTime(
        new Date(Date.now() - 24 * 60 * 60 * 1000),
        env.APP_TIMEZONE,
      ),
    }),
  });
  assert.equal(pastCreate.status, 400);
});


