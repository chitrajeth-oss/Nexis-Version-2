import type { Lead } from "@/data/leads";

/** Suggested email reply body for the lead detail composer. */
export function buildSuggestedEmailReply(lead: Lead): string {
  const lastLeadMsg =
    [...lead.messages].filter((m) => m.from === "lead").sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0]
      ?.content ?? lead.lastMessage;
  const short = lastLeadMsg.length > 100 ? `${lastLeadMsg.slice(0, 100)}…` : lastLeadMsg;
  const first = lead.name.split(" ")[0] ?? "there";
  return `Hi ${first},\n\nThanks for your note: “${short}”. I’ll pull the latest on ${lead.propertyInterest ?? "the property"} and follow up with specifics shortly.\n\nBest,\nAgent`;
}
