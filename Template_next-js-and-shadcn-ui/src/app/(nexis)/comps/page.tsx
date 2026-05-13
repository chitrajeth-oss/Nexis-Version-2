import { Suspense } from "react";

import { NexisCmaWorkspace } from "@/components/nexis/nexis-cma-workspace";
import { getCmaWorkspace } from "@/data/cma-workspace";

export default async function CompsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; workspace?: string }>;
}) {
  const sp = await searchParams;
  const model = getCmaWorkspace(sp.workspace ?? undefined);
  const subjectNote = sp.subject ? decodeURIComponent(sp.subject) : undefined;

  return (
    <Suspense fallback={<div className="nexis-cma-page" style={{ minHeight: 120 }} aria-hidden />}>
      <NexisCmaWorkspace model={model} subjectNote={subjectNote} />
    </Suspense>
  );
}
