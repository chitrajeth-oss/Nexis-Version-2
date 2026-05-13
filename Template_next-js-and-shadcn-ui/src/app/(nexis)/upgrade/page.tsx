import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Upgrade",
  description: "Plan and billing (V1 placeholder).",
};

export default function UpgradePage() {
  return (
    <div className="nexis-main-tint">
      <div className="nexis-page-head" style={{ marginBottom: 12 }}>
        <h2>Upgrade</h2>
        <p className="muted" style={{ margin: 0 }}>
          Compare plans and unlock higher limits — V1 placeholder from Management in the sidebar.
        </p>
      </div>
      <div className="nexis-panel card" style={{ padding: "18px 20px", maxWidth: 720 }}>
        <p className="muted" style={{ margin: 0 }}>
          Pricing and checkout will plug in here when you are ready to monetize the demo.
        </p>
      </div>
    </div>
  );
}
