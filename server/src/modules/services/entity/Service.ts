import { Column, Entity, Index, Unique } from 'typeorm';
import { ContentBase } from '../../../common/crud/ContentBase';

@Entity({ name: 'services' })
@Unique('UQ_services_slug', ['slug'])
@Index('IDX_services_status_order', ['status', 'order'])
export class Service extends ContentBase {
  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'text' })
  summary!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'duration_minutes', type: 'integer' })
  durationMinutes!: number;
}
