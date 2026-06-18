import { NextResponse } from "next/server";

import { generateAiEmailDraft, type AiDraftInput } from "@/lib/nexis/ai-email-draft";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: Partial<AiDraftInput>;
  try {
    body = (await request.json()) as Partial<AiDraftInput>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const leadName = body.leadName?.trim();
  const inboundBody = body.inboundBody?.trim() ?? "";
  const subject = body.subject?.trim() ?? "(no subject)";

  if (!leadName) {
    return NextResponse.json({ error: "leadName is required." }, { status: 400 });
  }
  if (!inboundBody) {
    return NextResponse.json({ error: "inboundBody is required." }, { status: 400 });
  }

  const result = await generateAiEmailDraft({
    leadName,
    propertyInterest: body.propertyInterest ?? null,
    stage: body.stage ?? null,
    subject,
    inboundBody,
    agentTemplate: body.agentTemplate ?? null,
  });

  return NextResponse.json({
    draft: result.draft,
    source: result.source,
  });
}
