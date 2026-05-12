import { notFound } from "next/navigation";

import { NexisLeadDetailView } from "@/components/nexis/nexis-lead-detail-view";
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
  return <NexisLeadDetailView lead={lead} />;
}
