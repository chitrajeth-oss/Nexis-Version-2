import { notFound } from "next/navigation";
import { Suspense } from "react";

import { NexisLeadWorkspace } from "@/components/nexis/nexis-lead-workspace";
import { resolveLeadGmailContext } from "@/lib/nexis/lead-gmail-context";
import { loadNexisLeadsForDashboard, resolveNexisLeadById } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ leadId: string }>;
}

export default async function NexisLeadDetailPage({ params }: PageProps) {
  const { leadId } = await params;
  const [lead, load, gmailContext] = await Promise.all([
    resolveNexisLeadById(leadId),
    loadNexisLeadsForDashboard(),
    resolveLeadGmailContext(leadId),
  ]);
  const roster = load.leads;
  if (!lead) {
    notFound();
  }
  return (
    <Suspense fallback={<div className="nexis-main-tint muted" style={{ padding: 16 }}>Loading…</div>}>
      <NexisLeadWorkspace lead={lead} rosterLeads={roster} gmailContext={gmailContext} />
    </Suspense>
  );
}
