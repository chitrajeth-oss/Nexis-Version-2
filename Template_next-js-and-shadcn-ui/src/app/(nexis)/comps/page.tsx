import Link from "next/link";

import { MOCK_COMPS } from "@/data/leads";

export default async function CompsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const sp = await searchParams;
  const subject = sp.subject ? decodeURIComponent(sp.subject) : "Selected property";

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  return (
    <div>
      <div className="nexis-page-head">
        <h2>Comps / CMA</h2>
        <p>Mock MLS comparables and pricing context for {subject}.</p>
      </div>

      <div className="nexis-panel" style={{ marginBottom: 14 }}>
        <div style={{ fontWeight: 700, color: "var(--text-slate)", marginBottom: 6 }}>Subject</div>
        <p className="muted" style={{ marginBottom: 12 }}>
          Activated from property markers or lead thread (V1 demo).
        </p>
        <Link href="/today" className="link-teal">
          ← Back to Today
        </Link>
      </div>

      <div className="nexis-panel">
        <div style={{ fontWeight: 700, color: "var(--text-slate)", marginBottom: 10 }}>Comparable sales (mock)</div>
        <table className="nexis-table">
          <thead>
            <tr>
              <th>Address</th>
              <th>Beds</th>
              <th>Baths</th>
              <th>Sq ft</th>
              <th>List</th>
              <th>Sold</th>
              <th>DOM</th>
              <th>Mi</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_COMPS.map((c) => (
              <tr key={c.id}>
                <td>{c.address}</td>
                <td>{c.beds}</td>
                <td>{c.baths}</td>
                <td>{c.sqft.toLocaleString()}</td>
                <td>{fmt(c.listPrice)}</td>
                <td>{c.soldPrice ? fmt(c.soldPrice) : "—"}</td>
                <td>{c.dom}</td>
                <td>{c.distanceMi}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: 12 }}>
          Pricing rationale: cluster centers around {fmt(700000)} for similar bed/bath mix; adjust for condition and
          updates (V1 static copy).
        </p>
        <button type="button" className="collapse-all" style={{ marginTop: 12 }} title="V1 placeholder">
          Export PDF (mock)
        </button>
      </div>
    </div>
  );
}
