import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateServices1797772800000 implements MigrationInterface {
  name = 'CreateServices1797772800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "services" (
        "id" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "status" "content_status_enum" NOT NULL DEFAULT 'DRAFT',
        "order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        "title" character varying(180) NOT NULL,
        "summary" text NOT NULL,
        "description" text NOT NULL,
        "duration_minutes" integer NOT NULL,
        CONSTRAINT "PK_services_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_services_slug" UNIQUE ("slug")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_services_status_order"
      ON "services" ("status", "order")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_services_status_order"`);
    await queryRunner.query(`DROP TABLE "services"`);
  }
}
