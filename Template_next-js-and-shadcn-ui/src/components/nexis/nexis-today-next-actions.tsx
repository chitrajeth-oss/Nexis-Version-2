"use client";

import Link from "next/link";
import { useState } from "react";

export type NextActionLine = {
  id: string;
  title: string;
  sub: string;
  href: string;
};

export function NexisTodayNextActions({ priorityItems, aiItems }: { priorityItems: NextActionLine[]; aiItems: NextActionLine[] }) {
  const [tab, setTab] = useState<"priority" | "ai">("priority");
  const rows = tab === "priority" ? priorityItems : aiItems;

  return (
    <div className="related nexis-today-next-wrap">
      <div className="section open">
        <div className="section-h-row">
          <span className="section-toggle" style={{ cursor: "default" }}>
            Next actions
          </span>
        </div>
        <div className="section-body">
          <p className="related-blurb">Suggested follow-ups from thread priority (V1 mock).</p>
          {rows.map((row) => (
            <div key={row.id} className="nexis-next-action-line">
              <div className="nexis-next-action-title">{row.title}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                {row.sub}
              </div>
              <div style={{ marginTop: 8 }}>
                <Link href={row.href} className="link-teal" style={{ fontSize: 12 }}>
                  Open lead →
                </Link>
              </div>
            </div>
          ))}
          {!rows.length && <p className="muted" style={{ margin: 0 }}>Nothing to show.</p>}
        </div>
      </div>
      <div className="subtabs nexis-today-next-tabs" role="tablist">
        <button type="button" className={`subtab${tab === "priority" ? " active" : ""}`} onClick={() => setTab("priority")}>
          Priority
        </button>
        <button type="button" className={`subtab${tab === "ai" ? " active" : ""}`} onClick={() => setTab("ai")}>
          AI summary
        </button>
      </div>
    </div>
  );
}
