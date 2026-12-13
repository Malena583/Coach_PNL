import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Technique } from '../../techniques/entity/Technique';

@Entity({ name: 'consultorio_sessions' })
export class ConsultationSession {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId!: string;

  @Column({ type: 'integer' })
  number!: number;

  @Column({ type: 'date' })
  date!: string;

  @Column({ name: 'encrypted_content', type: 'text' })
  encryptedContent!: string;

  @ManyToMany(() => Technique)
  @JoinTable({
    name: 'consultorio_session_techniques',
    joinColumn: { name: 'session_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'technique_id', referencedColumnName: 'id' },
  })
  techniques!: Technique[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
