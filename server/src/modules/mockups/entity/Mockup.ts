import {
  Column,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  RelationId,
  Unique,
} from 'typeorm';
import { ContentBase } from '../../../common/crud/ContentBase';
import { Technique } from '../../techniques/entity/Technique';

export const MockupType = {
  SVG: 'SVG',
  IMAGE: 'IMAGE',
} as const;

export type MockupType = (typeof MockupType)[keyof typeof MockupType];

@Entity({ name: 'mockups' })
@Unique('UQ_mockups_slug', ['slug'])
@Index('IDX_mockups_status_order', ['status', 'order'])
export class Mockup extends ContentBase {
  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'image_url', type: 'text' })
  imageUrl!: string;

  @Column({ name: 'image_public_id', type: 'varchar', length: 255 })
  imagePublicId!: string;

  @Column({
    type: 'enum',
    enum: MockupType,
    enumName: 'mockup_type_enum',
  })
  type!: MockupType;

  @ManyToMany(() => Technique)
  @JoinTable({
    name: 'mockup_techniques',
    joinColumn: { name: 'mockup_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'technique_id', referencedColumnName: 'id' },
  })
  techniques!: Technique[];

  @RelationId((mockup: Mockup) => mockup.techniques)
  techniqueIds!: string[];
}
