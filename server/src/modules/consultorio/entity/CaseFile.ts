import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

export const CaseFileStatus = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  ACTIVE: 'ACTIVE',
  ARCHIVED: 'ARCHIVED',
} as const;

export type CaseFileStatus =
  (typeof CaseFileStatus)[keyof typeof CaseFileStatus];

@Entity({ name: 'consultorio_case_files' })
@Index('IDX_consultorio_case_files_name', ['name'])
@Index('UQ_consultorio_case_files_client_user_id', ['clientUserId'], {
  unique: true,
  where: '"client_user_id" IS NOT NULL',
})
@Index('IDX_consultorio_case_files_status', ['status'])
export class CaseFile {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'client_user_id', type: 'uuid', nullable: true })
  clientUserId!: string | null;

  @Column({ type: 'varchar', length: 180, nullable: true })
  name!: string | null;

  @Column({ name: 'birth_date', type: 'date', nullable: true })
  birthDate!: string | null;

  @Column({ type: 'text', nullable: true })
  contact!: string | null;

  @Column({ type: 'text', nullable: true })
  occupation!: string | null;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate!: string | null;

  @Column({ name: 'referred_by', type: 'text', nullable: true })
  referredBy!: string | null;

  @Column({ name: 'guardian_name', type: 'varchar', length: 180, nullable: true })
  guardianName!: string | null;

  @Column({ name: 'guardian_consent', type: 'boolean', nullable: true })
  guardianConsent!: boolean | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  frequency!: string | null;

  @Column({ name: 'session_duration', type: 'integer', nullable: true })
  sessionDuration!: number | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  fee!: string | null;

  @Column({ type: 'varchar', length: 3, nullable: true, default: 'ARS' })
  currency!: string | null;

  @Column({
    type: 'enum',
    enum: CaseFileStatus,
    enumName: 'consultorio_case_file_status_enum',
    default: CaseFileStatus.DRAFT,
  })
  status!: CaseFileStatus;

  @Column({ name: 'encrypted_client_data', type: 'text' })
  encryptedClientData!: string;

  @Column({ name: 'encrypted_coach_data', type: 'text' })
  encryptedCoachData!: string;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
