import "server-only";

import { getSessionUser, type SessionUser } from "./session";

export type ActionError = { ok: false; error: string };
export type ActionOk<T = undefined> = T extends undefined ? { ok: true; message?: string } : { ok: true; data: T; message?: string };
export type ActionResult<T = undefined> = ActionOk<T> | ActionError;

export async function requireUser(): Promise<SessionUser | ActionError> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "err_not_signed_in" };
  return user;
}

export async function requireAdmin(): Promise<SessionUser | ActionError> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "err_not_signed_in" };
  if (user.role !== "ADMIN") return { ok: false, error: "err_not_authorized" };
  return user;
}

export function isActionError(value: unknown): value is ActionError {
  return typeof value === "object" && value !== null && "ok" in value && (value as { ok: unknown }).ok === false;
}
