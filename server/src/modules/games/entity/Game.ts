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

export const GameKind = {
  INDIVIDUAL: 'INDIVIDUAL',
  PAIR: 'PAIR',
  GROUP: 'GROUP',
} as const;

export type GameKind = (typeof GameKind)[keyof typeof GameKind];

export interface GameStep {
  title?: string;
  instruction: string;
  suggestedMinutes?: number;
}

@Entity({ name: 'games' })
@Unique('UQ_games_slug', ['slug'])
@Index('IDX_games_status_order', ['status', 'order'])
@Index('IDX_games_kind', ['kind'])
export class Game extends ContentBase {
  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'enum', enum: GameKind, enumName: 'game_kind_enum' })
  kind!: GameKind;

  @Column({ type: 'text' })
  objective!: string;

  @Column({ name: 'duration_minutes', type: 'integer', nullable: true })
  durationMinutes!: number | null;

  @Column({ name: 'group_size_min', type: 'integer', nullable: true })
  groupSizeMin!: number | null;

  @Column({ name: 'group_size_max', type: 'integer', nullable: true })
  groupSizeMax!: number | null;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  materials!: string[];

  @Column({ type: 'jsonb' })
  steps!: GameStep[];

  @Column({ name: 'closing_questions', type: 'jsonb', default: () => "'[]'::jsonb" })
  closingQuestions!: string[];

  @ManyToMany(() => Technique, (technique) => technique.games)
  @JoinTable({
    name: 'game_techniques',
    joinColumn: { name: 'game_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'technique_id', referencedColumnName: 'id' },
  })
  techniques!: Technique[];

  @RelationId((game: Game) => game.techniques)
  techniqueIds!: string[];
}
