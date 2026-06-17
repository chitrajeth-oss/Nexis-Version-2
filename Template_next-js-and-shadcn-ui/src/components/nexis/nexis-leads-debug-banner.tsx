import type { NexisLeadsLoadResult } from "@/lib/nexis/nexis-leads-data";

type Props = {
  load: NexisLeadsLoadResult;
};

/** Temporary diagnostics — remove when Supabase leads display is confirmed. */
export function NexisLeadsDebugBanner({ load }: Props) {
  return (
    <div
      className="nexis-settings-group"
      style={{ marginBottom: 12, padding: "10px 12px", background: "#f8f9fb", border: "1px solid var(--border-input)" }}
    >
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: "var(--text-slate)" }}>Lead data debug</div>
      <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.6 }}>
        <li>
          <strong>owner_id:</strong> {load.ownerId ?? "(no cookie — connect Gmail in Settings)"}
        </li>
        <li>
          <strong>Supabase leads (total):</strong> {load.supabaseLeadCount}
        </li>
        <li>
          <strong>Eligible for dashboard:</strong> {load.eligibleLeadCount}
        </li>
        <li>
          <strong>Mock fallback:</strong> {load.usingMockFallback ? "yes" : "no"}
        </li>
        <li>
          <strong>Gmail connected:</strong> {load.gmailConnected ? "yes" : "no"}
        </li>
        {load.loadError ? (
          <li>
            <strong>Load error:</strong> {load.loadError}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
