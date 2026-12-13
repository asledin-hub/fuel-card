"use server";

import { db } from "@/lib/db";
import { fuelPrice } from "../../../drizzle/schema";
import { requireAdmin } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { requireWritableOrg } from "../auth/org";

const ALLOWED_FUEL_TYPES = ["Diesel", "Petrol", "Gasoline", "Super"] as const;

export async function updateFuelPriceAction(input: { fuelType: string; unitPrice: number }): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  const fuelType = String(input.fuelType || "").trim();
  const value = Number(input.unitPrice);
  if (!fuelType) return { ok: false, error: "err_fuel_type_required" };
  if (!ALLOWED_FUEL_TYPES.includes(fuelType as (typeof ALLOWED_FUEL_TYPES)[number])) {
    // allow known types only for now
    return { ok: false, error: "err_fuel_type_invalid" };
  }
  if (!Number.isFinite(value) || value <= 0) return { ok: false, error: "err_unit_price_invalid" };

  await db.insert(fuelPrice).values({
    organizationId: admin.organizationId,
    fuelType,
    unitPrice: value.toFixed(4),
    effectiveFrom: new Date(),
    updatedByUserId: admin.id,
  });

  return { ok: true };
}
