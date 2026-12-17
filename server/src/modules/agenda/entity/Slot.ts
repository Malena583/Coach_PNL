import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  Unique,
} from 'typeorm';
import { Service } from '../../services/entity/Service';
import { Booking } from './Booking';

export const SlotStatus = {
  OPEN: 'OPEN',
  CANCELLED: 'CANCELLED',
} as const;

export type SlotStatus = (typeof SlotStatus)[keyof typeof SlotStatus];

@Entity({ name: 'slots' })
@Unique('UQ_slots_service_starts_at', ['serviceId', 'startsAt'])
export class Slot {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'service_id', type: 'uuid' })
  serviceId!: string;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({
    type: 'enum',
    enum: SlotStatus,
    enumName: 'slot_status_enum',
    default: SlotStatus.OPEN,
  })
  status!: SlotStatus;

  @ManyToOne(() => Service, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'service_id' })
  service!: Service;

  @OneToMany(() => Booking, (booking) => booking.slot)
  bookings!: Booking[];
}
