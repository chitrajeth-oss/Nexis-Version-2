"use client";

import { useEffect, useState } from "react";

import { NexisWordmarkLogo } from "@/components/nexis/nexis-brand-logo";
import {
  isClassicBrandLogo,
  notifyNexisPreferencesChanged,
  writeNexisPreferences,
} from "@/lib/nexis-preferences";

export function NexisSettingsForm() {
  const [brandLogo, setBrandLogo] = useState<"classic" | "wordmark">(() =>
    typeof window !== "undefined" && isClassicBrandLogo() ? "classic" : "wordmark",
  );
  const [gmailMock, setGmailMock] = useState(true);
  const [smsMock, setSmsMock] = useState(true);
  const [waMock, setWaMock] = useState(true);
  const [template, setTemplate] = useState(
    "Hi {{name}},\n\nThanks for reaching out about {{topic}}. I’ll pull the latest details and follow up shortly.\n\n— {{agent}}",
  );

  useEffect(() => {
    setBrandLogo(isClassicBrandLogo() ? "classic" : "wordmark");
  }, []);

  function applyBrandLogo(next: "classic" | "wordmark") {
    setBrandLogo(next);
    writeNexisPreferences({ brandLogo: next });
    notifyNexisPreferencesChanged();
  }

  return (
    <div className="nexis-panel">
      <div className="nexis-page-head">
        <h2>Settings</h2>
        <p className="muted">V1: logo choice persists locally; channel mocks and template below are session-only.</p>
      </div>

      <div className="nexis-settings-group">
        <h3>Brand & logo</h3>
        <p className="muted" style={{ marginBottom: 8 }}>
          Sidebar home link — saved in this browser (<code>localStorage</code>). The stylized Nexis wordmark (original mark +
          “Nexis” with orange accent on <strong>x</strong>) is the default; choose Classic for plain “Nexis” text.
        </p>
        <div className="fields">
          <label className="nexis-toggle-row">
            <span>Original mark + Nexis (accent on x) — default</span>
            <input
              className="nexis-check"
              type="radio"
              name="nexis-brand-logo"
              checked={brandLogo === "wordmark"}
              onChange={() => applyBrandLogo("wordmark")}
            />
          </label>
          <label className="nexis-toggle-row">
            <span>Classic — plain “Nexis” (no accent on x)</span>
            <input
              className="nexis-check"
              type="radio"
              name="nexis-brand-logo"
              checked={brandLogo === "classic"}
              onChange={() => applyBrandLogo("classic")}
            />
          </label>
        </div>
        <div className="nexis-settings-brand-preview">
          <div className="nexis-settings-brand-preview-label">Sidebar (horizontal)</div>
          <NexisWordmarkLogo layout="horizontal" />
        </div>
        <div className="nexis-settings-brand-preview">
          <div className="nexis-settings-brand-preview-label">Stacked (headers, splash)</div>
          <NexisWordmarkLogo layout="stacked" />
        </div>
      </div>

      <div className="nexis-settings-group">
        <h3>Channel mocks</h3>
        <p className="muted" style={{ marginBottom: 8 }}>
          Simulated integrations — no OAuth or external calls in V1.
        </p>
        <div className="fields">
          <label className="nexis-toggle-row">
            <span>Gmail (mock inbox)</span>
            <input className="nexis-check" type="checkbox" checked={gmailMock} onChange={(e) => setGmailMock(e.target.checked)} />
          </label>
          <label className="nexis-toggle-row">
            <span>SMS (mock)</span>
            <input className="nexis-check" type="checkbox" checked={smsMock} onChange={(e) => setSmsMock(e.target.checked)} />
          </label>
          <label className="nexis-toggle-row">
            <span>WhatsApp (mock)</span>
            <input className="nexis-check" type="checkbox" checked={waMock} onChange={(e) => setWaMock(e.target.checked)} />
          </label>
        </div>
      </div>

      <div className="nexis-settings-group">
        <h3>Default reply template</h3>
        <p className="muted" style={{ marginBottom: 8 }}>
          Used as a starting point for AI drafts (manual copy/send only in V1).
        </p>
        <div className="activity-search" style={{ height: "auto", alignItems: "stretch" }}>
          <textarea value={template} onChange={(e) => setTemplate(e.target.value)} rows={6} aria-label="Default template" />
        </div>
      </div>
    </div>
  );
}
