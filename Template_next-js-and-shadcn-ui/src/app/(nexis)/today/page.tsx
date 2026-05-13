import Link from "next/link";
import { redirect } from "next/navigation";

import { NexisTodayDashboard } from "@/components/nexis/nexis-today-dashboard";
import { NexisTodayHub } from "@/components/nexis/nexis-today-hub";

function todayQueueHref(plain: boolean) {
  const p = new URLSearchParams();
  if (plain) p.set("cards", "plain");
  const q = p.toString();
  return q ? `/today?${q}` : "/today";
}

function todayHubHref(plain: boolean) {
  const p = new URLSearchParams();
  p.set("view", "hub");
  if (plain) p.set("cards", "plain");
  return `/today?${p.toString()}`;
}

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; cards?: string }>;
}) {
  const sp = await searchParams;
  if (sp.view === "classic") {
    const p = new URLSearchParams();
    if (sp.cards === "plain") p.set("cards", "plain");
    const q = p.toString();
    redirect(q ? `/today?${q}` : "/today");
  }

  const hub = sp.view === "hub";
  const queueCardsPlain = sp.cards === "plain";

  return (
    <div>
      <div className="nexis-filter-row" style={{ marginBottom: 12 }}>
        <span className="muted" style={{ marginRight: 8 }}>
          Today layout:
        </span>
        <Link href={todayQueueHref(queueCardsPlain)} className={`nexis-filter-link${!hub ? " active" : ""}`}>
          Queue dashboard
        </Link>
        <Link href={todayHubHref(queueCardsPlain)} className={`nexis-filter-link${hub ? " active" : ""}`}>
          Activity hub
        </Link>
      </div>

      {!hub && (
        <div className="nexis-filter-row" style={{ marginBottom: 12 }}>
          <span className="muted" style={{ marginRight: 8 }}>
            Queue cards:
          </span>
          <Link href="/today" className={`nexis-filter-link${!queueCardsPlain ? " active" : ""}`}>
            Tinted
          </Link>
          <Link href="/today?cards=plain" className={`nexis-filter-link${queueCardsPlain ? " active" : ""}`}>
            Plain white
          </Link>
        </div>
      )}

      {hub ? <NexisTodayHub /> : <NexisTodayDashboard queueCardsPlain={queueCardsPlain} />}
    </div>
  );
}
