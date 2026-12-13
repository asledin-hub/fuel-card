import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";

function base64url(buf: Buffer) {
  return buf.toString("base64url");
}

function getAppUrl() {
  return process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
}

export async function GET() {
  const clientId = process.env.AUTH_GOOGLE_ID;
  const appUrl = getAppUrl();
  if (!clientId || !appUrl) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", appUrl || "http://localhost:3000"));
  }

  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  const state = base64url(randomBytes(16));

  const jar = await cookies();
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60,
  };
  jar.set("gc_state", state, opts);
  jar.set("gc_verifier", verifier, opts);

  const redirectUri = `${appUrl}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}
