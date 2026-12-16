import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMockupsAndCloudinaryMetadata1797430800000
  implements MigrationInterface
{
  name = 'CreateMockupsAndCloudinaryMetadata1797430800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "music_tracks"
      ADD COLUMN "audio_public_id" character varying(255)
    `);
    await queryRunner.query(
      `CREATE TYPE "mockup_type_enum" AS ENUM ('SVG', 'IMAGE')`,
    );
    await queryRunner.query(`
      CREATE TABLE "mockups" (
        "id" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "status" "content_status_enum" NOT NULL DEFAULT 'DRAFT',
        "order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        "title" character varying(180) NOT NULL,
        "description" text NOT NULL,
        "image_url" text NOT NULL,
        "image_public_id" character varying(255) NOT NULL,
        "type" "mockup_type_enum" NOT NULL,
        CONSTRAINT "PK_mockups_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_mockups_slug" UNIQUE ("slug")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_mockups_status_order"
      ON "mockups" ("status", "order")
    `);
    await queryRunner.query(`
      CREATE TABLE "mockup_techniques" (
        "mockup_id" uuid NOT NULL,
        "technique_id" uuid NOT NULL,
        CONSTRAINT "PK_mockup_techniques"
          PRIMARY KEY ("mockup_id", "technique_id"),
        CONSTRAINT "FK_mockup_techniques_mockup"
          FOREIGN KEY ("mockup_id") REFERENCES "mockups"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_mockup_techniques_technique"
          FOREIGN KEY ("technique_id") REFERENCES "techniques"("id")
          ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_mockup_techniques_technique"
      ON "mockup_techniques" ("technique_id")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_mockup_techniques_technique"`);
    await queryRunner.query(`DROP TABLE "mockup_techniques"`);
    await queryRunner.query(`DROP INDEX "IDX_mockups_status_order"`);
    await queryRunner.query(`DROP TABLE "mockups"`);
    await queryRunner.query(`DROP TYPE "mockup_type_enum"`);
    await queryRunner.query(
      `ALTER TABLE "music_tracks" DROP COLUMN "audio_public_id"`,
    );
  }
}
