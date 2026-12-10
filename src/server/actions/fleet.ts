"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { driver, vehicle } from "../../../drizzle/schema";
import { requireAdmin } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { requireWritableOrg } from "../auth/org";

export async function addDriverAction(input: { name: string; phone?: string }): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  const name = input.name.trim();
  if (!name) return { ok: false, error: "err_driver_required" };

  const existing = await db
    .select({ id: driver.id })
    .from(driver)
    .where(and(eq(driver.organizationId, admin.organizationId), eq(driver.name, name)))
    .limit(1);
  if (existing[0]) return { ok: false, error: "err_driver_exists" };

  await db.insert(driver).values({
    organizationId: admin.organizationId,
    name,
    phone: input.phone?.trim() || null,
  });
  return { ok: true };
}

export async function deleteDriverAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  await db.delete(driver).where(and(eq(driver.id, id), eq(driver.organizationId, admin.organizationId)));
  return { ok: true };
}

export async function addVehicleAction(input: { carName: string; plateNumber: string }): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  const carName = input.carName.trim();
  const plateNumber = input.plateNumber.trim();
  if (!carName || !plateNumber) return { ok: false, error: "err_vehicle_required" };

  const existing = await db
    .select({ id: vehicle.id })
    .from(vehicle)
    .where(and(eq(vehicle.organizationId, admin.organizationId), eq(vehicle.plateNumber, plateNumber)))
    .limit(1);
  if (existing[0]) return { ok: false, error: "err_plate_exists" };

  await db.insert(vehicle).values({
    organizationId: admin.organizationId,
    carName,
    plateNumber,
  });
  return { ok: true };
}

export async function deleteVehicleAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  await db.delete(vehicle).where(and(eq(vehicle.id, id), eq(vehicle.organizationId, admin.organizationId)));
  return { ok: true };
}
