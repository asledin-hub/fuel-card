"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { driver, fuelCard, transaction, vehicle } from "../../../drizzle/schema";
import { requireAdmin, requireUser } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { requireWritableOrg } from "../auth/org";
import { decimalStringToCents, multiplyToCents, toCents } from "@/lib/money";

function makeOrderId() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 900) + 100);
  return `ORD-${y}${m}${day}-${rand}`;
}

function toMoneyString(cents: number) {
  return (cents / 100).toFixed(2);
}

function toUnitPriceString(value: number) {
  // preserve up to 4 decimals, trim trailing zeros minimally
  const n = Number(value);
  return n.toFixed(4);
}

function toLitersString(value: number) {
  return Number(value).toFixed(2);
}

export async function addTransactionAction(input: {
  cardId: string;
  driverId: string;
  vehicleId: string;
  liters: number;
  unitPrice: number;
  orderDateTime?: string;
}): Promise<ActionResult> {
  const user = await requireUser();
  if (isActionError(user)) return user;
  const org = await requireWritableOrg(user.organizationId);
  if (isActionError(org)) return org;

  const liters = Number(input.liters);
  const unitPrice = Number(input.unitPrice);
  if (!input.cardId) return { ok: false, error: "err_card_required" };
  if (!Number.isFinite(liters) || liters <= 0) return { ok: false, error: "err_liters_invalid" };
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) return { ok: false, error: "err_unit_price_invalid" };
  if (!input.driverId) return { ok: false, error: "err_driver_required" };
  if (!input.vehicleId) return { ok: false, error: "err_vehicle_required" };

  const totalCents = multiplyToCents(unitPrice, liters);
  if (totalCents <= 0) return { ok: false, error: "err_liters_invalid" };

  try {
    await db.transaction(async (tx) => {
      const [card] = await tx
        .select()
        .from(fuelCard)
        .where(and(eq(fuelCard.id, input.cardId), eq(fuelCard.organizationId, user.organizationId)))
        .limit(1)
        .for("update");

      if (!card) throw new Error("err_card_not_found");

      const [drv] = await tx
        .select()
        .from(driver)
        .where(and(eq(driver.id, input.driverId), eq(driver.organizationId, user.organizationId)))
        .limit(1);
      if (!drv) throw new Error("err_driver_required");

      const [veh] = await tx
        .select()
        .from(vehicle)
        .where(and(eq(vehicle.id, input.vehicleId), eq(vehicle.organizationId, user.organizationId)))
        .limit(1);
      if (!veh) throw new Error("err_vehicle_required");

      const balanceCents = decimalStringToCents(card.balance);
      if (balanceCents < totalCents) throw new Error("err_insufficient_balance");

      const nextBalance = balanceCents - totalCents;
      const orderDateTime = input.orderDateTime ? new Date(input.orderDateTime) : new Date();
      if (Number.isNaN(orderDateTime.getTime())) throw new Error("err_invalid_date");

      await tx.insert(transaction).values({
        organizationId: user.organizationId,
        orderId: makeOrderId(),
        orderDateTime,
        cardId: card.id,
        supplierName: card.supplierCompany,
        liters: toLitersString(liters),
        unitPrice: toUnitPriceString(unitPrice),
        totalPrice: toMoneyString(totalCents),
        driverId: drv.id,
        vehicleId: veh.id,
        driverName: drv.name,
        carName: veh.carName,
        plateNumber: veh.plateNumber,
        createdByUserId: user.id,
      });

      await tx
        .update(fuelCard)
        .set({ balance: toMoneyString(nextBalance) })
        .where(and(eq(fuelCard.id, card.id), eq(fuelCard.organizationId, user.organizationId)));
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "err_save_failed";
    if (msg.startsWith("err_")) return { ok: false, error: msg };
    return { ok: false, error: "err_save_failed" };
  }

  return { ok: true };
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  try {
    await db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(transaction)
        .where(and(eq(transaction.id, id), eq(transaction.organizationId, admin.organizationId)))
        .limit(1)
        .for("update");
      if (!row) return;

      const [card] = await tx
        .select()
        .from(fuelCard)
        .where(and(eq(fuelCard.id, row.cardId), eq(fuelCard.organizationId, admin.organizationId)))
        .limit(1)
        .for("update");

      await tx.delete(transaction).where(and(eq(transaction.id, id), eq(transaction.organizationId, admin.organizationId)));

      if (card) {
        const refunded = decimalStringToCents(card.balance) + decimalStringToCents(row.totalPrice);
        await tx
          .update(fuelCard)
          .set({ balance: toMoneyString(refunded) })
          .where(and(eq(fuelCard.id, card.id), eq(fuelCard.organizationId, admin.organizationId)));
      }
    });
  } catch {
    return { ok: false, error: "err_save_failed" };
  }

  return { ok: true };
}

