import type { Metadata } from "next";

import { NexisPropertyInterestWorkspace } from "@/components/nexis/nexis-property-interest-workspace";

export const metadata: Metadata = {
  title: "Property interest",
  description: "Property listings rail and suite workspace.",
};

export default function PropertyInterestPage() {
  return (
    <div className="nexis-main-tint">
      <div className="nexis-page-head" style={{ marginBottom: 12 }}>
        <h2>Property interest</h2>
        <p className="muted" style={{ margin: 0 }}>
          Browse listings in the rail and review details, marketing, and amenities in the workspace.
        </p>
      </div>
      <NexisPropertyInterestWorkspace />
    </div>
  );
}
