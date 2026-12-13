import "server-only";

import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  cardAssignment,
  driver,
  fuelCard,
  fuelPrice,
  transaction,
  user,
  vehicle,
} from "../../drizzle/schema";
import { decimalToNumber, toPublicUserRow } from "./mappers";
import type { SessionUser } from "./auth/session";

export async function loadWorkspace(sessionUser: SessionUser) {
  const orgId = sessionUser.organizationId;

  const [cards, txs, assignments, prices, drivers, vehicles, users] = await Promise.all([
    db.select().from(fuelCard).where(eq(fuelCard.organizationId, orgId)).orderBy(desc(fuelCard.createdAt)),
    db
      .select({
        id: transaction.id,
        orderId: transaction.orderId,
        orderDateTime: transaction.orderDateTime,
        cardId: transaction.cardId,
        cardNumber: fuelCard.cardNumber,
        supplierName: transaction.supplierName,
        liters: transaction.liters,
        unitPrice: transaction.unitPrice,
        totalPrice: transaction.totalPrice,
        driverName: transaction.driverName,
        carName: transaction.carName,
        plateNumber: transaction.plateNumber,
        createdByUserId: transaction.createdByUserId,
        createdByName: user.name,
      })
      .from(transaction)
      .innerJoin(fuelCard, eq(transaction.cardId, fuelCard.id))
      .innerJoin(user, eq(transaction.createdByUserId, user.id))
      .where(eq(transaction.organizationId, orgId))
      .orderBy(desc(transaction.orderDateTime)),
    db
      .select({
        id: cardAssignment.id,
        cardNumber: fuelCard.cardNumber,
        driverName: driver.name,
        carName: vehicle.carName,
        plateNumber: vehicle.plateNumber,
        assignedAt: cardAssignment.assignedAt,
        assignedBy: user.name,
      })
      .from(cardAssignment)
      .innerJoin(fuelCard, eq(cardAssignment.cardId, fuelCard.id))
      .innerJoin(driver, eq(cardAssignment.driverId, driver.id))
      .innerJoin(vehicle, eq(cardAssignment.vehicleId, vehicle.id))
      .innerJoin(user, eq(cardAssignment.assignedByUserId, user.id))
      .where(eq(cardAssignment.organizationId, orgId))
      .orderBy(desc(cardAssignment.assignedAt)),
    db
      .select({
        id: fuelPrice.id,
        fuelType: fuelPrice.fuelType,
        unitPrice: fuelPrice.unitPrice,
        effectiveFrom: fuelPrice.effectiveFrom,
        updatedBy: user.name,
      })
      .from(fuelPrice)
      .innerJoin(user, eq(fuelPrice.updatedByUserId, user.id))
      .where(eq(fuelPrice.organizationId, orgId))
      .orderBy(desc(fuelPrice.effectiveFrom)),
    db.select().from(driver).where(eq(driver.organizationId, orgId)).orderBy(driver.name),
    db.select().from(vehicle).where(eq(vehicle.organizationId, orgId)).orderBy(vehicle.carName),
    sessionUser.role === "ADMIN"
      ? db
          .select({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
            provider: user.provider,
            imageUrl: user.imageUrl,
          })
          .from(user)
          .where(eq(user.organizationId, orgId))
          .orderBy(desc(user.createdAt))
      : Promise.resolve([]),
  ]);

  return {
    cards: cards.map((c) => ({
      id: c.id,
      cardNumber: c.cardNumber,
      supplierCompany: c.supplierCompany,
      balance: decimalToNumber(c.balance),
      currency: "USD" as const,
      colorCode: c.colorCode ?? "#0f766e",
      status: c.status === "ACTIVE" ? ("active" as const) : ("inactive" as const),
      createdAt: c.createdAt.toISOString(),
    })),
    transactions: txs.map((t) => ({
      id: t.id,
      orderId: t.orderId,
      orderDateTime: t.orderDateTime.toISOString(),
      cardId: t.cardId,
      cardNumber: t.cardNumber,
      supplierName: t.supplierName,
      liters: decimalToNumber(t.liters),
      unitPrice: decimalToNumber(t.unitPrice),
      totalPrice: decimalToNumber(t.totalPrice),
      driverName: t.driverName,
      carName: t.carName,
      plateNumber: t.plateNumber,
      createdByUserId: t.createdByUserId,
      createdByName: t.createdByName,
    })),
    assignments: assignments.map((a) => ({
      id: a.id,
      cardNumber: a.cardNumber,
      driverName: a.driverName,
      carName: a.carName,
      plateNumber: a.plateNumber,
      assignedAt: a.assignedAt.toISOString(),
      assignedBy: a.assignedBy,
    })),
    fuelPrices: prices.map((p) => ({
      id: p.id,
      fuelType: p.fuelType,
      label: `${p.fuelType} price`,
      unitPrice: decimalToNumber(p.unitPrice),
      updatedAt: p.effectiveFrom.toISOString(),
      updatedBy: p.updatedBy,
    })),
    drivers: drivers.map((d) => ({ id: d.id, name: d.name, phone: d.phone ?? undefined })),
    vehicles: vehicles.map((v) => ({ id: v.id, carName: v.carName, plateNumber: v.plateNumber })),
    users: users.map(toPublicUserRow),
  };
}

export type Workspace = Awaited<ReturnType<typeof loadWorkspace>>;