export async function updateTransactionAction(
  id: string,
  patch: {
    cardId?: string;
    driverId?: string;
    vehicleId?: string;
    liters?: number;
    unitPrice?: number;
    orderDateTime?: string;
  },
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(transaction)
        .where(and(eq(transaction.id, id), eq(transaction.organizationId, admin.organizationId)))
        .limit(1)
        .for("update");
      if (!existing) throw new Error("err_not_found");

      const nextCardId = patch.cardId ?? existing.cardId;
      const nextDriverId = patch.driverId ?? existing.driverId;
      const nextVehicleId = patch.vehicleId ?? existing.vehicleId;
      const nextLiters = patch.liters ?? decimalStringToCents(existing.liters) / 100;
      const nextUnitPrice = patch.unitPrice ?? Number(existing.unitPrice);
      const nextTotalCents = multiplyToCents(nextUnitPrice, nextLiters);
      if (nextTotalCents <= 0) throw new Error("err_liters_invalid");

      const [card] = await tx
        .select()
        .from(fuelCard)
        .where(and(eq(fuelCard.id, nextCardId), eq(fuelCard.organizationId, admin.organizationId)))
        .limit(1)
        .for("update");
      if (!card) throw new Error("err_card_not_found");

      const [drv] = await tx
        .select()
        .from(driver)
        .where(and(eq(driver.id, nextDriverId), eq(driver.organizationId, admin.organizationId)))
        .limit(1);
      if (!drv) throw new Error("err_driver_required");

      const [veh] = await tx
        .select()
        .from(vehicle)
        .where(and(eq(vehicle.id, nextVehicleId), eq(vehicle.organizationId, admin.organizationId)))
        .limit(1);
      if (!veh) throw new Error("err_vehicle_required");

      // Adjust balances: refund old total to old card, charge new total from new card.
      const oldTotalCents = decimalStringToCents(existing.totalPrice);

      if (existing.cardId === nextCardId) {
        const balanceCents = decimalStringToCents(card.balance);
        const adjusted = balanceCents + oldTotalCents - nextTotalCents;
        if (adjusted < 0) throw new Error("err_insufficient_balance");
        await tx
          .update(fuelCard)
          .set({ balance: toMoneyString(adjusted) })
          .where(and(eq(fuelCard.id, card.id), eq(fuelCard.organizationId, admin.organizationId)));
      } else {
        const [oldCard] = await tx
          .select()
          .from(fuelCard)
          .where(and(eq(fuelCard.id, existing.cardId), eq(fuelCard.organizationId, admin.organizationId)))
          .limit(1)
          .for("update");
        if (oldCard) {
          const refunded = decimalStringToCents(oldCard.balance) + oldTotalCents;
          await tx
            .update(fuelCard)
            .set({ balance: toMoneyString(refunded) })
            .where(and(eq(fuelCard.id, oldCard.id), eq(fuelCard.organizationId, admin.organizationId)));
        }
        const newBalance = decimalStringToCents(card.balance) - nextTotalCents;
        if (newBalance < 0) throw new Error("err_insufficient_balance");
        await tx
          .update(fuelCard)
          .set({ balance: toMoneyString(newBalance) })
          .where(and(eq(fuelCard.id, card.id), eq(fuelCard.organizationId, admin.organizationId)));
      }

      const nextOrderDateTime = patch.orderDateTime ? new Date(patch.orderDateTime) : existing.orderDateTime;
      if (Number.isNaN(nextOrderDateTime.getTime())) throw new Error("err_invalid_date");

      await tx
        .update(transaction)
        .set({
          orderDateTime: nextOrderDateTime,
          cardId: card.id,
          supplierName: card.supplierCompany,
          liters: toLitersString(nextLiters),
          unitPrice: toUnitPriceString(nextUnitPrice),
          totalPrice: toMoneyString(nextTotalCents),
          driverId: drv.id,
          vehicleId: veh.id,
          driverName: drv.name,
          carName: veh.carName,
          plateNumber: veh.plateNumber,
        })
        .where(and(eq(transaction.id, id), eq(transaction.organizationId, admin.organizationId)));
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "err_save_failed";
    if (msg.startsWith("err_")) return { ok: false, error: msg };
    return { ok: false, error: "err_save_failed" };
  }

  return { ok: true };
}
