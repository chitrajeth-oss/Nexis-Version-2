import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export type GmailConnectionRecord = {
  owner_id: string;
  google_email: string | null;
  display_name?: string | null;
  refresh_token: string;
  access_token: string;
  token_expires_at: string | null;
  scope: string | null;
  updated_at: string;
};

export type GmailConnectionBackend = "supabase" | "local";

const LOCAL_DIR = path.join(process.cwd(), ".nexis-local");
const LOCAL_FILE = path.join(LOCAL_DIR, "gmail-connections.json");

let supabaseReachable: boolean | null = null;
let supabaseCheckedAt = 0;
const CHECK_TTL_MS = 30_000;

function allowLocalFallback(): boolean {
  return process.env.NEXIS_LOCAL_GMAIL_STORE === "true" || process.env.NODE_ENV === "development";
}

function isFetchFailure(message: string): boolean {
  return message.includes("fetch failed") || message.toLowerCase().includes("typeerror");
}

export async function checkSupabaseReachable(): Promise<{ ok: boolean; error: string | null }> {
  const now = Date.now();
  if (supabaseReachable !== null && now - supabaseCheckedAt < CHECK_TTL_MS) {
    return { ok: supabaseReachable, error: supabaseReachable ? null : "Supabase unreachable" };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) {
    supabaseReachable = false;
    supabaseCheckedAt = now;
    return { ok: false, error: "Missing Supabase URL or key in .env.local" };
  }

  if (!url.includes(".supabase.co")) {
    supabaseReachable = false;
    supabaseCheckedAt = now;
    return { ok: false, error: "Supabase URL does not look valid" };
  }

  if (!key.startsWith("eyJ")) {
    supabaseReachable = false;
    supabaseCheckedAt = now;
    return { ok: false, error: "Supabase key should start with eyJ (from Supabase dashboard → API)" };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    await fetch(`${url.replace(/\/$/, "")}/rest/v1/`, {
      method: "HEAD",
      headers: { apikey: key },
      signal: controller.signal,
    });
    clearTimeout(timer);
    supabaseReachable = true;
    supabaseCheckedAt = now;
    return { ok: true, error: null };
  } catch (e) {
    supabaseReachable = false;
    supabaseCheckedAt = now;
    const msg = e instanceof Error ? e.message : "network error";
    return { ok: false, error: msg.includes("abort") ? "Supabase timed out (check URL / network)" : msg };
  }
}

async function readLocalStore(): Promise<Record<string, GmailConnectionRecord>> {
  try {
    const raw = await readFile(LOCAL_FILE, "utf8");
    return JSON.parse(raw) as Record<string, GmailConnectionRecord>;
  } catch {
    return {};
  }
}

async function writeLocalStore(data: Record<string, GmailConnectionRecord>): Promise<void> {
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(LOCAL_FILE, JSON.stringify(data, null, 2), "utf8");
}

async function getLocalConnection(ownerId: string): Promise<GmailConnectionRecord | null> {
  const store = await readLocalStore();
  return store[ownerId] ?? null;
}

async function saveLocalConnection(record: GmailConnectionRecord): Promise<void> {
  const store = await readLocalStore();
  store[record.owner_id] = record;
  await writeLocalStore(store);
}

async function upsertSupabaseConnection(
  supabase: SupabaseClient,
  ownerId: string,
  record: Omit<GmailConnectionRecord, "owner_id">,
): Promise<void> {
  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      id: ownerId,
      display_name: record.display_name ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (profileError) {
    throw new Error(`profiles upsert: ${profileError.message}`);
  }

  const { error: connError } = await supabase.from("gmail_connections").upsert(
    {
      owner_id: ownerId,
      google_email: record.google_email,
      refresh_token: record.refresh_token,
      access_token: record.access_token,
      token_expires_at: record.token_expires_at,
      scope: record.scope,
      updated_at: record.updated_at,
    },
    { onConflict: "owner_id" },
  );
  if (connError) {
    throw new Error(`gmail_connections upsert: ${connError.message}`);
  }
}

export async function saveGmailConnection(
  ownerId: string,
  record: Omit<GmailConnectionRecord, "owner_id">,
): Promise<GmailConnectionBackend> {
  const full: GmailConnectionRecord = { owner_id: ownerId, ...record };
  const reachable = await checkSupabaseReachable();

  if (reachable.ok) {
    try {
      const supabase = createServerSupabaseClient();
      await upsertSupabaseConnection(supabase, ownerId, record);
      return "supabase";
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!allowLocalFallback() || !isFetchFailure(msg)) {
        if (isFetchFailure(msg)) {
          throw new Error("storage_unavailable");
        }
        throw e;
      }
    }
  }

  if (!allowLocalFallback()) {
    throw new Error("storage_unavailable");
  }

  await saveLocalConnection(full);
  return "local";
}

export async function getGmailConnection(ownerId: string): Promise<{
  connection: GmailConnectionRecord | null;
  backend: GmailConnectionBackend | null;
}> {
  const reachable = await checkSupabaseReachable();

  if (reachable.ok) {
    try {
      const supabase = createServerSupabaseClient();
      const { data, error } = await supabase
        .from("gmail_connections")
        .select("owner_id,google_email,refresh_token,access_token,token_expires_at,scope,updated_at")
        .eq("owner_id", ownerId)
        .maybeSingle();

      if (error) {
        throw new Error(error.message);
      }

      if (data) {
        return { connection: data as GmailConnectionRecord, backend: "supabase" };
      }
    } catch (e) {
      if (!allowLocalFallback()) {
        return { connection: null, backend: null };
      }
    }
  }

  if (allowLocalFallback()) {
    const local = await getLocalConnection(ownerId);
    if (local) {
      return { connection: local, backend: "local" };
    }
  }

  return { connection: null, backend: null };
}

export async function updateGmailConnectionTokens(
  ownerId: string,
  tokens: { access_token: string; token_expires_at: string },
): Promise<void> {
  const { connection, backend } = await getGmailConnection(ownerId);
  if (!connection) {
    throw new Error("Gmail connection not found");
  }

  const updated: GmailConnectionRecord = {
    ...connection,
    access_token: tokens.access_token,
    token_expires_at: tokens.token_expires_at,
    updated_at: new Date().toISOString(),
  };

  if (backend === "local" || (backend === null && allowLocalFallback())) {
    await saveLocalConnection(updated);
    return;
  }

  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from("gmail_connections")
    .update({
      access_token: tokens.access_token,
      token_expires_at: tokens.token_expires_at,
      updated_at: updated.updated_at,
    })
    .eq("owner_id", ownerId);

  if (error) {
    if (allowLocalFallback() && isFetchFailure(error.message)) {
      await saveLocalConnection(updated);
      return;
    }
    throw new Error(`Failed to persist refreshed token: ${error.message}`);
  }
}
