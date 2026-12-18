import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserAuditAndInquiries1797945600000 implements MigrationInterface {
  name = 'CreateUserAuditAndInquiries1797945600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "user_audit" (
        "id" uuid NOT NULL,
        "target_user_id" uuid NOT NULL,
        "actor_user_id" uuid NOT NULL,
        "action" character varying(20) NOT NULL,
        "previous_value" character varying(20) NOT NULL,
        "new_value" character varying(20) NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_audit_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_user_audit_target" FOREIGN KEY ("target_user_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_user_audit_actor" FOREIGN KEY ("actor_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_user_audit_action"
          CHECK ("action" IN ('ROLE_CHANGED', 'STATUS_CHANGED'))
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_user_audit_target_created" ON "user_audit" ("target_user_id", "created_at")`,
    );
    await queryRunner.query(`CREATE TYPE "inquiry_vak_channel_enum" AS ENUM ('VISUAL', 'AUDITIVO', 'KINESTESICO', 'NO_SE')`);
    await queryRunner.query(`CREATE TYPE "inquiry_status_enum" AS ENUM ('OPEN', 'ANSWERED')`);
    await queryRunner.query(`
      CREATE TABLE "inquiries" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "goal" text NOT NULL,
        "vak_channel" "inquiry_vak_channel_enum" NOT NULL,
        "status" "inquiry_status_enum" NOT NULL DEFAULT 'OPEN',
        "reply" text,
        "recommended_technique_id" uuid,
        "answered_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inquiries_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inquiries_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inquiries_recommended_technique" FOREIGN KEY ("recommended_technique_id")
          REFERENCES "techniques"("id") ON DELETE SET NULL,
        CONSTRAINT "CHK_inquiries_answer_state"
          CHECK (
            ("status" = 'OPEN' AND "reply" IS NULL AND "answered_at" IS NULL)
            OR ("status" = 'ANSWERED' AND "reply" IS NOT NULL AND "answered_at" IS NOT NULL)
          )
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_inquiries_user_created" ON "inquiries" ("user_id", "created_at" DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_inquiries_status_created" ON "inquiries" ("status", "created_at")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_inquiries_status_created"`);
    await queryRunner.query(`DROP INDEX "IDX_inquiries_user_created"`);
    await queryRunner.query(`DROP TABLE "inquiries"`);
    await queryRunner.query(`DROP TYPE "inquiry_status_enum"`);
    await queryRunner.query(`DROP TYPE "inquiry_vak_channel_enum"`);
    await queryRunner.query(`DROP INDEX "IDX_user_audit_target_created"`);
    await queryRunner.query(`DROP TABLE "user_audit"`);
  }
}
