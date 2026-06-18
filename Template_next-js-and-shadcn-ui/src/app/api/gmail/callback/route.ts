import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  exchangeGoogleAuthCode,
  fetchGmailProfileEmailAddress,
  fetchGoogleUserInfo,
} from "@/lib/gmail/google-api";
import { GMAIL_OAUTH_SCOPE_STRING } from "@/lib/gmail/scopes";
import { verifyGmailOAuthState } from "@/lib/gmail/oauth-state";
import {
  getGmailConnection,
  saveGmailConnection,
} from "@/lib/nexis/gmail-connection-store";

export const runtime = "nodejs";

const OWNER_COOKIE = "nexis_owner_id";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

export async function GET(request: Request) {
  const appUrl = requireEnv("NEXT_PUBLIC_APP_URL").replace(/\/$/, "");
  const redirectFailure = (code: string) =>
    NextResponse.redirect(`${appUrl}/settings?gmail_error=${encodeURIComponent(code)}`);

  try {
    const url = new URL(request.url);
    const err = url.searchParams.get("error");
    if (err) {
      return redirectFailure(err);
    }
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    if (!code || !state) {
      return redirectFailure("missing_code_or_state");
    }

    const stateSecret = requireEnv("GMAIL_OAUTH_STATE_SECRET");
    const payload = verifyGmailOAuthState(state, stateSecret);

    const jar = await cookies();
    const cookieOwner = jar.get(OWNER_COOKIE)?.value;
    if (!cookieOwner || cookieOwner !== payload.ownerId) {
      return redirectFailure("owner_mismatch");
    }

    const clientId = requireEnv("GOOGLE_CLIENT_ID");
    const clientSecret = requireEnv("GOOGLE_CLIENT_SECRET");
    const redirectUri = `${appUrl}/api/gmail/callback`;

    const tokens = await exchangeGoogleAuthCode({
      code,
      clientId,
      clientSecret,
      redirectUri,
    });

    let googleEmail: string | null = null;
    let displayName: string | null = null;
    try {
      googleEmail = await fetchGmailProfileEmailAddress(tokens.access_token);
    } catch {
      googleEmail = null;
    }

    const userInfo = await fetchGoogleUserInfo(tokens.access_token);
    displayName = userInfo.name;
    if (!googleEmail) {
      googleEmail = userInfo.email;
    }

    const refreshToken = tokens.refresh_token;
    const existing = await getGmailConnection(payload.ownerId);
    if (!refreshToken && !existing.connection?.refresh_token) {
      return redirectFailure("missing_refresh_token");
    }

    const refreshToStore = refreshToken ?? existing.connection!.refresh_token;

    const tokenExpiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
    const now = new Date().toISOString();

    const backend = await saveGmailConnection(payload.ownerId, {
      google_email: googleEmail ?? existing.connection?.google_email ?? null,
      display_name: displayName ?? existing.connection?.display_name ?? null,
      refresh_token: refreshToStore,
      access_token: tokens.access_token,
      token_expires_at: tokenExpiresAt,
      scope: tokens.scope ?? GMAIL_OAUTH_SCOPE_STRING,
      updated_at: now,
    });

    const successParam = backend === "local" ? "connected_local" : "connected";
    return NextResponse.redirect(`${appUrl}/settings?gmail=${successParam}`);
  } catch (e) {
    const code = e instanceof Error ? e.message : "callback_failed";
    return redirectFailure(code.slice(0, 120));
  }
}
