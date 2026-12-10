-- FuelCard — PostgreSQL DDL
-- GENERATED from drizzle/migrations/0000_exotic_gideon.sql by `pnpm er:build`. Do not edit by hand.
-- Apply with: pnpm db:migrate

CREATE TYPE "public"."CardStatus" AS ENUM('ACTIVE', 'INACTIVE');--> statement-breakpoint
CREATE TYPE "public"."Provider" AS ENUM('CREDENTIALS', 'GOOGLE');--> statement-breakpoint
CREATE TYPE "public"."Role" AS ENUM('USER', 'ADMIN');--> statement-breakpoint
CREATE TYPE "public"."SubscriptionStatus" AS ENUM('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED');--> statement-breakpoint
CREATE TYPE "public"."UserStatus" AS ENUM('PENDING', 'ACTIVE', 'DISABLED');--> statement-breakpoint
CREATE TABLE "Account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid NOT NULL,
	"type" text NOT NULL,
	"provider" text NOT NULL,
	"providerAccountId" text NOT NULL,
	"refresh_token" text,
	"access_token" text,
	"expires_at" integer,
	"token" text,
	"refresh_token_expires_at" integer
);
--> statement-breakpoint
CREATE TABLE "CardAssignment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizationId" uuid NOT NULL,
	"cardId" uuid NOT NULL,
	"driverId" uuid NOT NULL,
	"vehicleId" uuid NOT NULL,
	"assignedAt" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"assignedByUserId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Driver" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizationId" uuid NOT NULL,
	"name" varchar(160) NOT NULL,
	"phone" varchar(160)
);
--> statement-breakpoint
CREATE TABLE "FuelCard" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizationId" uuid NOT NULL,
	"cardNumber" varchar(32) NOT NULL,
	"supplierCompany" varchar(160) NOT NULL,
	"balance" numeric(12, 2) DEFAULT '0' NOT NULL,
	"colorCode" varchar(8),
	"status" "CardStatus" DEFAULT 'ACTIVE' NOT NULL,
	"createdAt" timestamp (6) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "FuelPrice" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizationId" uuid NOT NULL,
	"unitPrice" numeric(12, 4) NOT NULL,
	"effectiveFrom" timestamp (6) with time zone NOT NULL,
	"updatedByUserId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Organization" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(160) NOT NULL,
	"isDemo" boolean DEFAULT false NOT NULL,
	"trialEndsAt" timestamp (6) with time zone,
	"subscriptionStatus" "SubscriptionStatus" DEFAULT 'TRIALING' NOT NULL,
	"currentPeriodEnd" timestamp (6) with time zone,
	"stripeCustomerId" text,
	"stripeSubscriptionId" text,
	"createdAt" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp (6) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "PasswordResetToken" (
	"identifier" text NOT NULL,
	"token" text NOT NULL,
	"expires" timestamp (6) with time zone NOT NULL,
	"userId" uuid NOT NULL,
	CONSTRAINT "PasswordResetToken_identifier_unique" UNIQUE("identifier"),
	CONSTRAINT "PasswordResetToken_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "Session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sessionToken" varchar(256) NOT NULL,
	"userId" uuid NOT NULL,
	"expires" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "Session_sessionToken_unique" UNIQUE("sessionToken")
);
--> statement-breakpoint
CREATE TABLE "Transaction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizationId" uuid NOT NULL,
	"orderId" varchar(40) NOT NULL,
	"orderDateTime" timestamp (6) with time zone NOT NULL,
	"cardId" uuid NOT NULL,
	"supplierName" varchar(160) NOT NULL,
	"liters" numeric(12, 2) NOT NULL,
	"unitPrice" numeric(12, 4) NOT NULL,
	"totalPrice" numeric(12, 2) NOT NULL,
	"driverId" uuid NOT NULL,
	"vehicleId" uuid NOT NULL,
	"driverName" varchar(160) NOT NULL,
	"carName" varchar(160) NOT NULL,
	"plateNumber" varchar(16) NOT NULL,
	"createdByUserId" uuid NOT NULL,
	"createdAt" timestamp (6) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "User" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizationId" uuid NOT NULL,
	"name" text NOT NULL,
	"email" varchar(320) NOT NULL,
	"passwordHash" text,
	"role" "Role" DEFAULT 'USER' NOT NULL,
	"status" "UserStatus" DEFAULT 'PENDING' NOT NULL,
	"provider" "Provider" DEFAULT 'CREDENTIALS' NOT NULL,
	"imageUrl" text,
	"createdAt" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "User_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "Vehicle" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizationId" uuid NOT NULL,
	"carName" varchar(160) NOT NULL,
	"plateNumber" varchar(16) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "VerificationToken" (
	"identifier" text NOT NULL,
	"token" text NOT NULL,
	"expires" timestamp (6) with time zone NOT NULL,
	"type" text,
	"userId" uuid,
	CONSTRAINT "VerificationToken_identifier_unique" UNIQUE("identifier"),
	CONSTRAINT "VerificationToken_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."FuelCard"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "public"."Driver"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "public"."Vehicle"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "CardAssignment" ADD CONSTRAINT "CardAssignment_assignedByUserId_fkey" FOREIGN KEY ("assignedByUserId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "FuelCard" ADD CONSTRAINT "FuelCard_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "FuelPrice" ADD CONSTRAINT "FuelPrice_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "FuelPrice" ADD CONSTRAINT "FuelPrice_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."FuelCard"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "public"."Driver"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "public"."Vehicle"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "User" ADD CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "VerificationToken" ADD CONSTRAINT "VerificationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "CardAssignment_organizationId_idx" ON "CardAssignment" USING btree ("organizationId");--> statement-breakpoint
CREATE INDEX "CardAssignment_cardId_idx" ON "CardAssignment" USING btree ("cardId");--> statement-breakpoint
CREATE INDEX "CardAssignment_driverId_idx" ON "CardAssignment" USING btree ("driverId");--> statement-breakpoint
CREATE INDEX "CardAssignment_vehicleId_idx" ON "CardAssignment" USING btree ("vehicleId");--> statement-breakpoint
CREATE INDEX "Driver_organizationId_idx" ON "Driver" USING btree ("organizationId");--> statement-breakpoint
CREATE UNIQUE INDEX "FuelCard_org_cardNumber_key" ON "FuelCard" USING btree ("organizationId","cardNumber");--> statement-breakpoint
CREATE INDEX "FuelCard_organizationId_idx" ON "FuelCard" USING btree ("organizationId");--> statement-breakpoint
CREATE INDEX "FuelPrice_organizationId_idx" ON "FuelPrice" USING btree ("organizationId");--> statement-breakpoint
CREATE UNIQUE INDEX "Transaction_org_orderId_key" ON "Transaction" USING btree ("organizationId","orderId");--> statement-breakpoint
CREATE INDEX "Transaction_organizationId_idx" ON "Transaction" USING btree ("organizationId");--> statement-breakpoint
CREATE INDEX "Transaction_orderDateTime_idx" ON "Transaction" USING btree ("orderDateTime");--> statement-breakpoint
CREATE INDEX "Transaction_cardId_idx" ON "Transaction" USING btree ("cardId");--> statement-breakpoint
CREATE INDEX "Transaction_driverId_idx" ON "Transaction" USING btree ("driverId");--> statement-breakpoint
CREATE INDEX "Transaction_plateNumber_idx" ON "Transaction" USING btree ("plateNumber");--> statement-breakpoint
CREATE INDEX "User_organizationId_idx" ON "User" USING btree ("organizationId");--> statement-breakpoint
CREATE UNIQUE INDEX "Vehicle_org_plateNumber_key" ON "Vehicle" USING btree ("organizationId","plateNumber");--> statement-breakpoint
CREATE INDEX "Vehicle_organizationId_idx" ON "Vehicle" USING btree ("organizationId");
