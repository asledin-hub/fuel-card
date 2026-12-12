import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { organization } from "../../../drizzle/schema";
import type { ActionError } from "./guards";

export type OrgAccess = {
  id: string;
  name: string;
  isDemo: boolean;
  subscriptionStatus: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED";
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
};

export async function getOrg(orgId: string): Promise<OrgAccess | null> {
  const rows = await db
    .select({
      id: organization.id,
      name: organization.name,
      isDemo: organization.isDemo,
      subscriptionStatus: organization.subscriptionStatus,
      trialEndsAt: organization.trialEndsAt,
      currentPeriodEnd: organization.currentPeriodEnd,
    })
    .from(organization)
    .where(eq(organization.id, orgId))
    .limit(1);
  return rows[0] ?? null;
}

export function isOrgWritable(org: OrgAccess): boolean {
  if (org.isDemo) return false;
  if (org.subscriptionStatus === "ACTIVE") return true;
  if (org.subscriptionStatus === "TRIALING") {
    if (!org.trialEndsAt) return true;
    const graceMs = 3 * 24 * 60 * 60 * 1000;
    return Date.now() <= org.trialEndsAt.getTime() + graceMs;
  }
  if (org.subscriptionStatus === "PAST_DUE") {
    if (!org.currentPeriodEnd) return false;
    return Date.now() <= org.currentPeriodEnd.getTime();
  }
  return false;
}

export async function requireWritableOrg(orgId: string): Promise<OrgAccess | ActionError> {
  const org = await getOrg(orgId);
  if (!org) return { ok: false, error: "err_not_authorized" };
  if (!isOrgWritable(org)) {
    return { ok: false, error: org.isDemo ? "err_demo_read_only" : "err_trial_expired" };
  }
  return org;
}
