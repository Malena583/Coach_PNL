import { randomUUID } from 'node:crypto';
import { HttpError } from '../../../common/HttpError';
import { ContentStatus } from '../../../common/crud/ContentStatus';
import { dataSource } from '../../../database/dataSource';
import { env } from '../../../config/env';
import { Service } from '../../services/entity/Service';
import { Booking, BookingStatus } from '../entity/Booking';
import { Slot, SlotStatus } from '../entity/Slot';
import { localDateTimeToUtc } from '../timezone';

type PublicSlotDto = {
  id: string;
  startsAt: Date;
};

type OwnBookingDto = {
  bookingId: string;
  slotId: string;
  serviceId: string;
  serviceTitle: string;
  durationMinutes: number;
  startsAt: Date;
  createdAt: Date;
};

type AdminSlotDto = {
  id: string;
  startsAt: Date;
  status: SlotStatus;
  booking: { name: string; email: string } | null;
};

const serviceRepository = dataSource.getRepository(Service);
const slotRepository = dataSource.getRepository(Slot);
const bookingRepository = dataSource.getRepository(Booking);

export const agendaService = {
  async listPublicSlots(serviceId: string): Promise<{
    timeZone: string;
    slots: PublicSlotDto[];
  }> {
    const service = await serviceRepository.findOneBy({
      id: serviceId,
      status: ContentStatus.PUBLISHED,
    });
    if (!service) {
      throw new HttpError(404, 'SERVICE_NOT_FOUND', 'Servicio no encontrado');
    }

    const slots = await slotRepository
      .createQueryBuilder('slot')
      .leftJoin(
        'slot.bookings',
        'booking',
        'booking.status = :bookingStatus',
        { bookingStatus: BookingStatus.ACTIVE },
      )
      .where('slot.serviceId = :serviceId', { serviceId })
      .andWhere('slot.status = :slotStatus', {
        slotStatus: SlotStatus.OPEN,
      })
      .andWhere('slot.startsAt > :now', { now: new Date() })
      .andWhere('booking.id IS NULL')
      .select(['slot.id', 'slot.startsAt'])
      .orderBy('slot.startsAt', 'ASC')
      .getMany();

    return {
      timeZone: env.APP_TIMEZONE,
      slots: slots.map(({ id, startsAt }) => ({ id, startsAt })),
    };
  },

  async listAdminSlots(serviceId: string): Promise<{
    timeZone: string;
    slots: AdminSlotDto[];
  }> {
    await requireService(serviceId, true);
    const slots = await slotRepository
      .createQueryBuilder('slot')
      .leftJoinAndSelect('slot.bookings', 'booking', 'booking.status = :active', {
        active: BookingStatus.ACTIVE,
      })
      .leftJoinAndSelect('booking.user', 'user')
      .where('slot.serviceId = :serviceId', { serviceId })
      .select([
        'slot.id',
        'slot.startsAt',
        'slot.status',
        'booking.id',
        'user.id',
        'user.name',
        'user.email',
      ])
      .orderBy('slot.startsAt', 'ASC')
      .getMany();

    return {
      timeZone: env.APP_TIMEZONE,
      slots: slots.map((slot) => {
        const activeBooking = slot.bookings?.[0];
        return {
          id: slot.id,
          startsAt: slot.startsAt,
          status: slot.status,
          booking:
            activeBooking?.user
              ? {
                  name: activeBooking.user.name,
                  email: activeBooking.user.email,
                }
              : null,
        };
      }),
    };
  },

  async createSlot(
    serviceId: string,
    localStartsAt: string,
  ): Promise<{ id: string; startsAt: Date; status: SlotStatus }> {
    await requireService(serviceId, true);
    const startsAt = localDateTimeToUtc(localStartsAt, env.APP_TIMEZONE);
    if (!startsAt) {
      throw new HttpError(
        400,
        'INVALID_SLOT_DATETIME',
        `La fecha y hora no existen en ${env.APP_TIMEZONE}`,
      );
    }
    if (startsAt.getTime() <= Date.now()) {
      throw new HttpError(
        400,
        'SLOT_IN_PAST',
        'No se pueden crear turnos en el pasado',
      );
    }

    try {
      const slot = slotRepository.create({
        id: randomUUID(),
        serviceId,
        startsAt,
        status: SlotStatus.OPEN,
      });
      await slotRepository.insert(slot);
      return { id: slot.id, startsAt, status: SlotStatus.OPEN };
    } catch (error: unknown) {
      if (isUniqueViolation(error, 'UQ_slots_service_starts_at')) {
        throw new HttpError(
          409,
          'SLOT_ALREADY_EXISTS',
          'Ya existe un turno para ese servicio y horario',
        );
      }
      throw error;
    }
  },

  async cancelSlot(
    slotId: string,
  ): Promise<{ id: string; status: SlotStatus }> {
    return dataSource.transaction(async (manager) => {
      const slots = manager.getRepository(Slot);
      const slot = await slots.findOne({
        where: { id: slotId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!slot) {
        throw new HttpError(404, 'SLOT_NOT_FOUND', 'Turno no encontrado');
      }
      slot.status = SlotStatus.CANCELLED;
      await manager.getRepository(Booking).update(
        { slotId, status: BookingStatus.ACTIVE },
        { status: BookingStatus.CANCELLED },
      );
      await slots.save(slot);
      return { id: slot.id, status: slot.status };
    });
  },

  async book(userId: string, slotId: string): Promise<OwnBookingDto> {
    try {
      return await dataSource.transaction(async (manager) => {
        const slots = manager.getRepository(Slot);
        const slot = await slots
          .createQueryBuilder('slot')
          .innerJoinAndSelect('slot.service', 'service')
          .where('slot.id = :slotId', { slotId })
          .setLock('pessimistic_write')
          .getOne();
        if (
          !slot ||
          slot.status !== SlotStatus.OPEN ||
          slot.service.status !== ContentStatus.PUBLISHED ||
          slot.service.deletedAt ||
          slot.startsAt.getTime() <= Date.now()
        ) {
          throw new HttpError(
            409,
            'SLOT_UNAVAILABLE',
            'Ese turno ya no está disponible',
          );
        }

        const bookingId = randomUUID();
        await manager.getRepository(Booking).insert({
          id: bookingId,
          slotId,
          userId,
          status: BookingStatus.ACTIVE,
        });
        const booking = await manager.getRepository(Booking).findOne({
          where: { id: bookingId, userId },
          relations: { slot: { service: true } },
        });
        if (!booking) {
          throw new Error('Booking insert did not return the saved record');
        }
        return toOwnBookingDto(booking);
      });
    } catch (error: unknown) {
      if (isUniqueViolation(error, 'IDX_bookings_one_active_per_slot')) {
        throw new HttpError(
          409,
          'SLOT_ALREADY_BOOKED',
          'Ese turno ya fue reservado',
        );
      }
      throw error;
    }
  },

  async listOwnBookings(userId: string): Promise<{
    timeZone: string;
    bookings: OwnBookingDto[];
  }> {
    const bookings = await bookingRepository
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.slot', 'slot')
      .innerJoinAndSelect('slot.service', 'service')
      .where('booking.userId = :userId', { userId })
      .andWhere('booking.status = :status', {
        status: BookingStatus.ACTIVE,
      })
      .andWhere('slot.startsAt > :now', { now: new Date() })
      .select([
        'booking.id',
        'booking.createdAt',
        'slot.id',
        'slot.startsAt',
        'service.id',
        'service.title',
        'service.durationMinutes',
      ])
      .orderBy('slot.startsAt', 'ASC')
      .getMany();
    return {
      timeZone: env.APP_TIMEZONE,
      bookings: bookings.map(toOwnBookingDto),
    };
  },

  async cancelOwnBooking(
    userId: string,
    bookingId: string,
  ): Promise<{ status: BookingStatus }> {
    return dataSource.transaction(async (manager) => {
      const booking = await manager
        .getRepository(Booking)
        .createQueryBuilder('booking')
        .innerJoinAndSelect('booking.slot', 'slot')
        .where('booking.id = :bookingId', { bookingId })
        .andWhere('booking.userId = :userId', { userId })
        .andWhere('booking.status = :status', {
          status: BookingStatus.ACTIVE,
        })
        .setLock('pessimistic_write')
        .getOne();
      if (!booking) {
        throw new HttpError(
          404,
          'BOOKING_NOT_FOUND',
          'No encontramos una reserva activa',
        );
      }
      if (booking.slot.startsAt.getTime() <= Date.now()) {
        throw new HttpError(
          409,
          'BOOKING_CANCELLATION_CLOSED',
          'No se puede cancelar una reserva después del inicio del turno',
        );
      }
      booking.status = BookingStatus.CANCELLED;
      await manager.getRepository(Booking).save(booking);
      return { status: booking.status };
    });
  },
};

async function requireService(
  serviceId: string,
  withDeleted = false,
): Promise<Service> {
  const service = await serviceRepository.findOne({
    where: { id: serviceId },
    withDeleted,
  });
  if (!service) {
    throw new HttpError(404, 'SERVICE_NOT_FOUND', 'Servicio no encontrado');
  }
  return service;
}

function toOwnBookingDto(booking: Booking): OwnBookingDto {
  return {
    bookingId: booking.id,
    slotId: booking.slotId,
    serviceId: booking.slot.service.id,
    serviceTitle: booking.slot.service.title,
    durationMinutes: booking.slot.service.durationMinutes,
    startsAt: booking.slot.startsAt,
    createdAt: booking.createdAt,
  };
}

function isUniqueViolation(
  error: unknown,
  constraint: string,
): boolean {
  if (!error || typeof error !== 'object' || !('driverError' in error)) {
    return false;
  }
  const driverError = error.driverError;
  return (
    typeof driverError === 'object' &&
    driverError !== null &&
    'code' in driverError &&
    driverError.code === '23505' &&
    'constraint' in driverError &&
    driverError.constraint === constraint
  );
}
