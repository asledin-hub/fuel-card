-- FuelCard — physical PostgreSQL DDL (no secrets, dev/test only)
-- Mirrors drizzle/migrations/0000_greedy_wind_dancer.sql exactly.
-- Requires PostgreSQL 13+ (gen_random_uuid() is built in; on older servers use pgcrypto).

BEGIN;

-- ───────────────────────────── Enums ─────────────────────────────
CREATE TYPE "public"."Role"         AS ENUM ('USER', 'ADMIN');
CREATE TYPE "public"."UserStatus"   AS ENUM ('PENDING', 'ACTIVE', 'DISABLED');
CREATE TYPE "public"."Provider"     AS ENUM ('CREDENTIALS', 'GOOGLE');
CREATE TYPE "public"."CardStatus"   AS ENUM ('ACTIVE', 'INACTIVE');

-- ──────────────────────────── Auth tables ────────────────────────
CREATE TABLE "User" (
    "id"           uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "name"         text NOT NULL,
    "email"        varchar(320) NOT NULL,
    "passwordHash" text,
    "role"         "Role" DEFAULT 'USER' NOT NULL,
    "status"       "UserStatus" DEFAULT 'PENDING' NOT NULL,
    "provider"     "Provider" DEFAULT 'CREDENTIALS' NOT NULL,
    "imageUrl"     text,
    "createdAt"    timestamp(6) with time zone DEFAULT now() NOT NULL,
    "updatedAt"    timestamp(6) with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "User_email_unique" UNIQUE ("email")
);

CREATE TABLE "Account" (
    "id"                     uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "userId"                 uuid NOT NULL,
    "type"                   text NOT NULL,
    "provider"               text NOT NULL,
    "providerAccountId"      text NOT NULL,
    "refresh_token"          text,
    "access_token"           text,
    "expires_at"             integer,
    "token"                  text,
    "refresh_token_expires_at" integer
);

CREATE TABLE "Session" (
    "id"           uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "sessionToken" varchar(256) NOT NULL,
    "userId"       uuid NOT NULL,
    "expires"      timestamp(6) with time zone NOT NULL,
    CONSTRAINT "Session_sessionToken_unique" UNIQUE ("sessionToken")
);

CREATE TABLE "VerificationToken" (
    "identifier" text NOT NULL,
    "token"      text NOT NULL,
    "expires"    timestamp(6) with time zone NOT NULL,
    "type"       text,
    "userId"     uuid,
    CONSTRAINT "VerificationToken_identifier_unique" UNIQUE ("identifier"),
    CONSTRAINT "VerificationToken_token_unique"      UNIQUE ("token")
);

CREATE TABLE "PasswordResetToken" (
    "identifier" text NOT NULL,
    "token"      text NOT NULL,
    "expires"    timestamp(6) with time zone NOT NULL,
    "userId"     uuid NOT NULL,
    CONSTRAINT "PasswordResetToken_identifier_unique" UNIQUE ("identifier"),
    CONSTRAINT "PasswordResetToken_token_unique"      UNIQUE ("token")
);

-- ────────────────────────── Domain tables ────────────────────────
CREATE TABLE "FuelCard" (
    "id"              uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "cardNumber"      varchar(32) NOT NULL,
    "supplierCompany" varchar(160) NOT NULL,
    "balance"         numeric(12, 2) DEFAULT '0' NOT NULL,
    "colorCode"       varchar(8),
    "status"          "CardStatus" DEFAULT 'ACTIVE' NOT NULL,
    "createdAt"       timestamp(6) with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "FuelCard_cardNumber_unique" UNIQUE ("cardNumber")
);

CREATE TABLE "Driver" (
    "id"    uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "name"  varchar(160) NOT NULL,
    "phone" varchar(160)
);

CREATE TABLE "Vehicle" (
    "id"          uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "carName"     varchar(160) NOT NULL,
    "plateNumber" varchar(16) NOT NULL,
    CONSTRAINT "Vehicle_plateNumber_unique" UNIQUE ("plateNumber")
);

