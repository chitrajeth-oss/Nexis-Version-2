import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { markThreadReadForOwner } from "@/lib/nexis/mark-conversation-read";
import { NEXIS_OWNER_COOKIE } from "@/lib/nexis/nexis-leads-data";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const jar = await cookies();
    const ownerId = jar.get(NEXIS_OWNER_COOKIE)?.value;
    if (!ownerId) {
      return NextResponse.json({ ok: false, error: "not_authenticated" }, { status: 401 });
    }

    const body = (await request.json()) as { leadId?: string; gmailMessageId?: string | null };
    const leadId = body.leadId?.trim();
    if (!leadId) {
      return NextResponse.json({ ok: false, error: "lead_id_required" }, { status: 400 });
    }

    const marked = await markThreadReadForOwner(ownerId, leadId, body.gmailMessageId ?? null);
    revalidatePath("/inbox");
    revalidatePath(`/leads/${leadId}`);

    return NextResponse.json({ ok: true, marked });
  } catch (e) {
    const message = e instanceof Error ? e.message : "mark_thread_read_failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
