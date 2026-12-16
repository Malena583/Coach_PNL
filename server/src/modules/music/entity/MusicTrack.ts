import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  RelationId,
  Unique,
} from 'typeorm';
import { ContentBase } from '../../../common/crud/ContentBase';
import { Technique } from '../../techniques/entity/Technique';
import { MusicCategory } from './MusicCategory';

export const MusicProvider = {
  SPOTIFY: 'SPOTIFY',
  YOUTUBE: 'YOUTUBE',
  SOUNDCLOUD: 'SOUNDCLOUD',
  UPLOAD: 'UPLOAD',
} as const;

export type MusicProvider =
  (typeof MusicProvider)[keyof typeof MusicProvider];

@Entity({ name: 'music_tracks' })
@Unique('UQ_music_tracks_slug', ['slug'])
@Index('IDX_music_tracks_status_order', ['status', 'order'])
@Index('IDX_music_tracks_category', ['categoryId'])
export class MusicTrack extends ContentBase {
  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'varchar', length: 180 })
  author!: string;

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId!: string;

  @ManyToOne(() => MusicCategory, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category!: MusicCategory;

  @Column({ type: 'text' })
  url!: string;

  @Column({ name: 'embed_url', type: 'text' })
  embedUrl!: string;

  @Column({ name: 'audio_public_id', type: 'varchar', length: 255, nullable: true })
  audioPublicId!: string | null;

  @Column({ type: 'varchar', length: 16 })
  provider!: MusicProvider;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @ManyToMany(() => Technique)
  @JoinTable({
    name: 'music_track_techniques',
    joinColumn: { name: 'music_track_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'technique_id', referencedColumnName: 'id' },
  })
  techniques!: Technique[];

  @RelationId((track: MusicTrack) => track.techniques)
  techniqueIds!: string[];
}