CREATE TABLE "CardAssignment" (
    "id"               uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "cardId"           uuid NOT NULL,
    "driverId"         uuid NOT NULL,
    "vehicleId"        uuid NOT NULL,
    "assignedAt"       timestamp(6) with time zone DEFAULT now() NOT NULL,
    "assignedByUserId" uuid NOT NULL
);

CREATE TABLE "Transaction" (
    "id"              uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "orderId"         varchar(40) NOT NULL,
    "orderDateTime"   timestamp(6) with time zone NOT NULL,
    "cardId"          uuid NOT NULL,
    "supplierName"    varchar(160) NOT NULL,
    "liters"          numeric(12, 2) NOT NULL,
    "unitPrice"       numeric(12, 4) NOT NULL,
    "totalPrice"      numeric(12, 2) NOT NULL,
    "driverId"        uuid NOT NULL,
    "vehicleId"       uuid NOT NULL,
    "driverName"      varchar(160) NOT NULL,
    "carName"         varchar(160) NOT NULL,
    "plateNumber"     varchar(16) NOT NULL,
    "createdByUserId" uuid NOT NULL,
    "createdAt"       timestamp(6) with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "Transaction_orderId_unique" UNIQUE ("orderId")
);

CREATE TABLE "FuelPrice" (
    "id"              uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "unitPrice"       numeric(12, 4) NOT NULL,
    "effectiveFrom"   timestamp(6) with time zone NOT NULL,
    "updatedByUserId" uuid NOT NULL
);

-- ──────────────────────── Foreign keys ───────────────────────────
ALTER TABLE "Account"           ADD CONSTRAINT "Account_userId_fkey"           FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE  ON UPDATE NO ACTION;
ALTER TABLE "Session"           ADD CONSTRAINT "Session_userId_fkey"           FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE  ON UPDATE NO ACTION;
ALTER TABLE "VerificationToken" ADD CONSTRAINT "VerificationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE  ON UPDATE NO ACTION;
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_cardId_fkey"           FOREIGN KEY ("cardId")           REFERENCES "public"."FuelCard"("id") ON DELETE CASCADE  ON UPDATE NO ACTION;
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_driverId_fkey"         FOREIGN KEY ("driverId")         REFERENCES "public"."Driver"("id")   ON DELETE CASCADE  ON UPDATE NO ACTION;
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_vehicleId_fkey"        FOREIGN KEY ("vehicleId")        REFERENCES "public"."Vehicle"("id")  ON DELETE CASCADE  ON UPDATE NO ACTION;
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_assignedByUserId_fkey" FOREIGN KEY ("assignedByUserId") REFERENCES "public"."User"("id")     ON DELETE CASCADE  ON UPDATE NO ACTION;

ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "public"."User"("id")     ON DELETE CASCADE  ON UPDATE NO ACTION;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_cardId_fkey"          FOREIGN KEY ("cardId")          REFERENCES "public"."FuelCard"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_driverId_fkey"        FOREIGN KEY ("driverId")        REFERENCES "public"."Driver"("id")   ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_vehicleId_fkey"       FOREIGN KEY ("vehicleId")       REFERENCES "public"."Vehicle"("id")  ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE "FuelPrice" ADD CONSTRAINT "FuelPrice_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ─────────────────────────── Indexes ─────────────────────────────
CREATE INDEX "CardAssignment_cardId_idx"    ON "CardAssignment" USING btree ("cardId");
CREATE INDEX "CardAssignment_driverId_idx"  ON "CardAssignment" USING btree ("driverId");
CREATE INDEX "CardAssignment_vehicleId_idx" ON "CardAssignment" USING btree ("vehicleId");

CREATE INDEX "Transaction_orderDateTime_idx" ON "Transaction" USING btree ("orderDateTime");
CREATE INDEX "Transaction_cardId_idx"        ON "Transaction" USING btree ("cardId");
CREATE INDEX "Transaction_driverId_idx"      ON "Transaction" USING btree ("driverId");
CREATE INDEX "Transaction_plateNumber_idx"   ON "Transaction" USING btree ("plateNumber");

COMMIT;
