import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { hasGmailSendScope } from "@/lib/gmail/scopes";
import { getGmailConnection } from "@/lib/nexis/gmail-connection-store";

export const runtime = "nodejs";

const OWNER_COOKIE = "nexis_owner_id";

export async function GET() {
  try {
    const jar = await cookies();
    const ownerId = jar.get(OWNER_COOKIE)?.value;
    if (!ownerId) {
      return NextResponse.json({
        connected: false,
        googleEmail: null as string | null,
        sendEnabled: false,
        storageBackend: null as string | null,
      });
    }

    const { connection, backend } = await getGmailConnection(ownerId);

    if (!connection?.refresh_token) {
      return NextResponse.json({
        connected: false,
        googleEmail: null as string | null,
        sendEnabled: false,
        storageBackend: backend,
      });
    }

    return NextResponse.json({
      connected: true,
      googleEmail: connection.google_email,
      sendEnabled: hasGmailSendScope(connection.scope),
      storageBackend: backend,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "status_failed";
    return NextResponse.json(
      { error: message, connected: false, googleEmail: null, sendEnabled: false, storageBackend: null },
      { status: 500 },
    );
  }
}
