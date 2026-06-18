import { fetchGoogleUserInfo } from "@/lib/gmail/google-api";
import { checkSupabaseReachable, getGmailConnection } from "@/lib/nexis/gmail-connection-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function nameFromGoogleEmail(email: string | null | undefined): string | null {
  if (!email?.includes("@")) {
    return null;
  }
  const local = email.split("@")[0]?.trim();
  if (!local) {
    return null;
  }
  const parts = local.split(/[._-]+/).filter((part) => part.length > 0);
  if (parts.length === 0) {
    return null;
  }
  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

/** First name for hero copy — e.g. "Chitra Jethanandani" → "Chitra". */
export function nexisOwnerWelcomeName(displayName: string | null | undefined): string {
  const trimmed = displayName?.trim();
  if (!trimmed) {
    return "Agent";
  }
  const first = trimmed.split(/\s+/)[0];
  return first || "Agent";
}

export async function resolveNexisOwnerDisplayName(ownerId: string): Promise<string | null> {
  const reachable = await checkSupabaseReachable();
  if (reachable.ok) {
    try {
      const supabase = createServerSupabaseClient();
      const { data } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", ownerId)
        .maybeSingle();
      const name = (data as { display_name?: string | null } | null)?.display_name?.trim();
      if (name) {
        return name;
      }
    } catch {
      // fall through to Gmail connection
    }
  }

  const { connection } = await getGmailConnection(ownerId);
  const storedName = connection?.display_name?.trim();
  if (storedName) {
    return storedName;
  }

  if (connection?.access_token) {
    try {
      const info = await fetchGoogleUserInfo(connection.access_token);
      const name = info.name?.trim();
      if (name) {
        return name;
      }
    } catch {
      // fall through to email-derived name
    }
  }

  return nameFromGoogleEmail(connection?.google_email) ?? null;
}
