import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
} from 'typeorm';

export const ErasureRequestStatus = {
  PENDING: 'PENDING',
  RESOLVED: 'RESOLVED',
} as const;

export type ErasureRequestStatus =
  (typeof ErasureRequestStatus)[keyof typeof ErasureRequestStatus];

@Entity({ name: 'consultorio_case_file_erasure_requests' })
@Index('UQ_consultorio_case_file_erasure_request_case_file', ['caseFileId'], {
  unique: true,
})
@Index('IDX_consultorio_case_file_erasure_request_client', [
  'clientUserId',
  'requestedAt',
])
export class CaseFileErasureRequest {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId!: string;

  @Column({ name: 'client_user_id', type: 'uuid', nullable: true })
  clientUserId!: string | null;

  @Column({
    type: 'varchar',
    length: 8,
    default: ErasureRequestStatus.PENDING,
  })
  status!: ErasureRequestStatus;

  @CreateDateColumn({ name: 'requested_at', type: 'timestamptz' })
  requestedAt!: Date;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;

  @Column({ name: 'resolved_by_user_id', type: 'uuid', nullable: true })
  resolvedByUserId!: string | null;
}
