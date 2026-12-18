import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { Technique } from '../../techniques/entity/Technique';
import { User } from '../../auth/entity/User';

export const InquiryVakChannel = {
  VISUAL: 'VISUAL',
  AUDITIVO: 'AUDITIVO',
  KINESTESICO: 'KINESTESICO',
  NO_SE: 'NO_SE',
} as const;
export type InquiryVakChannel =
  (typeof InquiryVakChannel)[keyof typeof InquiryVakChannel];

export const InquiryStatus = {
  OPEN: 'OPEN',
  ANSWERED: 'ANSWERED',
} as const;
export type InquiryStatus = (typeof InquiryStatus)[keyof typeof InquiryStatus];

@Entity({ name: 'inquiries' })
@Index('IDX_inquiries_user_created', ['userId', 'createdAt'])
@Index('IDX_inquiries_status_created', ['status', 'createdAt'])
export class Inquiry {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'text' })
  goal!: string;

  @Column({
    name: 'vak_channel',
    type: 'enum',
    enum: InquiryVakChannel,
    enumName: 'inquiry_vak_channel_enum',
  })
  vakChannel!: InquiryVakChannel;

  @Column({
    type: 'enum',
    enum: InquiryStatus,
    enumName: 'inquiry_status_enum',
    default: InquiryStatus.OPEN,
  })
  status!: InquiryStatus;

  @Column({ type: 'text', nullable: true })
  reply!: string | null;

  @Column({ name: 'recommended_technique_id', type: 'uuid', nullable: true })
  recommendedTechniqueId!: string | null;

  @ManyToOne(() => Technique, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'recommended_technique_id' })
  recommendedTechnique!: Technique | null;

  @Column({ name: 'answered_at', type: 'timestamptz', nullable: true })
  answeredAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
