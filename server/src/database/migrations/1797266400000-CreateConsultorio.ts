import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateConsultorio1797266400000 implements MigrationInterface {
  name = 'CreateConsultorio1797266400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "consultorio_case_file_status_enum" AS ENUM ('ACTIVE', 'CLOSED')`,
    );
    await queryRunner.query(`
      CREATE TABLE "consultorio_case_files" (
        "id" uuid NOT NULL,
        "user_id" uuid,
        "name" character varying(180) NOT NULL,
        "birth_date" date NOT NULL,
        "contact" text,
        "occupation" text,
        "start_date" date,
        "referred_by" text,
        "consent_accepted_at" TIMESTAMPTZ NOT NULL,
        "guardian_name" character varying(180),
        "guardian_consent" boolean,
        "frequency" character varying(120) NOT NULL,
        "session_duration" integer NOT NULL,
        "fee" numeric(10, 2) NOT NULL,
        "currency" character varying(3) NOT NULL,
        "status" "consultorio_case_file_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "encrypted_sections" text NOT NULL,
        "archived_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_consultorio_case_files" PRIMARY KEY ("id"),
        CONSTRAINT "FK_consultorio_case_files_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_consultorio_case_files_name" ON "consultorio_case_files" ("name")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_consultorio_case_files_user_id" ON "consultorio_case_files" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_consultorio_case_files_status" ON "consultorio_case_files" ("status")`,
    );
    await queryRunner.query(`
      CREATE TABLE "consultorio_sessions" (
        "id" uuid NOT NULL,
        "case_file_id" uuid NOT NULL,
        "number" integer NOT NULL,
        "date" date NOT NULL,
        "encrypted_content" text NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_consultorio_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_consultorio_session_number" UNIQUE ("case_file_id", "number"),
        CONSTRAINT "FK_consultorio_sessions_case_file" FOREIGN KEY ("case_file_id")
          REFERENCES "consultorio_case_files"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_consultorio_sessions_case_file_id" ON "consultorio_sessions" ("case_file_id")`,
    );
    await queryRunner.query(`
      CREATE TABLE "consultorio_session_techniques" (
        "session_id" uuid NOT NULL,
        "technique_id" uuid NOT NULL,
        CONSTRAINT "PK_consultorio_session_techniques" PRIMARY KEY ("session_id", "technique_id"),
        CONSTRAINT "FK_consultorio_session_techniques_session" FOREIGN KEY ("session_id")
          REFERENCES "consultorio_sessions"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_consultorio_session_techniques_technique" FOREIGN KEY ("technique_id")
          REFERENCES "techniques"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_consultorio_session_techniques_technique_id" ON "consultorio_session_techniques" ("technique_id")`,
    );
    await queryRunner.query(`
      CREATE TABLE "consultorio_case_file_audit" (
        "id" uuid NOT NULL,
        "case_file_id" uuid NOT NULL,
        "actor_user_id" uuid NOT NULL,
        "action" character varying(16) NOT NULL,
        "section" character varying(32),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_consultorio_case_file_audit" PRIMARY KEY ("id"),
        CONSTRAINT "FK_consultorio_case_file_audit_case_file" FOREIGN KEY ("case_file_id")
          REFERENCES "consultorio_case_files"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_consultorio_case_file_audit_actor" FOREIGN KEY ("actor_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_consultorio_case_file_audit_action" CHECK ("action" IN ('READ', 'CREATE', 'UPDATE', 'ARCHIVE'))
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_consultorio_case_file_audit_case_file" ON "consultorio_case_file_audit" ("case_file_id", "created_at")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "consultorio_case_file_audit"`);
    await queryRunner.query(`DROP TABLE "consultorio_session_techniques"`);
    await queryRunner.query(`DROP TABLE "consultorio_sessions"`);
    await queryRunner.query(`DROP TABLE "consultorio_case_files"`);
    await queryRunner.query(`DROP TYPE "consultorio_case_file_status_enum"`);
  }
}
