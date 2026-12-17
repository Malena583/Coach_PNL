import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCoursesAndEnrollments1797686400000
  implements MigrationInterface
{
  name = 'CreateCoursesAndEnrollments1797686400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "courses" (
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
        "schedule" text NOT NULL,
        CONSTRAINT "PK_courses_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_courses_slug" UNIQUE ("slug")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_courses_status_order"
      ON "courses" ("status", "order")
    `);
    await queryRunner.query(`
      CREATE TABLE "course_techniques" (
        "course_id" uuid NOT NULL,
        "technique_id" uuid NOT NULL,
        CONSTRAINT "PK_course_techniques"
          PRIMARY KEY ("course_id", "technique_id"),
        CONSTRAINT "FK_course_techniques_course"
          FOREIGN KEY ("course_id") REFERENCES "courses"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_course_techniques_technique"
          FOREIGN KEY ("technique_id") REFERENCES "techniques"("id")
          ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_course_techniques_technique"
      ON "course_techniques" ("technique_id")
    `);
    await queryRunner.query(`
      CREATE TYPE "enrollment_status_enum"
      AS ENUM ('ACTIVE', 'CANCELLED')
    `);
    await queryRunner.query(`
      CREATE TABLE "enrollments" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "course_id" uuid NOT NULL,
        "status" "enrollment_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_enrollments_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_enrollments_user_course" UNIQUE ("user_id", "course_id"),
        CONSTRAINT "FK_enrollments_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_enrollments_course"
          FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_enrollments_course_created_at"
      ON "enrollments" ("course_id", "created_at")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_enrollments_course_created_at"`);
    await queryRunner.query(`DROP TABLE "enrollments"`);
    await queryRunner.query(`DROP TYPE "enrollment_status_enum"`);
    await queryRunner.query(`DROP INDEX "IDX_course_techniques_technique"`);
    await queryRunner.query(`DROP TABLE "course_techniques"`);
    await queryRunner.query(`DROP INDEX "IDX_courses_status_order"`);
    await queryRunner.query(`DROP TABLE "courses"`);
  }
}
