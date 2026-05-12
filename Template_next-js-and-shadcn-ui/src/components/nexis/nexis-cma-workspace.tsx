import Link from "next/link";

import type { CmaWorkspaceModel } from "@/data/cma-workspace";
import { formatCmaPrice } from "@/data/cma-workspace";

function fmtDate(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function NexisCmaWorkspace({
  model,
  subjectNote,
}: {
  model: CmaWorkspaceModel;
  /** Optional subject from query (legacy deep links) */
  subjectNote?: string;
}) {
  const { adjusted, snippet, table } = model;

  return (
    <div className="nexis-cma-page">
      <header className="nexis-cma-hero">
        <div className="nexis-cma-hero-top">
          <div className="nexis-cma-hero-titles">
            <div className="nexis-cma-title-row">
              <h1 className="nexis-cma-title">CMA workspace</h1>
              <span className="nexis-cma-pill">Mock comps</span>
            </div>
            <p className="nexis-cma-property-line">{model.propertyLine}</p>
            <p className="nexis-cma-client-line muted">{model.clientLine}</p>
            {subjectNote ? (
              <p className="nexis-cma-subject-note muted" style={{ marginTop: 6 }}>
                Subject context: {subjectNote}
              </p>
            ) : null}
          </div>
          <div className="nexis-cma-hero-actions">
            <button type="button" className="nexis-cma-btn-ink" title="V1 placeholder">
              Property interested
            </button>
            <Link href={`/lead/${model.backLeadId}`} className="nexis-cma-link-back">
              Back to conversation
            </Link>
          </div>
        </div>
      </header>

      <div className="nexis-cma-two-col">
        <section className="nexis-cma-card">
          <div className="nexis-cma-card-head">
            <h2 className="nexis-cma-card-title">{adjusted.title}</h2>
            <p className="nexis-cma-card-sub muted">{adjusted.sub}</p>
          </div>
          <p className="nexis-cma-band">{adjusted.band}</p>
          <p className="nexis-cma-card-body muted">{adjusted.body}</p>
          <p className="nexis-cma-card-footer muted">{adjusted.footer}</p>
        </section>

        <section className="nexis-cma-card">
          <div className="nexis-cma-card-head">
            <h2 className="nexis-cma-card-title">{snippet.title}</h2>
            <p className="nexis-cma-card-sub muted">{snippet.sub}</p>
          </div>
          <div className="nexis-cma-snippet-box">
            <div className="nexis-cma-snippet-box-title">{snippet.boxTitle}</div>
            <ul className="nexis-cma-snippet-list">
              {snippet.bullets.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="nexis-cma-table-card">
        <div className="nexis-cma-card-head nexis-cma-table-card-head">
          <h2 className="nexis-cma-card-title">{table.title}</h2>
          <p className="nexis-cma-card-sub muted">{table.sub}</p>
        </div>
        <div className="nexis-cma-table-wrap">
          <table className="nexis-cma-table">
            <thead>
              <tr>
                <th>Address</th>
                <th>Sold</th>
                <th>Beds / Bath</th>
                <th>Sq Ft</th>
                <th>Price</th>
                <th>Δ mi</th>
              </tr>
            </thead>
            <tbody>
              {table.closes.map((row) => (
                <tr key={row.id}>
                  <td>
                    <span className="nexis-cma-addr">{row.address}</span>
                    <span className="nexis-cma-addr-meta muted"> • {row.distanceLabel}</span>
                  </td>
                  <td>{fmtDate(row.soldDate)}</td>
                  <td>
                    {row.beds} / {row.baths}
                  </td>
                  <td>{row.sqft.toLocaleString("en-US")}</td>
                  <td className="nexis-cma-table-price">{formatCmaPrice(row.price)}</td>
                  <td>{row.deltaMi}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="nexis-cma-table-foot-label">
                  {table.averageLabel}
                </td>
                <td className="nexis-cma-table-price nexis-cma-table-foot-value">{formatCmaPrice(table.averagePrice)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="nexis-cma-table-toolbar">
          <button type="button" className="collapse-all" title="V1 placeholder">
            Export spreadsheet (mock)
          </button>
        </div>
      </section>
    </div>
  );
}
