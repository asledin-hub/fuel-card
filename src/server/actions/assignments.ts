"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { cardAssignment, driver, fuelCard, vehicle } from "../../../drizzle/schema";
import { requireAdmin } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { requireWritableOrg } from "../auth/org";

export async function assignCardAction(input: {
  cardId: string;
  driverId: string;
  vehicleId: string;
}): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  const { cardId, driverId, vehicleId } = input;
  if (!cardId || !driverId || !vehicleId) return { ok: false, error: "err_assign_fields_required" };

  const [cardRow] = await db
    .select({ id: fuelCard.id })
    .from(fuelCard)
    .where(and(eq(fuelCard.id, cardId), eq(fuelCard.organizationId, admin.organizationId)))
    .limit(1);
  if (!cardRow) return { ok: false, error: "err_card_not_found" };

  const [driverRow] = await db
    .select({ id: driver.id })
    .from(driver)
    .where(and(eq(driver.id, driverId), eq(driver.organizationId, admin.organizationId)))
    .limit(1);
  if (!driverRow) return { ok: false, error: "err_driver_required" };

  const [vehicleRow] = await db
    .select({ id: vehicle.id })
    .from(vehicle)
    .where(and(eq(vehicle.id, vehicleId), eq(vehicle.organizationId, admin.organizationId)))
    .limit(1);
  if (!vehicleRow) return { ok: false, error: "err_vehicle_required" };

  await db.insert(cardAssignment).values({
    organizationId: admin.organizationId,
    cardId,
    driverId,
    vehicleId,
    assignedByUserId: admin.id,
  });

  return { ok: true };
}

export async function deleteAssignmentAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  await db
    .delete(cardAssignment)
    .where(and(eq(cardAssignment.id, id), eq(cardAssignment.organizationId, admin.organizationId)));
  return { ok: true };
}
