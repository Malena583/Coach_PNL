import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

export const CaseFileStatus = {
  ACTIVE: 'ACTIVE',
  CLOSED: 'CLOSED',
} as const;

export type CaseFileStatus =
  (typeof CaseFileStatus)[keyof typeof CaseFileStatus];

@Entity({ name: 'consultorio_case_files' })
@Index('IDX_consultorio_case_files_name', ['name'])
@Index('IDX_consultorio_case_files_user_id', ['userId'])
@Index('IDX_consultorio_case_files_status', ['status'])
export class CaseFile {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId!: string | null;

  @Column({ type: 'varchar', length: 180 })
  name!: string;

  @Column({ name: 'birth_date', type: 'date' })
  birthDate!: string;

  @Column({ type: 'text', nullable: true })
  contact!: string | null;

  @Column({ type: 'text', nullable: true })
  occupation!: string | null;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate!: string | null;

  @Column({ name: 'referred_by', type: 'text', nullable: true })
  referredBy!: string | null;

  @Column({ name: 'consent_accepted_at', type: 'timestamptz' })
  consentAcceptedAt!: Date;

  @Column({ name: 'guardian_name', type: 'varchar', length: 180, nullable: true })
  guardianName!: string | null;

  @Column({ name: 'guardian_consent', type: 'boolean', nullable: true })
  guardianConsent!: boolean | null;

  @Column({ type: 'varchar', length: 120 })
  frequency!: string;

  @Column({ name: 'session_duration', type: 'integer' })
  sessionDuration!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  fee!: string;

  @Column({ type: 'varchar', length: 3 })
  currency!: string;

  @Column({
    type: 'enum',
    enum: CaseFileStatus,
    enumName: 'consultorio_case_file_status_enum',
    default: CaseFileStatus.ACTIVE,
  })
  status!: CaseFileStatus;

  @Column({ name: 'encrypted_sections', type: 'text' })
  encryptedSections!: string;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
