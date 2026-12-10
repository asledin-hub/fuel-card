#!/usr/bin/env node
/**
 * Seed the isolated demo workspace.
 *
 *   pnpm db:seed --demo
 *
 * Creates a demo organization with sample data. Idempotent: if a demo org
 * already exists, it does nothing. Never creates non-demo data.
 */
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

const DEMO = process.argv.includes("--demo");
if (!DEMO) {
  console.log("Nothing to do. Pass --demo to create the isolated demo workspace.");
  console.log("  pnpm db:seed --demo");
  process.exit(0);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Add it to .env.local (never commit secrets).");
  process.exit(1);
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

const pool = new pg.Pool({ connectionString });
const client = await pool.connect();

try {
  await client.query("begin");

  const existing = await client.query(`select id from "Organization" where "isDemo" = true limit 1`);
  if (existing.rowCount > 0) {
    await client.query("rollback");
    console.log("Demo organization already exists. Nothing to do.");
    process.exit(0);
  }

  const now = new Date();
  const trialEnds = new Date(now);
  trialEnds.setDate(trialEnds.getDate() + 14);

  const orgRes = await client.query(
    `insert into "Organization" ("name","isDemo","trialEndsAt","subscriptionStatus")
     values ($1,true,$2,'TRIALING') returning id`,
    ["FuelCard Demo", trialEnds.toISOString()],
  );
  const orgId = orgRes.rows[0].id;

  const adminHash = hashPassword("Admin@123");
  const userHash = hashPassword("User@123");

  const users = [
    ["Amina Hassan", "admin@fuelcard.demo", adminHash, "ADMIN", "ACTIVE", "CREDENTIALS"],
    ["Omar Khalid", "omar@fuelcard.demo", userHash, "USER", "ACTIVE", "CREDENTIALS"],
    ["Sara Ali", "sara@fuelcard.demo", userHash, "USER", "PENDING", "CREDENTIALS"],
    ["Yusuf Noor", "yusuf@fuelcard.demo", null, "USER", "ACTIVE", "GOOGLE"],
  ];

  const userIds = {};
  for (const [name, email, passwordHash, role, status, provider] of users) {
    const r = await client.query(
      `insert into "User" ("organizationId","name","email","passwordHash","role","status","provider")
       values ($1,$2,$3,$4,$5,$6,$7) returning id`,
      [orgId, name, email, passwordHash, role, status, provider],
    );
    userIds[email] = r.rows[0].id;
  }

  const cards = [
    ["FC-1001-8842", "Nile Petroleum", "4250.00", "#0f766e"],
    ["FC-1002-3351", "Sahara Energy", "1875.50", "#1d4ed8"],
    ["FC-1003-7719", "Red Sea Fuels", "960.00", "#c2410c"],
    ["FC-1004-2208", "Oasis Oil", "3120.75", "#7c3aed"],
  ];
  const cardIds = {};
  for (const [cardNumber, supplierCompany, balance, colorCode] of cards) {
    const r = await client.query(
      `insert into "FuelCard" ("organizationId","cardNumber","supplierCompany","balance","colorCode","status")
       values ($1,$2,$3,$4,$5,'ACTIVE') returning id`,
      [orgId, cardNumber, supplierCompany, balance, colorCode],
    );
    cardIds[cardNumber] = r.rows[0].id;
  }

  const drivers = [
    ["Omar Khalid", "+252 61 555 0101"],
    ["Mohamed Abdi", "+252 61 555 0102"],
    ["Yusuf Noor", "+252 61 555 0103"],
    ["Ali Ibrahim", "+252 61 555 0104"],
    ["Sara Ali", "+252 61 555 0105"],
  ];
  const driverIds = {};
  for (const [name, phone] of drivers) {
    const r = await client.query(
      `insert into "Driver" ("organizationId","name","phone") values ($1,$2,$3) returning id`,
      [orgId, name, phone],
    );
    driverIds[name] = r.rows[0].id;
  }

  const vehicles = [
    ["Toyota Hilux", "KAA 214L"],
    ["Isuzu D-Max", "KBB 908M"],
    ["Mitsubishi L200", "KCC 331P"],
    ["Ford Ranger", "KDD 552Q"],
    ["Nissan Patrol", "KEE 774R"],
  ];
  const vehicleIds = {};
  for (const [carName, plateNumber] of vehicles) {
    const r = await client.query(
      `insert into "Vehicle" ("organizationId","carName","plateNumber") values ($1,$2,$3) returning id`,
      [orgId, carName, plateNumber],
    );
    vehicleIds[plateNumber] = r.rows[0].id;
  }

  const adminId = userIds["admin@fuelcard.demo"];

  const assignments = [
    ["FC-1001-8842", "Omar Khalid", "KAA 214L", "2026-12-01T08:30:00Z"],
    ["FC-1002-3351", "Mohamed Abdi", "KBB 908M", "2026-12-02T07:45:00Z"],
    ["FC-1004-2208", "Ali Ibrahim", "KDD 552Q", "2026-12-04T06:50:00Z"],
  ];
  for (const [cardNumber, driverName, plate, assignedAt] of assignments) {
    await client.query(
      `insert into "CardAssignment" ("organizationId","cardId","driverId","vehicleId","assignedAt","assignedByUserId")
       values ($1,$2,$3,$4,$5,$6)`,
      [orgId, cardIds[cardNumber], driverIds[driverName], vehicleIds[plate], assignedAt, adminId],
    );
  }

  const txs = [
    ["ORD-20261201-001", "2026-12-01T09:15:00Z", "FC-1001-8842", "Nile Petroleum", "60.00", "1.2500", "75.00", "Omar Khalid", "Toyota Hilux", "KAA 214L", "omar@fuelcard.demo"],
    ["ORD-20261202-002", "2026-12-02T11:40:00Z", "FC-1002-3351", "Sahara Energy", "45.00", "1.2500", "56.25", "Mohamed Abdi", "Isuzu D-Max", "KBB 908M", "admin@fuelcard.demo"],
    ["ORD-20261203-003", "2026-12-03T14:05:00Z", "FC-1003-7719", "Red Sea Fuels", "80.00", "1.2200", "97.60", "Yusuf Noor", "Mitsubishi L200", "KCC 331P", "yusuf@fuelcard.demo"],
    ["ORD-20261204-004", "2026-12-04T07:50:00Z", "FC-1004-2208", "Oasis Oil", "120.00", "1.2500", "150.00", "Ali Ibrahim", "Ford Ranger", "KDD 552Q", "admin@fuelcard.demo"],
  ];
  for (const [orderId, orderDateTime, cardNumber, supplierName, liters, unitPrice, totalPrice, driverName, carName, plate, createdByEmail] of txs) {
    await client.query(
      `insert into "Transaction"
       ("organizationId","orderId","orderDateTime","cardId","supplierName","liters","unitPrice","totalPrice","driverId","vehicleId","driverName","carName","plateNumber","createdByUserId")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        orgId,
        orderId,
        orderDateTime,
        cardIds[cardNumber],
        supplierName,
        liters,
        unitPrice,
        totalPrice,
        driverIds[driverName],
        vehicleIds[plate],
        driverName,
        carName,
        plate,
        userIds[createdByEmail],
      ],
    );
  }

  await client.query(
    `insert into "FuelPrice" ("organizationId","unitPrice","effectiveFrom","updatedByUserId") values ($1,$2,$3,$4)`,
    [orgId, "1.2500", "2026-12-01T09:00:00Z", adminId],
  );

  await client.query("commit");
  console.log(`Demo organization created (${orgId}).`);
  console.log("Demo users: admin@fuelcard.demo / Admin@123, omar@fuelcard.demo / User@123");
} catch (e) {
  await client.query("rollback");
  throw e;
} finally {
  client.release();
  await pool.end();
}
