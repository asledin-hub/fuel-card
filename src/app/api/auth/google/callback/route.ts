import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { account, user } from "../../../../../../drizzle/schema";
import { createSession } from "@/server/auth/session";

type GoogleTokenResponse = {
  access_token?: string;
  id_token?: string;
  error?: string;
};

type GoogleUserInfo = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

function safeAppUrl() {
  return process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

function fail(code: string) {
  return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(code)}`, safeAppUrl()));
}

export async function GET(req: NextRequest) {
  const clientId = process.env.AUTH_GOOGLE_ID;
  const clientSecret = process.env.AUTH_GOOGLE_SECRET;
  const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (!clientId || !clientSecret || !appUrl) return fail("google_not_configured");

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  if (oauthError) return fail("google_denied");
  if (!code || !state) return fail("google_invalid");

  const jar = await cookies();
  const expectedState = jar.get("gc_state")?.value;
  const verifier = jar.get("gc_verifier")?.value;
  jar.delete("gc_state");
  jar.delete("gc_verifier");

  if (!expectedState || !verifier || state !== expectedState) return fail("google_invalid");

  const redirectUri = `${appUrl}/api/auth/google/callback`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });

  const token = (await tokenRes.json()) as GoogleTokenResponse;
  if (!tokenRes.ok || !token.access_token) return fail("google_failed");

  const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  if (!profileRes.ok) return fail("google_failed");
  const profile = (await profileRes.json()) as GoogleUserInfo;

  const email = profile.email?.trim().toLowerCase();
  if (!email || !profile.sub) return fail("google_failed");

  const [found] = await db.select().from(user).where(eq(user.email, email)).limit(1);
  if (!found) return fail("err_google_not_authorized");
  if (found.status === "DISABLED") return fail("err_disabled");
  if (found.status === "PENDING") return fail("err_pending_approval");

  // Link/update google account record.
  const [existingAccount] = await db
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.provider, "google"), eq(account.providerAccountId, profile.sub)))
    .limit(1);

  if (!existingAccount) {
    await db.insert(account).values({
      userId: found.id,
      type: "oauth",
      provider: "google",
      providerAccountId: profile.sub,
      access_token: token.access_token ?? null,
    });
  }

  await db
    .update(user)
    .set({
      provider: "GOOGLE",
      imageUrl: profile.picture ?? found.imageUrl,
      name: found.name || profile.name || found.name,
    })
    .where(eq(user.id, found.id));

  await createSession(found.id);
  return NextResponse.redirect(new URL("/dashboard", appUrl));
}
