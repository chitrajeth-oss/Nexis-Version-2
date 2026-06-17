import { redirect } from "next/navigation";

import { leadContactThreadPath } from "@/lib/nexis/lead-routes";
import { loadNexisLeadsForDashboard } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

/** Sidebar entry — opens the most recent lead thread detail view. */
export default async function DetailEmailPage() {
  const load = await loadNexisLeadsForDashboard();
  const first = load.leads[0];
  if (!first) {
    redirect("/inbox");
  }
  redirect(leadContactThreadPath(first));
}
