import type { Metadata } from "next";

import { NexisContactsWorkspace } from "@/components/nexis/nexis-contacts-workspace";
import { loadNexisLeadsForDashboard } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leads",
  description: "Lead profiles, metadata, and activity.",
};

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const sp = await searchParams;
  const load = await loadNexisLeadsForDashboard();
  const initialLeadId = sp.id ?? load.leads[0]?.id ?? null;

  return (
    <div className="nexis-main-tint">
      <div className="nexis-page-head" style={{ marginBottom: 16 }}>
        <h2>Leads (Contacts)</h2>
        <p className="muted" style={{ margin: 0 }}>
          Profile, contact info, and Gmail activity.
        </p>
      </div>
      <NexisContactsWorkspace leads={load.leads} initialLeadId={initialLeadId} />
    </div>
  );
}
