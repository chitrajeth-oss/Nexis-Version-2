import { redirect } from "next/navigation";

import { leadDetailPath } from "@/lib/nexis/lead-routes";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

/** Legacy `/lead/:id` → canonical `/leads/:leadId`. */
export default async function LegacyLeadDetailRedirect({ params }: PageProps) {
  const { id } = await params;
  redirect(leadDetailPath(id));
}
