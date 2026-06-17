"use client";

import { useCallback, useEffect, useState } from "react";

import {
  appendAgentNote,
  readAgentNotes,
  seedAgentNotesFromLead,
  subscribeAgentNotes,
  type AgentNoteEntry,
} from "@/lib/nexis/agent-notes-store";

export function useAgentNotes(leadId: string, seed?: string | null) {
  const [notes, setNotes] = useState<AgentNoteEntry[]>([]);

  const reload = useCallback(() => {
    const seeded = seedAgentNotesFromLead(leadId, seed);
    setNotes(seeded.length ? seeded : readAgentNotes(leadId));
  }, [leadId, seed]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => subscribeAgentNotes(leadId, reload), [leadId, reload]);

  const saveNote = useCallback(
    (content: string) => {
      const next = appendAgentNote(leadId, content);
      setNotes(next);
      return next;
    },
    [leadId],
  );

  return { notes, saveNote, reload };
}
