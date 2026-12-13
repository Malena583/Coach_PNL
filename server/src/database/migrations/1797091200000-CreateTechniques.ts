import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTechniques1797091200000 implements MigrationInterface {
  name = 'CreateTechniques1797091200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "content_status_enum" AS ENUM ('DRAFT', 'PUBLISHED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "technique_vak_enum" AS ENUM ('VISUAL', 'AUDITIVO', 'KINESTESICO', 'MIXTO')`,
    );
    await queryRunner.query(`
      CREATE TABLE "techniques" (
        "id" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "status" "content_status_enum" NOT NULL DEFAULT 'DRAFT',
        "order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        "title" character varying(180) NOT NULL,
        "category" character varying(80) NOT NULL,
        "vak" "technique_vak_enum" NOT NULL,
        "summary" text NOT NULL,
        "foundation" text NOT NULL,
        "steps" jsonb NOT NULL,
        "example" text NOT NULL,
        CONSTRAINT "PK_techniques_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_techniques_slug" UNIQUE ("slug")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_techniques_status_order" ON "techniques" ("status", "order")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_techniques_category" ON "techniques" ("category")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_techniques_vak" ON "techniques" ("vak")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_techniques_vak"`);
    await queryRunner.query(`DROP INDEX "IDX_techniques_category"`);
    await queryRunner.query(`DROP INDEX "IDX_techniques_status_order"`);
    await queryRunner.query(`DROP TABLE "techniques"`);
    await queryRunner.query(`DROP TYPE "technique_vak_enum"`);
    await queryRunner.query(`DROP TYPE "content_status_enum"`);
  }
}
