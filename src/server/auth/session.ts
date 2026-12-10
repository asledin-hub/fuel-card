import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { session as sessionTable, user as userTable } from "../../../drizzle/schema";

const COOKIE_NAME = "fc_session";
const SESSION_DAYS = 14;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function expiresAt() {
  const d = new Date();
  d.setDate(d.getDate() + SESSION_DAYS);
  return d;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expires = expiresAt();

  await db.insert(sessionTable).values({
    sessionToken: tokenHash,
    userId,
    expires,
  });

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) {
    await db.delete(sessionTable).where(eq(sessionTable.sessionToken, hashToken(token)));
  }
  jar.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export type SessionUser = {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  status: "PENDING" | "ACTIVE" | "DISABLED";
  provider: "CREDENTIALS" | "GOOGLE";
  imageUrl: string | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenHash = hashToken(token);
  const rows = await db
    .select({
      id: userTable.id,
      organizationId: userTable.organizationId,
      name: userTable.name,
      email: userTable.email,
      role: userTable.role,
      status: userTable.status,
      provider: userTable.provider,
      imageUrl: userTable.imageUrl,
      expires: sessionTable.expires,
    })
    .from(sessionTable)
    .innerJoin(userTable, eq(sessionTable.userId, userTable.id))
    .where(and(eq(sessionTable.sessionToken, tokenHash), gt(sessionTable.expires, new Date())))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  if (row.status !== "ACTIVE") return null;

  return {
    id: row.id,
    organizationId: row.organizationId,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    provider: row.provider,
    imageUrl: row.imageUrl,
  };
}
