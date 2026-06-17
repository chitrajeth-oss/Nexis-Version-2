import { randomUUID } from "node:crypto";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { GMAIL_OAUTH_SCOPE_STRING } from "@/lib/gmail/scopes";
import { signGmailOAuthState } from "@/lib/gmail/oauth-state";

export const runtime = "nodejs";

const OWNER_COOKIE = "nexis_owner_id";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

const ownerCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 400,
};

export async function GET() {
  try {
    const appUrl = requireEnv("NEXT_PUBLIC_APP_URL").replace(/\/$/, "");
    const clientId = requireEnv("GOOGLE_CLIENT_ID");
    const stateSecret = requireEnv("GMAIL_OAUTH_STATE_SECRET");

    const jar = await cookies();
    let ownerId = jar.get(OWNER_COOKIE)?.value;
    const createdOwner = !ownerId;
    if (!ownerId) {
      ownerId = randomUUID();
    }

    const state = signGmailOAuthState(
      { ownerId, exp: Date.now() + 10 * 60 * 1000 },
      stateSecret,
    );

    const redirectUri = `${appUrl}/api/gmail/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: GMAIL_OAUTH_SCOPE_STRING,
      access_type: "offline",
      prompt: "consent",
      state,
    });

    const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
    if (createdOwner) {
      res.cookies.set(OWNER_COOKIE, ownerId, ownerCookieOptions);
    }
    return res;
  } catch (e) {
    const message = e instanceof Error ? e.message : "Connect failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
