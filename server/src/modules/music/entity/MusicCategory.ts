import { Column, Entity, Index, Unique } from 'typeorm';
import { ContentBase } from '../../../common/crud/ContentBase';

@Entity({ name: 'music_categories' })
@Unique('UQ_music_categories_slug', ['slug'])
@Index('IDX_music_categories_status_order', ['status', 'order'])
export class MusicCategory extends ContentBase {
  @Column({ type: 'varchar', length: 100 })
  title!: string;
}
