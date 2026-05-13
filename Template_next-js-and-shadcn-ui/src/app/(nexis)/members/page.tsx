import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Members",
  description: "Workspace members (V1 placeholder).",
};

export default function MembersPage() {
  return (
    <div className="nexis-main-tint">
      <div className="nexis-page-head" style={{ marginBottom: 12 }}>
        <h2>Members</h2>
        <p className="muted" style={{ margin: 0 }}>
          Invite teammates and manage roles — V1 placeholder wired from Management in the sidebar.
        </p>
      </div>
      <div className="nexis-panel card" style={{ padding: "18px 20px", maxWidth: 720 }}>
        <p className="muted" style={{ margin: 0 }}>
          Connect your identity provider or add seats here in a future iteration.
        </p>
      </div>
    </div>
  );
}
