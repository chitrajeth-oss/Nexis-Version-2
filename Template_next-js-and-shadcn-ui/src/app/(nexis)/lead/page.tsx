import { redirect } from "next/navigation";

/** Legacy `/lead` list entry — leads open from Inbox, not sidebar. */
export default function LegacyLeadIndexRedirect() {
  redirect("/inbox");
}
