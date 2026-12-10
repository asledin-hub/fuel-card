"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "../../../drizzle/schema";
import { requireAdmin } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { requireWritableOrg } from "../auth/org";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function inviteUserAction(input: { name: string; email: string }): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  if (!name || !email) return { ok: false, error: "err_name_email_required" };
  if (!isValidEmail(email)) return { ok: false, error: "err_invalid_email" };

  const existing = await db.select({ id: user.id, status: user.status }).from(user).where(eq(user.email, email)).limit(1);
  if (existing[0]) {
    return { ok: false, error: "err_email_in_use" };
  }

  await db.insert(user).values({
    organizationId: admin.organizationId,
    name,
    email,
    role: "USER",
    status: "PENDING",
    provider: "CREDENTIALS",
    passwordHash: null,
  });
  return { ok: true };
}

export async function disableUserAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;
  if (userId === admin.id) return { ok: false, error: "err_cannot_disable_self" };

  await db
    .update(user)
    .set({ status: "DISABLED" })
    .where(and(eq(user.id, userId), eq(user.organizationId, admin.organizationId)));
  return { ok: true };
}

export async function enableUserAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  await db
    .update(user)
    .set({ status: "ACTIVE" })
    .where(and(eq(user.id, userId), eq(user.organizationId, admin.organizationId), eq(user.status, "DISABLED")));
  return { ok: true };
}

export async function approveUserAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;

  await db
    .update(user)
    .set({ status: "ACTIVE" })
    .where(and(eq(user.id, userId), eq(user.organizationId, admin.organizationId), eq(user.status, "PENDING")));
  return { ok: true };
}

export async function removeUserAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (isActionError(admin)) return admin;
  const org = await requireWritableOrg(admin.organizationId);
  if (isActionError(org)) return org;
  if (userId === admin.id) return { ok: false, error: "err_cannot_delete_self" };

  await db
    .delete(user)
    .where(and(eq(user.id, userId), eq(user.organizationId, admin.organizationId), eq(user.status, "PENDING")));
  return { ok: true };
}
