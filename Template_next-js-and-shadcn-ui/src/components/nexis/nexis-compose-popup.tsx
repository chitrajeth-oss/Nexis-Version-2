"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Lead } from "@/data/leads";
import { readReplyTemplate } from "@/lib/nexis/reply-template";

function agentNameFromEmail(email: string | null): string {
  if (!email?.includes("@")) {
    return "Agent";
  }
  const local = email.split("@")[0]?.trim();
  if (!local) {
    return "Agent";
  }
  const parts = local.split(/[._-]+/).filter((part) => part.length > 0);
  if (!parts.length) {
    return "Agent";
  }
  return parts.map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join(" ");
}

function buildSignature(agentName: string, agentEmail: string): string {
  const lines = ["--", "Best,", agentName];
  if (agentEmail) {
    lines.push(agentEmail);
  }
  return lines.join("\n");
}

function defaultBody(lead: Lead, signature: string): string {
  const first = lead.name.trim().split(/\s+/)[0] || "there";
  return `Hi ${first},\n\n\n${signature}`;
}

function draftStorageKey(leadId: string): string {
  return `nexis-new-email-draft-${leadId}`;
}

function IconSparkle() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M12 3l1.2 4.2L17.5 8.5 13.2 9.7 12 14l-1.2-4.3L6.5 8.5l4.3-1.3L12 3z" strokeLinejoin="round" />
      <path d="M5 16l.7 2.3L8 19l-2.3.7L5 22l-.7-2.3L2 19l2.3-.7L5 16z" strokeLinejoin="round" />
    </svg>
  );
}

function IconLink() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M10 13a5 5 0 007.07 0l2.83-2.83a5 5 0 00-7.07-7.07l-1.41 1.41" strokeLinecap="round" />
      <path d="M14 11a5 5 0 00-7.07 0L4.1 13.83a5 5 0 007.07 7.07L12.58 19.5" strokeLinecap="round" />
    </svg>
  );
}

