"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { fuelCard } from "../../../drizzle/schema";
import { requireAdmin } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { requireWritableOrg } from "../auth/org";
import { centsToDecimalString, toCents } from "@/lib/money";

export async function addCardAction(input: {
  cardNumber: string;
  supplierCompany: string;
  balance: number;
  colorCode: string;
}): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  const cardNumber = input.cardNumber.trim();
  const supplierCompany = input.supplierCompany.trim();
  if (!cardNumber || !supplierCompany) return { ok: false, error: "err_card_fields_required" };

  const existing = await db
    .select({ id: fuelCard.id })
    .from(fuelCard)
    .where(and(eq(fuelCard.organizationId, admin.organizationId), eq(fuelCard.cardNumber, cardNumber)))
    .limit(1);
  if (existing[0]) return { ok: false, error: "err_card_exists" };

  await db.insert(fuelCard).values({
    organizationId: admin.organizationId,
    cardNumber,
    supplierCompany,
    balance: centsToDecimalString(toCents(input.balance)),
    colorCode: input.colorCode,
    status: "ACTIVE",
  });
  return { ok: true };
}

export async function deleteCardAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  await db.delete(fuelCard).where(and(eq(fuelCard.id, id), eq(fuelCard.organizationId, admin.organizationId)));
  return { ok: true };
}

export async function adjustCardBalanceAction(cardId: string, newBalance: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  await db
    .update(fuelCard)
    .set({ balance: centsToDecimalString(toCents(newBalance)) })
    .where(and(eq(fuelCard.id, cardId), eq(fuelCard.organizationId, admin.organizationId)));
  return { ok: true };
}
