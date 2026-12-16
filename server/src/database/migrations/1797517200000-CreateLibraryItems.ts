import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLibraryItems1797517200000 implements MigrationInterface {
  name = 'CreateLibraryItems1797517200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "library_item_type_enum" AS ENUM ('BOOK', 'ARTICLE', 'MAGAZINE')`,
    );
    await queryRunner.query(`
      CREATE TYPE "library_rights_status_enum"
      AS ENUM ('RESERVED', 'FREE_DISTRIBUTION', 'UNKNOWN')
    `);
    await queryRunner.query(`
      CREATE TABLE "library_items" (
        "id" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "status" "content_status_enum" NOT NULL DEFAULT 'DRAFT',
        "order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        "title" character varying(240) NOT NULL,
        "type" "library_item_type_enum" NOT NULL,
        "authors" text NOT NULL,
        "year" smallint,
        "publisher" text,
        "edition" text,
        "summary" text NOT NULL,
        "cover_url" text,
        "cover_public_id" character varying(255),
        "external_url" text,
        "rights_status" "library_rights_status_enum"
          NOT NULL DEFAULT 'UNKNOWN',
        CONSTRAINT "PK_library_items_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_library_items_slug" UNIQUE ("slug"),
        CONSTRAINT "CHK_library_items_cover_pair"
          CHECK (
            ("cover_url" IS NULL AND "cover_public_id" IS NULL)
            OR ("cover_url" IS NOT NULL AND "cover_public_id" IS NOT NULL)
          )
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_library_items_status_order"
      ON "library_items" ("status", "order")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_library_items_type"
      ON "library_items" ("type")
    `);
    await queryRunner.query(`
      CREATE TABLE "library_item_techniques" (
        "library_item_id" uuid NOT NULL,
        "technique_id" uuid NOT NULL,
        CONSTRAINT "PK_library_item_techniques"
          PRIMARY KEY ("library_item_id", "technique_id"),
        CONSTRAINT "FK_library_item_techniques_library_item"
          FOREIGN KEY ("library_item_id") REFERENCES "library_items"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_library_item_techniques_technique"
          FOREIGN KEY ("technique_id") REFERENCES "techniques"("id")
          ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_library_item_techniques_technique"
      ON "library_item_techniques" ("technique_id")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "IDX_library_item_techniques_technique"`,
    );
    await queryRunner.query(`DROP TABLE "library_item_techniques"`);
    await queryRunner.query(`DROP INDEX "IDX_library_items_type"`);
    await queryRunner.query(`DROP INDEX "IDX_library_items_status_order"`);
    await queryRunner.query(`DROP TABLE "library_items"`);
    await queryRunner.query(`DROP TYPE "library_rights_status_enum"`);
    await queryRunner.query(`DROP TYPE "library_item_type_enum"`);
  }
}
