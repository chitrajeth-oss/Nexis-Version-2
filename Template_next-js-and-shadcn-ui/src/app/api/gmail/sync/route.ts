import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ensureFreshAccessToken, syncGmailLeadMessages, syncGmailLeadMessagesLocal } from "@/lib/gmail/gmail-sync";
import { checkSupabaseReachable, getGmailConnection } from "@/lib/nexis/gmail-connection-store";
import { allowLocalLeadsStore } from "@/lib/nexis/local-leads-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const OWNER_COOKIE = "nexis_owner_id";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

export async function POST() {
  try {
    const jar = await cookies();
    const ownerId = jar.get(OWNER_COOKIE)?.value;
    if (!ownerId) {
      return NextResponse.json({ error: "Not linked: open Settings and start Gmail connect from this browser." }, { status: 401 });
    }

    const { connection, backend } = await getGmailConnection(ownerId);

    if (!connection?.refresh_token) {
      return NextResponse.json({ error: "Gmail is not connected for this profile." }, { status: 400 });
    }

    const clientId = requireEnv("GOOGLE_CLIENT_ID");
    const clientSecret = requireEnv("GOOGLE_CLIENT_SECRET");

    const accessToken = await ensureFreshAccessToken({
      ownerId,
      connectionRow: connection,
      googleClientId: clientId,
      googleClientSecret: clientSecret,
    });

    const reachable = await checkSupabaseReachable();
    const useLocalStore = backend === "local" || (!reachable.ok && allowLocalLeadsStore());

    if (useLocalStore) {
      const result = await syncGmailLeadMessagesLocal({
        ownerId,
        accessToken,
        googleEmail: connection.google_email,
      });
      return NextResponse.json({ ok: true, storageBackend: "local", ...result });
    }

    const supabase = createServerSupabaseClient();

    const result = await syncGmailLeadMessages({
      supabase,
      ownerId,
      accessToken,
      googleEmail: connection.google_email,
      refreshToken: connection.refresh_token,
      googleClientId: clientId,
      googleClientSecret: clientSecret,
    });

    return NextResponse.json({ ok: true, storageBackend: "supabase", ...result });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Sync failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
