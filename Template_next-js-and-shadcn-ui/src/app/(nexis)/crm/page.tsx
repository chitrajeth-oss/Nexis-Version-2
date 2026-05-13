import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lead 1 — Emma Reed",
  description: "Contact record (Dev-V4 static) embedded in Nexis shell.",
};

export default function NexisCrmPage() {
  return (
    <div className="nexis-crm-record-host">
      <iframe
        className="nexis-crm-record-iframe"
        src="/nexis-dev-v4/index.html?embed=1"
        title="Lead 1 record — Emma Reed"
      />
    </div>
  );
}
