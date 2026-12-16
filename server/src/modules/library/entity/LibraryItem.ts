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

export const LibraryItemType = {
  BOOK: 'BOOK',
  ARTICLE: 'ARTICLE',
  MAGAZINE: 'MAGAZINE',
} as const;

export type LibraryItemType =
  (typeof LibraryItemType)[keyof typeof LibraryItemType];

export const LibraryRightsStatus = {
  RESERVED: 'RESERVED',
  FREE_DISTRIBUTION: 'FREE_DISTRIBUTION',
  UNKNOWN: 'UNKNOWN',
} as const;

export type LibraryRightsStatus =
  (typeof LibraryRightsStatus)[keyof typeof LibraryRightsStatus];

@Entity({ name: 'library_items' })
@Unique('UQ_library_items_slug', ['slug'])
@Index('IDX_library_items_status_order', ['status', 'order'])
@Index('IDX_library_items_type', ['type'])
export class LibraryItem extends ContentBase {
  @Column({ type: 'varchar', length: 240 })
  title!: string;

  @Column({
    type: 'enum',
    enum: LibraryItemType,
    enumName: 'library_item_type_enum',
  })
  type!: LibraryItemType;

  @Column({ type: 'text' })
  authors!: string;

  @Column({ type: 'smallint', nullable: true })
  year!: number | null;

  @Column({ type: 'text', nullable: true })
  publisher!: string | null;

  @Column({ type: 'text', nullable: true })
  edition!: string | null;

  @Column({ type: 'text' })
  summary!: string;

  @Column({ name: 'cover_url', type: 'text', nullable: true })
  coverUrl!: string | null;

  @Column({
    name: 'cover_public_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  coverPublicId!: string | null;

  @Column({ name: 'external_url', type: 'text', nullable: true })
  externalUrl!: string | null;

  @Column({
    name: 'rights_status',
    type: 'enum',
    enum: LibraryRightsStatus,
    enumName: 'library_rights_status_enum',
    default: LibraryRightsStatus.UNKNOWN,
  })
  rightsStatus!: LibraryRightsStatus;

  @ManyToMany(() => Technique, (technique) => technique.libraryItems)
  @JoinTable({
    name: 'library_item_techniques',
    joinColumn: { name: 'library_item_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'technique_id', referencedColumnName: 'id' },
  })
  techniques!: Technique[];

  @RelationId((item: LibraryItem) => item.techniques)
  techniqueIds!: string[];
}
