"use server";

import { db } from "@/lib/db";
import { fuelPrice } from "../../../drizzle/schema";
import { requireAdmin } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { requireWritableOrg } from "../auth/org";
export async function updateFuelPriceAction(unitPrice: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  const value = Number(unitPrice);
  if (!Number.isFinite(value) || value <= 0) return { ok: false, error: "err_unit_price_invalid" };

  await db.insert(fuelPrice).values({
    organizationId: admin.organizationId,
    unitPrice: value.toFixed(4),
    effectiveFrom: new Date(),
    updatedByUserId: admin.id,
  });

  return { ok: true };
}