function IconAttach() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function NexisComposePopup({
  lead,
  open,
  onClose,
}: {
  lead: Lead;
  open: boolean;
  onClose: () => void;
}) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [agentEmail, setAgentEmail] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const agentName = agentNameFromEmail(agentEmail);
  const signature = buildSignature(agentName, agentEmail);
  const draftKey = draftStorageKey(lead.id);

  useEffect(() => {
    if (!open) {
      return;
    }
    void (async () => {
      try {
        const res = await fetch("/api/gmail/status", { credentials: "include" });
        const json = (await res.json()) as { googleEmail?: string | null };
        setAgentEmail(json.googleEmail?.trim() ?? "");
      } catch {
        setAgentEmail("");
      }
    })();
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === "undefined") {
      return;
    }

    const saved = window.localStorage.getItem(draftKey);
    const fallbackBody = defaultBody(lead, buildSignature(agentNameFromEmail(agentEmail), agentEmail));

    if (saved) {
      try {
        const parsed = JSON.parse(saved) as { subject?: string; body?: string };
        setSubject(parsed.subject ?? "");
        setBody(parsed.body ?? fallbackBody);
      } catch {
        setSubject("");
        setBody(saved);
      }
    } else {
      setSubject("");
      setBody(fallbackBody);
    }

    setAiPrompt("");
    setStatus(null);
    setMinimized(false);
    setExpanded(false);
    window.setTimeout(() => bodyRef.current?.focus(), 120);
  }, [agentEmail, draftKey, lead, open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  const saveDraft = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(draftKey, JSON.stringify({ subject, body }));
    }
    setStatus("Draft saved on this device.");
  }, [body, draftKey, subject]);

  const discardDraft = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(draftKey);
    }
    onClose();
  }, [draftKey, onClose]);

  const sendEmail = useCallback(() => {
    const params = new URLSearchParams();
    if (subject.trim()) {
      params.set("subject", subject);
    }
    if (body.trim()) {
      params.set("body", body);
    }
    if (cc.trim()) {
      params.set("cc", cc);
    }
    if (bcc.trim()) {
      params.set("bcc", bcc);
    }
    const query = params.toString();
    const mailto = query ? `mailto:${lead.email}?${query}` : `mailto:${lead.email}`;
    const anchor = document.createElement("a");
    anchor.href = mailto;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setStatus("Opening your email app to send.");
  }, [bcc, body, cc, lead.email, subject]);

  const generateAiDraft = useCallback(async () => {
    const prompt = aiPrompt.trim();
    if (!prompt || aiDrafting) {
      return;
    }

    setAiDrafting(true);
    setStatus(null);

    try {
      const res = await fetch("/api/nexis/ai-draft", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadName: lead.name,
          propertyInterest: lead.propertyInterest,
          stage: lead.stage,
          subject: subject.trim() || "New message",
          inboundBody: prompt,
          agentTemplate: readReplyTemplate(),
        }),
      });
      const json = (await res.json()) as { draft?: string; error?: string };
      if (json.draft?.trim()) {
        const draft = json.draft.trim();
        setBody(signature ? `${draft}\n\n${signature}` : draft);
        setStatus("AI draft inserted — review before sending.");
        bodyRef.current?.focus();
      } else {
        setStatus(json.error ?? "Could not generate a draft.");
      }
    } catch {
      setStatus("AI draft request failed.");
    } finally {
      setAiDrafting(false);
    }
  }, [aiDrafting, aiPrompt, lead.name, lead.propertyInterest, lead.stage, signature, subject]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="nexis-app">
      <div
        className={`nexis-compose-popup${minimized ? " nexis-compose-popup--minimized" : ""}${expanded ? " nexis-compose-popup--expanded" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={`Compose email to ${lead.name}`}
      >
        <header className="nexis-compose-popup__head">
          <span className="nexis-compose-popup__title">New Message</span>
          <div className="nexis-compose-popup__window-actions">
            <button
              type="button"
              className="nexis-compose-popup__win-btn"
              aria-label="Minimize"
              onClick={() => setMinimized((value) => !value)}
            >
              −
            </button>
            <button
              type="button"
              className="nexis-compose-popup__win-btn"
              aria-label={expanded ? "Restore size" : "Expand"}
              onClick={() => setExpanded((value) => !value)}
            >
              ⤢
            </button>
            <button type="button" className="nexis-compose-popup__win-btn" aria-label="Close" onClick={onClose}>
              ×
            </button>
          </div>
        </header>

        {!minimized ? (
          <>
            <div className="nexis-compose-popup__fields">
              <div className="nexis-compose-popup__row">
                <span className="nexis-compose-popup__row-label">To</span>
                <span className="nexis-compose-popup__row-value">
                  {lead.name} &lt;{lead.email}&gt;
                </span>
                <div className="nexis-compose-popup__cc-bcc">
                  <button type="button" className="nexis-compose-popup__cc-link" onClick={() => setShowCc((v) => !v)}>
                    Cc
                  </button>
                  <button type="button" className="nexis-compose-popup__cc-link" onClick={() => setShowBcc((v) => !v)}>
                    Bcc
                  </button>
                </div>
              </div>
              {showCc ? (
                <div className="nexis-compose-popup__row">
                  <span className="nexis-compose-popup__row-label">Cc</span>
                  <input
                    type="text"
                    className="nexis-compose-popup__inline-input"
                    value={cc}
                    onChange={(event) => setCc(event.target.value)}
                    placeholder="Recipients"
                    aria-label="Cc recipients"
                  />
                </div>
              ) : null}
              {showBcc ? (
                <div className="nexis-compose-popup__row">
                  <span className="nexis-compose-popup__row-label">Bcc</span>
                  <input
                    type="text"
                    className="nexis-compose-popup__inline-input"
                    value={bcc}
                    onChange={(event) => setBcc(event.target.value)}
                    placeholder="Recipients"
                    aria-label="Bcc recipients"
                  />
                </div>
              ) : null}
              <div className="nexis-compose-popup__row">
                <span className="nexis-compose-popup__row-label">Subject</span>
                <input
                  type="text"
                  className="nexis-compose-popup__inline-input"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="Subject"
                  aria-label="Email subject"
                />
              </div>
            </div>

            <textarea
              ref={bodyRef}
              className="nexis-compose-popup__body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              aria-label="Email body"
            />

            <div className="nexis-compose-popup__ai">
              <span className="nexis-compose-popup__ai-icon" aria-hidden>
                <IconSparkle />
              </span>
              <input
                type="text"
                className="nexis-compose-popup__ai-input"
                value={aiPrompt}
                onChange={(event) => setAiPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void generateAiDraft();
                  }
                }}
                placeholder="Describe your message"
                aria-label="Describe your message for AI draft"
                disabled={aiDrafting}
              />
              {aiDrafting ? <span className="nexis-compose-popup__ai-status muted">Drafting…</span> : null}
            </div>

            <footer className="nexis-compose-popup__toolbar">
              <div className="nexis-compose-popup__toolbar-left">
                <button
                  type="button"
                  className="nexis-compose-popup__send"
                  disabled={!body.trim()}
                  onClick={sendEmail}
                >
                  Send
                </button>
                <button type="button" className="nexis-compose-popup__tool" aria-label="Formatting" title="Formatting">
                  Aa
                </button>
                <button
                  type="button"
                  className="nexis-compose-popup__tool nexis-compose-popup__tool--ai"
                  aria-label="Generate AI draft"
                  title="Generate AI draft"
                  disabled={!aiPrompt.trim() || aiDrafting}
                  onClick={() => void generateAiDraft()}
                >
                  <IconSparkle />
                </button>
                <button type="button" className="nexis-compose-popup__tool" aria-label="Attach files" title="Attach files">
                  <IconAttach />
                </button>
                <button type="button" className="nexis-compose-popup__tool" aria-label="Insert link" title="Insert link">
                  <IconLink />
                </button>
              </div>
              <div className="nexis-compose-popup__toolbar-right">
                <button type="button" className="nexis-compose-popup__tool" aria-label="Save draft" title="Save draft" onClick={saveDraft}>
                  Save
                </button>
                <button type="button" className="nexis-compose-popup__tool" aria-label="Discard draft" title="Discard" onClick={discardDraft}>
                  <IconTrash />
                </button>
              </div>
            </footer>

            {status ? (
              <p className="nexis-compose-popup__status muted" role="status">
                {status}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
