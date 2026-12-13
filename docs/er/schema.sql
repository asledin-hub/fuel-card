-- FuelCard — PostgreSQL DDL
-- GENERATED from drizzle/migrations/0001_giant_doomsday.sql by `pnpm er:build`. Do not edit by hand.
-- Apply with: pnpm db:migrate

ALTER TABLE "FuelPrice" ADD COLUMN "fuelType" varchar(64) DEFAULT 'Diesel' NOT NULL;
