import { Column, Entity, Index, ManyToMany, Unique } from 'typeorm';
import { ContentBase } from '../../../common/crud/ContentBase';
import { LibraryItem } from '../../library/entity/LibraryItem';
import { Game } from '../../games/entity/Game';
import { Course } from '../../courses/entity/Course';

export const TechniqueVak = {
  VISUAL: 'VISUAL',
  AUDITIVO: 'AUDITIVO',
  KINESTESICO: 'KINESTESICO',
  MIXTO: 'MIXTO',
} as const;

export type TechniqueVak = (typeof TechniqueVak)[keyof typeof TechniqueVak];

export type TechniqueBlock =
  | {
      type: 'TEXT';
      title: string;
      body: string;
      source?: string;
    }
  | {
      type: 'STEPS';
      title: string;
      items: string[];
      source?: string;
    }
  | {
      type: 'COMPARISON';
      title: string;
      poles: Array<{
        name: string;
        description: string;
        keywords: string[];
      }>;
      source?: string;
    }
  | {
      type: 'QUESTIONS';
      title: string;
      items: string[];
      source?: string;
    };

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

  @Column({ type: 'jsonb' })
  blocks!: TechniqueBlock[];

  @ManyToMany(() => LibraryItem, (libraryItem) => libraryItem.techniques)
  libraryItems!: LibraryItem[];

  @ManyToMany(() => Game, (game) => game.techniques)
  games!: Game[];

  @ManyToMany(() => Course, (course) => course.techniques)
  courses!: Course[];
}
