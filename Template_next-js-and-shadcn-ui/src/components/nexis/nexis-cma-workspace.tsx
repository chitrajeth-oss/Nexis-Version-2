"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import type { CmaWorkspaceModel } from "@/data/cma-workspace";
import { formatCmaPrice } from "@/data/cma-workspace";
import { NexisV1PreviewSurface } from "@/components/nexis/nexis-v1-preview-surface";
import { writeNexisPreferences } from "@/lib/nexis-preferences";
import type { NexisPreferences } from "@/lib/nexis-preferences";
import { leadDetailPath } from "@/lib/nexis/lead-routes";

function fmtDate(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

type CmaShellMode = NonNullable<NexisPreferences["cmaShell"]>;

function shellFromSearchParams(sp: URLSearchParams): CmaShellMode {
  const shell = sp.get("shell");
  if (shell === "classic") return "classic";
  if (shell === "blue") return "blue";
  return "premium";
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
  const router = useRouter();
  const sp = useSearchParams();
  const mode = useMemo(() => shellFromSearchParams(sp), [sp]);

  const setMode = useCallback(
    (next: CmaShellMode) => {
      const p = new URLSearchParams(sp.toString());
      if (next === "premium") p.delete("shell");
      else p.set("shell", next === "classic" ? "classic" : "blue");
      writeNexisPreferences({ cmaShell: next });
      const q = p.toString();
      router.replace(q ? `/comps?${q}` : "/comps", { scroll: false });
    },
    [router, sp],
  );

  const tinted = mode !== "classic";
  const pageClass =
    mode === "premium"
      ? "nexis-cma-page nexis-cma-page--premium"
      : mode === "blue"
        ? "nexis-cma-page nexis-cma-page--blue"
        : "nexis-cma-page";

  const cardTintLeft =
    mode === "premium" ? " nexis-cma-card--tint-warm" : mode === "blue" ? " nexis-cma-card--tint-blue" : "";
  const cardTintRight =
    mode === "premium" ? " nexis-cma-card--tint-cool" : mode === "blue" ? " nexis-cma-card--tint-blue" : "";

  return (
    <NexisV1PreviewSurface className={pageClass}>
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
          <div className="nexis-cma-hero-toolbar">
            <div className="nexis-cma-style-toggle" role="group" aria-label="CMA layout style">
              <span className="nexis-cma-style-toggle-label">Style</span>
              <button
                type="button"
                className={`nexis-cma-style-opt${mode === "classic" ? " active" : ""}`}
                aria-pressed={mode === "classic"}
                onClick={() => setMode("classic")}
              >
                A · Classic
              </button>
              <button
                type="button"
                className={`nexis-cma-style-opt${mode === "premium" ? " active" : ""}`}
                aria-pressed={mode === "premium"}
                onClick={() => setMode("premium")}
              >
                B · Tinted
              </button>
              <button
                type="button"
                className={`nexis-cma-style-opt${mode === "blue" ? " active" : ""}`}
                aria-pressed={mode === "blue"}
                onClick={() => setMode("blue")}
              >
                C · Blue
              </button>
            </div>
            <div className="nexis-cma-hero-actions">
              <button type="button" className="nexis-cma-btn-ink" title="V1 placeholder">
                Property interested
              </button>
              <Link href={leadDetailPath(model.backLeadId)} className="nexis-cma-link-back">
                Back to the conversation
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="nexis-cma-two-col">
        <section className={`nexis-cma-card${cardTintLeft}`}>
          <div className="nexis-cma-card-head">
            <h2 className="nexis-cma-card-title">{adjusted.title}</h2>
            <p className="nexis-cma-card-sub muted">{adjusted.sub}</p>
          </div>
          <p className="nexis-cma-band">{adjusted.band}</p>
          <p className="nexis-cma-card-body muted">{adjusted.body}</p>
          <p className="nexis-cma-card-footer muted">{adjusted.footer}</p>
        </section>

        <section className={`nexis-cma-card${cardTintRight}`}>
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

      <section className={`nexis-cma-table-card${tinted ? " nexis-cma-table-card--elevated" : ""}`}>
        <div className="nexis-cma-card-head nexis-cma-table-card-head">
          <div className="nexis-cma-table-card-head-row">
            <h2 className="nexis-cma-card-title nexis-cma-table-card-title">{table.title}</h2>
            <button type="button" className="nexis-cma-export-btn" title="V1 placeholder">
              Export
            </button>
          </div>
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
              <tr className="nexis-cma-table-foot-row">
                <td colSpan={4} className="nexis-cma-table-foot-label">
                  {table.averageLabel}
                </td>
                <td className="nexis-cma-table-price nexis-cma-table-foot-value">{formatCmaPrice(table.averagePrice)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </NexisV1PreviewSurface>
  );
}
