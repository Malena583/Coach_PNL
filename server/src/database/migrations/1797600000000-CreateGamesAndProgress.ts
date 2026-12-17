import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateGamesAndProgress1797600000000
  implements MigrationInterface
{
  name = 'CreateGamesAndProgress1797600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "game_kind_enum" AS ENUM ('INDIVIDUAL', 'PAIR', 'GROUP')`,
    );
    await queryRunner.query(`
      CREATE TABLE "games" (
        "id" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "status" "content_status_enum" NOT NULL DEFAULT 'DRAFT',
        "order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        "title" character varying(180) NOT NULL,
        "kind" "game_kind_enum" NOT NULL,
        "objective" text NOT NULL,
        "duration_minutes" integer,
        "group_size_min" integer,
        "group_size_max" integer,
        "materials" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "steps" jsonb NOT NULL,
        "closing_questions" jsonb NOT NULL DEFAULT '[]'::jsonb,
        CONSTRAINT "PK_games" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_games_slug" UNIQUE ("slug"),
        CONSTRAINT "CHK_games_duration" CHECK (
          "duration_minutes" IS NULL OR "duration_minutes" BETWEEN 1 AND 600
        ),
        CONSTRAINT "CHK_games_group_size_min" CHECK (
          "group_size_min" IS NULL OR "group_size_min" BETWEEN 1 AND 100
        ),
        CONSTRAINT "CHK_games_group_size_max" CHECK (
          "group_size_max" IS NULL OR "group_size_max" BETWEEN 1 AND 100
        ),
        CONSTRAINT "CHK_games_group_size_order" CHECK (
          "group_size_min" IS NULL OR "group_size_max" IS NULL OR
          "group_size_min" <= "group_size_max"
        ),
        CONSTRAINT "CHK_games_individual_size" CHECK (
          "kind" <> 'INDIVIDUAL' OR
          (("group_size_min" IS NULL OR "group_size_min" = 1) AND
           ("group_size_max" IS NULL OR "group_size_max" = 1))
        ),
        CONSTRAINT "CHK_games_pair_size" CHECK (
          "kind" <> 'PAIR' OR
          (("group_size_min" IS NULL OR "group_size_min" = 2) AND
           ("group_size_max" IS NULL OR "group_size_max" = 2))
        )
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_games_status_order" ON "games" ("status", "order")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_games_kind" ON "games" ("kind")`,
    );
    await queryRunner.query(`
      CREATE TABLE "game_techniques" (
        "game_id" uuid NOT NULL,
        "technique_id" uuid NOT NULL,
        CONSTRAINT "PK_game_techniques" PRIMARY KEY ("game_id", "technique_id"),
        CONSTRAINT "FK_game_techniques_game" FOREIGN KEY ("game_id")
          REFERENCES "games"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_game_techniques_technique" FOREIGN KEY ("technique_id")
          REFERENCES "techniques"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_game_techniques_technique" ON "game_techniques" ("technique_id")`,
    );
    await queryRunner.query(`
      CREATE TABLE "game_progresses" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "game_id" uuid NOT NULL,
        "times_completed" integer NOT NULL DEFAULT 0,
        "last_completed_at" TIMESTAMPTZ,
        "last_run_id" uuid,
        "notes" text,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_game_progresses" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_game_progresses_user_game" UNIQUE ("user_id", "game_id"),
        CONSTRAINT "FK_game_progresses_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_game_progresses_game" FOREIGN KEY ("game_id")
          REFERENCES "games"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_game_progresses_count" CHECK ("times_completed" >= 0),
        CONSTRAINT "CHK_game_progresses_notes_length" CHECK (
          "notes" IS NULL OR char_length("notes") <= 2000
        )
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_game_progresses_user_updated" ON "game_progresses" ("user_id", "updated_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "game_progresses"`);
    await queryRunner.query(`DROP TABLE "game_techniques"`);
    await queryRunner.query(`DROP TABLE "games"`);
    await queryRunner.query(`DROP TYPE "game_kind_enum"`);
  }
}
