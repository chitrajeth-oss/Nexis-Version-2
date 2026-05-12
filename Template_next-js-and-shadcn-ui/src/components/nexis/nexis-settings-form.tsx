"use client";

import { useState } from "react";

export function NexisSettingsForm() {
  const [gmailMock, setGmailMock] = useState(true);
  const [smsMock, setSmsMock] = useState(true);
  const [waMock, setWaMock] = useState(true);
  const [template, setTemplate] = useState(
    "Hi {{name}},\n\nThanks for reaching out about {{topic}}. I’ll pull the latest details and follow up shortly.\n\n— {{agent}}",
  );

  return (
    <div className="nexis-panel">
      <div className="nexis-page-head">
        <h2>Settings</h2>
        <p className="muted">V1: channel mocks and default reply template (local only, not persisted).</p>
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
