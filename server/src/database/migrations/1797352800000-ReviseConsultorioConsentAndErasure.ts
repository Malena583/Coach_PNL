import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviseConsultorioConsentAndErasure1797352800000
  implements MigrationInterface
{
  name = 'ReviseConsultorioConsentAndErasure1797352800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "consultorio_consent_text_versions" (
        "id" uuid NOT NULL,
        "version" integer NOT NULL,
        "purpose" text NOT NULL,
        "responsible" text NOT NULL,
        "recipients" text NOT NULL,
        "sensitive_data_optional" text NOT NULL,
        "rights" text NOT NULL,
        "created_by_user_id" uuid,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_consultorio_consent_text_versions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_consultorio_consent_text_versions_version" UNIQUE ("version"),
        CONSTRAINT "FK_consultorio_consent_text_versions_user" FOREIGN KEY ("created_by_user_id")
          REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "consultorio_case_files"
        ADD "consent_method" character varying(12),
        ADD "consent_text_version_id" uuid,
        ADD CONSTRAINT "FK_consultorio_case_files_consent_version"
          FOREIGN KEY ("consent_text_version_id")
          REFERENCES "consultorio_consent_text_versions"("id") ON DELETE RESTRICT
    `);
    await queryRunner.query(
      `ALTER TABLE "consultorio_case_files" ALTER COLUMN "currency" SET DEFAULT 'ARS'`,
    );
    await queryRunner.query(`
      CREATE TABLE "consultorio_case_file_erasure_audit" (
        "id" uuid NOT NULL,
        "actor_user_id" uuid NOT NULL,
        "erased_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_consultorio_case_file_erasure_audit" PRIMARY KEY ("id"),
        CONSTRAINT "FK_consultorio_case_file_erasure_audit_actor" FOREIGN KEY ("actor_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_consultorio_case_file_erasure_audit_actor" ON "consultorio_case_file_erasure_audit" ("actor_user_id", "erased_at")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "IDX_consultorio_case_file_erasure_audit_actor"`,
    );
    await queryRunner.query(`DROP TABLE "consultorio_case_file_erasure_audit"`);
    await queryRunner.query(
      `ALTER TABLE "consultorio_case_files" DROP CONSTRAINT "FK_consultorio_case_files_consent_version", DROP COLUMN "consent_text_version_id", DROP COLUMN "consent_method"`,
    );
    await queryRunner.query(
      `ALTER TABLE "consultorio_case_files" ALTER COLUMN "currency" DROP DEFAULT`,
    );
    await queryRunner.query(
      `DROP TABLE "consultorio_consent_text_versions"`,
    );
  }
}
