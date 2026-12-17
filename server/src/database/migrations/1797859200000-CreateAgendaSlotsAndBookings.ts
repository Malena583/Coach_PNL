import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAgendaSlotsAndBookings1797859200000
  implements MigrationInterface
{
  name = 'CreateAgendaSlotsAndBookings1797859200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "slot_status_enum" AS ENUM ('OPEN', 'CANCELLED')
    `);
    await queryRunner.query(`
      CREATE TYPE "booking_status_enum" AS ENUM ('ACTIVE', 'CANCELLED')
    `);
    await queryRunner.query(`
      CREATE TABLE "slots" (
        "id" uuid NOT NULL,
        "service_id" uuid NOT NULL,
        "starts_at" TIMESTAMPTZ NOT NULL,
        "status" "slot_status_enum" NOT NULL DEFAULT 'OPEN',
        CONSTRAINT "PK_slots_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_slots_service_starts_at"
          UNIQUE ("service_id", "starts_at"),
        CONSTRAINT "FK_slots_service"
          FOREIGN KEY ("service_id") REFERENCES "services"("id")
          ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "bookings" (
        "id" uuid NOT NULL,
        "slot_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "status" "booking_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_bookings_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_bookings_slot"
          FOREIGN KEY ("slot_id") REFERENCES "slots"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_bookings_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id")
          ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_bookings_one_active_per_slot"
      ON "bookings" ("slot_id")
      WHERE "status" = 'ACTIVE'
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_bookings_user_status_created_at"
      ON "bookings" ("user_id", "status", "created_at")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_bookings_user_status_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_bookings_one_active_per_slot"`);
    await queryRunner.query(`DROP TABLE "bookings"`);
    await queryRunner.query(`DROP TABLE "slots"`);
    await queryRunner.query(`DROP TYPE "booking_status_enum"`);
    await queryRunner.query(`DROP TYPE "slot_status_enum"`);
  }
}
