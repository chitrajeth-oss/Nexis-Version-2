import Link from "next/link";

import { NexisLeadWorkspace } from "@/components/nexis/nexis-lead-workspace";
import { getLeadById, getPrioritizedLeads } from "@/data/leads";

export const dynamic = "force-dynamic";

export default function LeadPage() {
  const [first] = getPrioritizedLeads();
  const lead = first ?? getLeadById("1");
  if (!lead) {
    return (
      <div className="nexis-panel">
        <h2>No leads yet</h2>
        <p className="muted">Add or import a lead to open this workspace.</p>
        <Link href="/inbox" className="link-teal">
          Go to inbox
        </Link>
      </div>
    );
  }
  return <NexisLeadWorkspace lead={lead} />;
}
