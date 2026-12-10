-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'ADMIN');

-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'COMEDY', 'OTHER');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'CUSTOMER',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "venue" VARCHAR(150) NOT NULL,
    "category" "EventCategory" NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ticket_price" DECIMAL(10,2) NOT NULL,
    "available_seats" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "tickets" INTEGER NOT NULL,
    "unit_price" DECIMAL(10,2) NOT NULL,
    "total_price" DECIMAL(12,2) NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "booked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelled_at" TIMESTAMPTZ(3),

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "events_code_key" ON "events"("code");

-- CreateIndex
CREATE INDEX "events_starts_at_idx" ON "events"("starts_at");

-- CreateIndex
CREATE INDEX "events_category_starts_at_idx" ON "events"("category", "starts_at");

-- CreateIndex
CREATE INDEX "bookings_user_id_booked_at_idx" ON "bookings"("user_id", "booked_at" DESC);

-- CreateIndex
CREATE INDEX "bookings_event_id_status_idx" ON "bookings"("event_id", "status");

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Integrity rules Prisma cannot express in schema.prisma.
-- These are the last line of defence: the service layer validates first, but
-- the database guarantees the invariants even under concurrency or bugs.
-- ---------------------------------------------------------------------------

-- Inventory can never go negative (overbooking is impossible at the storage level).
ALTER TABLE "events" ADD CONSTRAINT "events_available_seats_non_negative" CHECK ("available_seats" >= 0);
ALTER TABLE "events" ADD CONSTRAINT "events_ticket_price_non_negative" CHECK ("ticket_price" >= 0);

-- A booking always has at least one ticket, and its total is exactly unit price x tickets.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_tickets_positive" CHECK ("tickets" >= 1);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_unit_price_non_negative" CHECK ("unit_price" >= 0);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_total_matches_unit_price" CHECK ("total_price" = "unit_price" * "tickets");

-- cancelled_at is set if and only if the booking is cancelled.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_cancellation_timestamp_consistent"
  CHECK (("status" = 'CANCELLED') = ("cancelled_at" IS NOT NULL));

