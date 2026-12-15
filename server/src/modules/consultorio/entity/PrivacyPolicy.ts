import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'consultorio_privacy_policies' })
@Index('UQ_consultorio_privacy_policies_active', ['isActive'], {
  unique: true,
  where: '"is_active" = true',
})
export class PrivacyPolicy {
  @PrimaryGeneratedColumn('increment')
  version!: number;

  @Column({ type: 'text' })
  text!: string;

  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive!: boolean;

  @Column({ name: 'requires_reconsent', type: 'boolean', default: true })
  requiresReconsent!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
