"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { organization, user } from "../../../drizzle/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import { clearSession, createSession, getSessionUser } from "../auth/session";
import type { ActionResult } from "../auth/guards";
import { loadWorkspace } from "../queries";
import { toPublicUser } from "../mappers";
import { getOrg } from "../auth/org";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function trialEndsAt() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d;
}

export async function loginAction(input: { email: string; password: string }): Promise<ActionResult> {
  const email = normalizeEmail(input.email);
  const password = input.password;
  if (!email || !password) return { ok: false, error: "err_email_password_required" };

  const rows = await db.select().from(user).where(eq(user.email, email)).limit(1);
  const found = rows[0];
  if (!found) return { ok: false, error: "err_no_account" };
  if (found.status === "DISABLED") return { ok: false, error: "err_disabled" };
  if (found.status === "PENDING") return { ok: false, error: "err_pending_approval" };
  if (found.provider === "GOOGLE" && !found.passwordHash) return { ok: false, error: "err_use_google" };
  if (!verifyPassword(password, found.passwordHash)) return { ok: false, error: "err_incorrect_password" };

  await createSession(found.id);
  return { ok: true };
}

export async function registerAction(input: {
  name: string;
  email: string;
  password: string;
}): Promise<ActionResult> {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const password = input.password;

  if (!name || !email || !password) return { ok: false, error: "err_all_fields_required" };
  if (!isValidEmail(email)) return { ok: false, error: "err_invalid_email" };
  if (password.length < 6) return { ok: false, error: "err_password_min" };

  const existing = await db.select().from(user).where(eq(user.email, email)).limit(1);
  const found = existing[0];

  if (found) {
    if (found.status === "DISABLED") return { ok: false, error: "err_disabled" };
    if (found.status === "ACTIVE") return { ok: false, error: "err_account_exists" };

    // Invited/pending user joining an existing organization: set password and activate.
    const passwordHash = hashPassword(password);
    await db
      .update(user)
      .set({
        name,
        passwordHash,
        status: "ACTIVE",
        provider: "CREDENTIALS",
      })
      .where(and(eq(user.id, found.id), eq(user.status, "PENDING")));

    await createSession(found.id);
    return { ok: true, message: "msg_account_activated" };
  }

  // New registration: create a new organization + admin user, start trial.
  const passwordHash = hashPassword(password);
  const orgName = `${name}'s Workspace`;

  const createdOrg = await db.transaction(async (tx) => {
    const [org] = await tx
      .insert(organization)
      .values({
        name: orgName,
        isDemo: false,
        trialEndsAt: trialEndsAt(),
        subscriptionStatus: "TRIALING",
      })
      .returning({ id: organization.id });

    const [createdUser] = await tx
      .insert(user)
      .values({
        organizationId: org.id,
        name,
        email,
        passwordHash,
        role: "ADMIN",
        status: "ACTIVE",
        provider: "CREDENTIALS",
      })
      .returning({ id: user.id });

    return { orgId: org.id, userId: createdUser.id };
  });

  await createSession(createdOrg.userId);
  return { ok: true };
}

export async function logoutAction(): Promise<ActionResult> {
  await clearSession();
  return { ok: true };
}

export async function forgotPasswordAction(input: { email: string }): Promise<ActionResult> {
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, error: "err_email_required" };

  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (!rows[0]) return { ok: false, error: "err_no_account" };

  // Password reset delivery is not wired yet (no email provider configured).
  // Return a neutral success only in dev? No - better be honest.
  return { ok: false, error: "err_reset_not_configured" };
}

export async function demoLoginAction(): Promise<ActionResult> {
  const [demoOrg] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(eq(organization.isDemo, true))
    .limit(1);

  if (!demoOrg) return { ok: false, error: "err_demo_not_available" };

  const [demoUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.organizationId, demoOrg.id), eq(user.role, "ADMIN"), eq(user.status, "ACTIVE")))
    .limit(1);

  if (!demoUser) return { ok: false, error: "err_demo_not_available" };

  await createSession(demoUser.id);
  return { ok: true };
}

export async function getBootstrapAction() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return { session: null, workspace: null, org: null };
  }
  const [workspace, org] = await Promise.all([
    loadWorkspace(sessionUser),
    getOrg(sessionUser.organizationId),
  ]);
  return {
    session: { user: toPublicUser(sessionUser) },
    workspace,
    org: org
      ? {
          name: org.name,
          isDemo: org.isDemo,
          subscriptionStatus: org.subscriptionStatus,
          trialEndsAt: org.trialEndsAt?.toISOString() ?? null,
        }
      : null,
  };
}
