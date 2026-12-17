import { Column, Entity, Index, JoinTable, ManyToMany, OneToMany, Unique } from 'typeorm';
import { ContentBase } from '../../../common/crud/ContentBase';
import { Technique } from '../../techniques/entity/Technique';
import { Enrollment } from './Enrollment';

@Entity({ name: 'courses' })
@Unique('UQ_courses_slug', ['slug'])
@Index('IDX_courses_status_order', ['status', 'order'])
export class Course extends ContentBase {
  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'text' })
  summary!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text' })
  schedule!: string;

  @ManyToMany(() => Technique, (technique) => technique.courses)
  @JoinTable({
    name: 'course_techniques',
    joinColumn: { name: 'course_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'technique_id', referencedColumnName: 'id' },
  })
  techniques!: Technique[];

  @OneToMany(() => Enrollment, (enrollment) => enrollment.course)
  enrollments!: Enrollment[];
}
