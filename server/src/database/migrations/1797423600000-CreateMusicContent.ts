import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMusicContent1797423600000 implements MigrationInterface {
  name = 'CreateMusicContent1797423600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "music_categories" (
        "id" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "status" "content_status_enum" NOT NULL DEFAULT 'DRAFT',
        "order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        "title" character varying(100) NOT NULL,
        CONSTRAINT "PK_music_categories_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_music_categories_slug" UNIQUE ("slug")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_music_categories_status_order"
      ON "music_categories" ("status", "order")
    `);
    await queryRunner.query(`
      INSERT INTO "music_categories" ("id", "slug", "status", "order", "title")
      VALUES
        ('45aa10b8-4633-4f97-bf57-cc9ce8d1a001', 'meditacion', 'PUBLISHED', 0, 'Meditación'),
        ('45aa10b8-4633-4f97-bf57-cc9ce8d1a002', 'relajacion', 'PUBLISHED', 1, 'Relajación'),
        ('45aa10b8-4633-4f97-bf57-cc9ce8d1a003', 'movimiento', 'PUBLISHED', 2, 'Movimiento'),
        ('45aa10b8-4633-4f97-bf57-cc9ce8d1a004', 'trance', 'PUBLISHED', 3, 'Trance')
    `);
    await queryRunner.query(`
      CREATE TABLE "music_tracks" (
        "id" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "status" "content_status_enum" NOT NULL DEFAULT 'DRAFT',
        "order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        "title" character varying(180) NOT NULL,
        "author" character varying(180) NOT NULL,
        "category_id" uuid NOT NULL,
        "url" text NOT NULL,
        "embed_url" text NOT NULL,
        "provider" character varying(16) NOT NULL,
        "notes" text,
        CONSTRAINT "PK_music_tracks_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_music_tracks_slug" UNIQUE ("slug"),
        CONSTRAINT "FK_music_tracks_category"
          FOREIGN KEY ("category_id") REFERENCES "music_categories"("id")
          ON DELETE RESTRICT,
        CONSTRAINT "CHK_music_tracks_provider"
          CHECK ("provider" IN ('SPOTIFY', 'YOUTUBE', 'SOUNDCLOUD', 'UPLOAD'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_music_tracks_status_order"
      ON "music_tracks" ("status", "order")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_music_tracks_category"
      ON "music_tracks" ("category_id")
    `);
    await queryRunner.query(`
      CREATE TABLE "music_track_techniques" (
        "music_track_id" uuid NOT NULL,
        "technique_id" uuid NOT NULL,
        CONSTRAINT "PK_music_track_techniques"
          PRIMARY KEY ("music_track_id", "technique_id"),
        CONSTRAINT "FK_music_track_techniques_track"
          FOREIGN KEY ("music_track_id") REFERENCES "music_tracks"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_music_track_techniques_technique"
          FOREIGN KEY ("technique_id") REFERENCES "techniques"("id")
          ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_music_track_techniques_technique"
      ON "music_track_techniques" ("technique_id")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_music_track_techniques_technique"`);
    await queryRunner.query(`DROP TABLE "music_track_techniques"`);
    await queryRunner.query(`DROP INDEX "IDX_music_tracks_category"`);
    await queryRunner.query(`DROP INDEX "IDX_music_tracks_status_order"`);
    await queryRunner.query(`DROP TABLE "music_tracks"`);
    await queryRunner.query(`DROP INDEX "IDX_music_categories_status_order"`);
    await queryRunner.query(`DROP TABLE "music_categories"`);
  }
}
