import { notFound } from "next/navigation";

import { NexisLeadWorkspace } from "@/components/nexis/nexis-lead-workspace";
import { getLeadById } from "@/data/leads";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function NexisLeadPage({ params }: PageProps) {
  const { id } = await params;
  const lead = getLeadById(id);
  if (!lead) {
    notFound();
  }
  return <NexisLeadWorkspace lead={lead} />;
}
