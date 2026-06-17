import { NEXIS_FAQ } from "@/lib/nexis/nexis-faq";

export function NexisFaqContent({ className = "" }: { className?: string }) {
  return (
    <dl className={`nexis-faq__list${className ? ` ${className}` : ""}`}>
      {NEXIS_FAQ.map((item) => (
        <div key={item.q} className="nexis-faq__item">
          <dt>{item.q}</dt>
          <dd>{item.a}</dd>
        </div>
      ))}
    </dl>
  );
}
