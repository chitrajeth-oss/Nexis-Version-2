import type { Metadata } from "next";

import { NexisContactsWorkspace } from "@/components/nexis/nexis-contacts-workspace";

export const metadata: Metadata = {
  title: "Contacts",
  description: "Contact profile, metadata, and activity.",
};

export default function ContactsPage() {
  return (
    <div className="nexis-main-tint">
      <div className="nexis-page-head" style={{ marginBottom: 14 }}>
        <h2>Contacts</h2>
        <p className="muted" style={{ margin: 0 }}>
          Profile, contact info, and email activity in a two-column workspace (Nexis styling).
        </p>
      </div>
      <NexisContactsWorkspace />
    </div>
  );
}
