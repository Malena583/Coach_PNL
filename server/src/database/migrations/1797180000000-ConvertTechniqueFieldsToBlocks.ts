import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ConvertTechniqueFieldsToBlocks1797180000000
  implements MigrationInterface
{
  name = 'ConvertTechniqueFieldsToBlocks1797180000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "techniques" ADD "blocks" jsonb NOT NULL DEFAULT '[]'::jsonb`,
    );
    await queryRunner.query(`
      UPDATE "techniques"
      SET "blocks" = jsonb_build_array(
        jsonb_build_object('type', 'TEXT', 'title', 'Fundamento', 'body', "foundation"),
        jsonb_build_object('type', 'STEPS', 'title', 'Pasos', 'items', "steps"),
        jsonb_build_object('type', 'TEXT', 'title', 'Ejemplo', 'body', "example")
      )
    `);
    await queryRunner.query(
      `ALTER TABLE "techniques" ALTER COLUMN "blocks" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "techniques" DROP COLUMN "foundation", DROP COLUMN "steps", DROP COLUMN "example"`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "techniques" ADD "foundation" text NOT NULL DEFAULT '', ADD "steps" jsonb NOT NULL DEFAULT '[]'::jsonb, ADD "example" text NOT NULL DEFAULT ''`,
    );
    await queryRunner.query(`
      UPDATE "techniques"
      SET
        "foundation" = COALESCE((
          SELECT block.value->>'body'
          FROM jsonb_array_elements("blocks") AS block(value)
          WHERE block.value->>'type' = 'TEXT'
            AND block.value->>'title' = 'Fundamento'
          LIMIT 1
        ), ''),
        "steps" = COALESCE((
          SELECT block.value->'items'
          FROM jsonb_array_elements("blocks") AS block(value)
          WHERE block.value->>'type' = 'STEPS'
            AND block.value->>'title' = 'Pasos'
          LIMIT 1
        ), '[]'::jsonb),
        "example" = COALESCE((
          SELECT block.value->>'body'
          FROM jsonb_array_elements("blocks") AS block(value)
          WHERE block.value->>'type' = 'TEXT'
            AND block.value->>'title' = 'Ejemplo'
          LIMIT 1
        ), '')
    `);
    await queryRunner.query(`ALTER TABLE "techniques" DROP COLUMN "blocks"`);
  }
}
