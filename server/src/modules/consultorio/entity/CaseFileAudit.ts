import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'consultorio_case_file_audit' })
@Index('IDX_consultorio_case_file_audit_case_file', ['caseFileId', 'createdAt'])
export class CaseFileAudit {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId!: string;

  @Column({ name: 'actor_user_id', type: 'uuid' })
  actorUserId!: string;

  @Column({ type: 'varchar', length: 16 })
  action!:
    | 'READ'
    | 'CREATE'
    | 'UPDATE'
    | 'ARCHIVE'
    | 'CONSENT'
    | 'SUBMIT'
    | 'REVOKE';

  @Column({ type: 'varchar', length: 32, nullable: true })
  section!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
