"use server";

import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "../../../drizzle/schema";
import { requireUser } from "../auth/guards";
import { isActionError, type ActionResult } from "../auth/guards";
import { hashPassword, verifyPassword } from "@/lib/password";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function updateProfileAction(input: {
  name: string;
  email: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<ActionResult> {
  const sessionUser = await requireUser();
  if (isActionError(sessionUser)) return sessionUser;

  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  if (!name || !email) return { ok: false, error: "err_name_email_required" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "err_invalid_email" };

  const existing = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.email, email), ne(user.id, sessionUser.id)))
    .limit(1);
  if (existing[0]) return { ok: false, error: "err_email_in_use" };

  const [current] = await db.select().from(user).where(eq(user.id, sessionUser.id)).limit(1);
  if (!current) return { ok: false, error: "err_user_not_found" };

  let passwordHash = current.passwordHash;
  if (input.newPassword) {
    if (!input.currentPassword) return { ok: false, error: "err_current_password_required" };
    if (!verifyPassword(input.currentPassword, current.passwordHash)) {
      return { ok: false, error: "err_current_password_incorrect" };
    }
    if (input.newPassword.length < 6) return { ok: false, error: "err_password_min" };
    passwordHash = hashPassword(input.newPassword);
  }

  await db
    .update(user)
    .set({ name, email, passwordHash })
    .where(eq(user.id, sessionUser.id));

  return { ok: true, message: "msg_profile_updated" };
}
