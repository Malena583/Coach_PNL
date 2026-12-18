import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'user_audit' })
@Index('IDX_user_audit_target_created', ['targetUserId', 'createdAt'])
export class UserAudit {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'target_user_id', type: 'uuid' })
  targetUserId!: string;

  @Column({ name: 'actor_user_id', type: 'uuid' })
  actorUserId!: string;

  @Column({ type: 'varchar', length: 20 })
  action!: 'ROLE_CHANGED' | 'STATUS_CHANGED';

  @Column({ name: 'previous_value', type: 'varchar', length: 20 })
  previousValue!: string;

  @Column({ name: 'new_value', type: 'varchar', length: 20 })
  newValue!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
