export type AgentNoteEntry = {
  id: string;
  content: string;
  createdAt: string;
};

const NOTES_CHANGED_EVENT = "nexis-agent-notes-changed";

function storageKey(leadId: string): string {
  return `nexis-agent-notes-${leadId}`;
}

function notifyNotesChanged(leadId: string): void {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new CustomEvent(NOTES_CHANGED_EVENT, { detail: { leadId } }));
}

export function subscribeAgentNotes(leadId: string, listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<{ leadId?: string }>).detail;
    if (detail?.leadId === leadId) {
      listener();
    }
  };
  window.addEventListener(NOTES_CHANGED_EVENT, handler);
  return () => window.removeEventListener(NOTES_CHANGED_EVENT, handler);
}

export function readAgentNotes(leadId: string): AgentNoteEntry[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(storageKey(leadId));
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as AgentNoteEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendAgentNote(leadId: string, content: string): AgentNoteEntry[] {
  const trimmed = content.trim();
  if (!trimmed || typeof window === "undefined") {
    return readAgentNotes(leadId);
  }
  const entry: AgentNoteEntry = {
    id: `note-${Date.now()}`,
    content: trimmed,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...readAgentNotes(leadId)];
  window.localStorage.setItem(storageKey(leadId), JSON.stringify(next));
  notifyNotesChanged(leadId);
  return next;
}

export function seedAgentNotesFromLead(leadId: string, seed?: string | null): AgentNoteEntry[] {
  const existing = readAgentNotes(leadId);
  if (existing.length > 0 || !seed?.trim()) {
    return existing;
  }
  const entry: AgentNoteEntry = {
    id: `seed-${leadId}`,
    content: seed.trim(),
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(storageKey(leadId), JSON.stringify([entry]));
  }
  return [entry];
}
