import { notFound } from "next/navigation";
import { Suspense } from "react";

import { NexisLeadEmailDetail } from "@/components/nexis/nexis-lead-email-detail";
import { resolveEmailMessage } from "@/lib/nexis/email-message-view";
import { resolveLeadGmailContext } from "@/lib/nexis/lead-gmail-context";
import { resolveNexisLeadById } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ leadId: string; messageId: string }>;
}

export default async function NexisLeadEmailDetailPage({ params }: PageProps) {
  const { leadId, messageId } = await params;
  const [lead, gmailContext] = await Promise.all([
    resolveNexisLeadById(leadId),
    resolveLeadGmailContext(leadId),
  ]);

  if (!lead) {
    notFound();
  }

  const message = resolveEmailMessage(lead, messageId);
  if (!message) {
    notFound();
  }

  return (
    <Suspense fallback={<div className="nexis-main-tint muted" style={{ padding: 16 }}>Loading…</div>}>
      <NexisLeadEmailDetail lead={lead} message={message} gmailContext={gmailContext} />
    </Suspense>
  );
}
