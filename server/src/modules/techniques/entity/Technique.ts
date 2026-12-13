import { Column, Entity, Index, Unique } from 'typeorm';
import { ContentBase } from '../../../common/crud/ContentBase';

export const TechniqueVak = {
  VISUAL: 'VISUAL',
  AUDITIVO: 'AUDITIVO',
  KINESTESICO: 'KINESTESICO',
  MIXTO: 'MIXTO',
} as const;

export type TechniqueVak = (typeof TechniqueVak)[keyof typeof TechniqueVak];

@Entity({ name: 'techniques' })
@Unique('UQ_techniques_slug', ['slug'])
@Index('IDX_techniques_status_order', ['status', 'order'])
@Index('IDX_techniques_category', ['category'])
@Index('IDX_techniques_vak', ['vak'])
export class Technique extends ContentBase {
  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'varchar', length: 80 })
  category!: string;

  @Column({
    type: 'enum',
    enum: TechniqueVak,
    enumName: 'technique_vak_enum',
  })
  vak!: TechniqueVak;

  @Column({ type: 'text' })
  summary!: string;

  @Column({ type: 'text' })
  foundation!: string;

  @Column({ type: 'jsonb' })
  steps!: string[];

  @Column({ type: 'text' })
  example!: string;
}
