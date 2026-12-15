import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddConsultorioErasureRequests1797420000000
  implements MigrationInterface
{
  name = 'AddConsultorioErasureRequests1797420000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "consultorio_case_file_erasure_requests" (
        "id" uuid PRIMARY KEY,
        "case_file_id" uuid NOT NULL,
        "client_user_id" uuid,
        "status" character varying(8) NOT NULL DEFAULT 'PENDING',
        "requested_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "resolved_at" TIMESTAMPTZ,
        "resolved_by_user_id" uuid,
        CONSTRAINT "FK_consultorio_case_file_erasure_request_client"
          FOREIGN KEY ("client_user_id") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "CHK_consultorio_case_file_erasure_request_status"
          CHECK (
            ("status" = 'PENDING' AND "resolved_at" IS NULL
              AND "resolved_by_user_id" IS NULL)
            OR
            ("status" = 'RESOLVED' AND "resolved_at" IS NOT NULL
              AND "resolved_by_user_id" IS NOT NULL)
          )
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_consultorio_case_file_erasure_request_case_file"
      ON "consultorio_case_file_erasure_requests" ("case_file_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_consultorio_case_file_erasure_request_client"
      ON "consultorio_case_file_erasure_requests" ("client_user_id", "requested_at")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE "consultorio_case_file_erasure_requests"`,
    );
  }
}
