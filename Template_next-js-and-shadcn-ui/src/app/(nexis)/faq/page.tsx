import { NexisFaqContent } from "@/components/nexis/nexis-faq-content";

export default function FaqPage() {
  return (
    <div className="nexis-panel nexis-faq-page">
      <div className="nexis-page-head">
        <h2>FAQ</h2>
        <p className="muted">Quick answers about Nexis V1 workflows.</p>
      </div>
      <NexisFaqContent />
    </div>
  );
}
