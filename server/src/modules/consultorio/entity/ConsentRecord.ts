import {
  Column,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export const ConsentEventType = {
  ACCEPTED: 'ACCEPTED',
  REVOKED: 'REVOKED',
} as const;

export type ConsentEventType =
  (typeof ConsentEventType)[keyof typeof ConsentEventType];

export const ConsentMedium = {
  DIGITAL: 'DIGITAL',
  PAPER: 'PAPER',
  VERBAL: 'VERBAL',
} as const;

export type ConsentMedium =
  (typeof ConsentMedium)[keyof typeof ConsentMedium];

@Entity({ name: 'consultorio_consent_records' })
@Index('IDX_consultorio_consent_records_case_event', ['caseFileId', 'id'])
export class ConsentRecord {
  @PrimaryGeneratedColumn('increment')
  id!: number;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId!: string;

  @Column({ name: 'policy_version', type: 'integer' })
  policyVersion!: number;

  @Column({
    name: 'event_type',
    type: 'varchar',
    length: 8,
  })
  eventType!: ConsentEventType;

  @Column({ name: 'accepted_at', type: 'timestamptz', nullable: true })
  acceptedAt!: Date | null;

  @Column({ type: 'varchar', length: 8, nullable: true })
  medium!: ConsentMedium | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt!: Date | null;

  @Column({
    name: 'revokes_consent_record_id',
    type: 'integer',
    nullable: true,
  })
  revokesConsentRecordId!: number | null;
}
