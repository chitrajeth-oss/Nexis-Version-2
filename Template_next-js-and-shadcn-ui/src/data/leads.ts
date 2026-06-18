export interface Message {
  id: string;
  content: string;
  timestamp: Date;
  from: "lead" | "agent";
  channel: "email" | "text";
  /** Gmail conversation row — scopes follow-up detection per thread. */
  conversationId?: string;
  /** Quoted reply shown inside chat bubbles (SMS / WhatsApp). */
  replyTo?: {
    author: string;
    text: string;
  };
}

export type LeadStage = "new" | "active" | "follow-up" | "qualified";

/** Saved homes / areas this person is tracking; opens Comps / CMA with context. */
export interface LeadPropertyInterest {
  id: string;
  title: string;
  line2?: string;
}

export interface LeadTodo {
  id: string;
  label: string;
  due?: string;
  done?: boolean;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  /** Optional — shown on Lead workspace when set. */
  address?: string;
  company?: string;
  lastMessage: string;
  lastMessageTime: Date;
  urgency: "high" | "medium" | "low";
  status: "new" | "active" | "waiting" | "stale";
  messages: Message[];
  nextAction?: string;
  source?: string;
  tags?: string[];
  stage?: LeadStage;
  notes?: string;
  aiSummary?: string;
  propertyInterest?: string;
  /** When set, overrides single-string display with a short list + comps links. */
  propertyInterests?: LeadPropertyInterest[];
  tasks?: LeadTodo[];
  budgetHint?: string;
  timelineHint?: string;
  reminderLabel?: string;
  /** When set, queue shows overdue styling (V1 mock). */
  reminderDue?: Date;
  /** Gmail thread unread state (synced from labelIds); inbox list uses bold when true. */
  emailUnread?: boolean;
}

export interface CompRow {
  id: string;
  address: string;
  beds: number;
  baths: number;
  sqft: number;
  listPrice: number;
  soldPrice?: number;
  dom: number;
  distanceMi: number;
}

export const MOCK_COMPS: CompRow[] = [
  { id: "c1", address: "412 Maple Ave", beds: 3, baths: 2, sqft: 1840, listPrice: 685000, soldPrice: 672000, dom: 9, distanceMi: 0.4 },
  { id: "c2", address: "18 Harbor Ln", beds: 3, baths: 2, sqft: 1765, listPrice: 699000, dom: 4, distanceMi: 0.7 },
  { id: "c3", address: "90 Ridge Rd", beds: 4, baths: 3, sqft: 2200, listPrice: 749000, soldPrice: 738500, dom: 21, distanceMi: 1.1 },
  { id: "c4", address: "5 Court St #2", beds: 2, baths: 2, sqft: 1320, listPrice: 529000, dom: 12, distanceMi: 1.4 },
];

const hours = (n: number) => n * 60 * 60 * 1000;
const days = (n: number) => n * 24 * hours(1);

export const mockLeads: Lead[] = [
  {
    id: "1",
    name: "John Smith",
    email: "john@example.com",
    phone: "+1 (415) 555-0101",
    address: "San Francisco, CA",
    company: "Amazon art Inc.",
    lastMessage: "What’s the asking price for the Ridge listing?",
    lastMessageTime: new Date(Date.now() - hours(2)),
    urgency: "high",
    status: "new",
    stage: "new",
    source: "Gmail · Leads label",
    tags: ["Buyer", "Hot"],
    nextAction: "Answer price question on email",
    propertyInterest: "Ridge Rd colonial",
    propertyInterests: [
      { id: "p1-1", title: "90 Ridge Rd", line2: "Active · ~$749k · tour interest" },
      { id: "p1-2", title: "18 Harbor Ln", line2: "Townhome · under $700k" },
      { id: "p1-3", title: "Ridge Rd pocket", line2: "Saved search · comps watch" },
    ],
    tasks: [
      { id: "t1-1", label: "Answer Ridge listing price on email", due: "Today", done: false },
      { id: "t1-2", label: "Send listing sheet + HOA snapshot", due: "Tomorrow", done: false },
      { id: "t1-3", label: "Confirm tour window (Thu / Sat)", done: true },
    ],
    budgetHint: "~$700k",
    timelineHint: "Tour this week",
    aiSummary:
      "Lead asked direct pricing on Ridge listing after open house. Intent: high; unanswered pricing question raises urgency.",
    notes: "",
    reminderLabel: "24h follow-up",
    reminderDue: new Date(Date.now() - hours(3)),
    messages: [
      { id: "m1a", content: "Hi — we loved the open house on Ridge Rd. Is it still available?", timestamp: new Date(Date.now() - days(2)), from: "lead", channel: "email" },
      { id: "m1b", content: "Yes — still active. I can send comps for similar homes in that pocket.", timestamp: new Date(Date.now() - days(2) + hours(1)), from: "agent", channel: "email" },
      { id: "m1c", content: "What’s the asking price for the Ridge listing?", timestamp: new Date(Date.now() - hours(2)), from: "lead", channel: "email" },
    ],
  },
  {
    id: "5",
    name: "David Brown",
    email: "david@example.com",
    phone: "+1 (415) 555-0140",
    lastMessage: "We’re ready to discuss offer terms today.",
    lastMessageTime: new Date(Date.now() - hours(1)),
    urgency: "high",
    status: "active",
    stage: "qualified",
    source: "SMS",
    tags: ["Buyer", "Offer"],
    nextAction: "Prep offer worksheet + timeline",
    propertyInterest: "Downtown 2bd",
    propertyInterests: [
      { id: "p5-1", title: "Downtown 2bd (primary)", line2: "Offer conversation · same day" },
      { id: "p5-2", title: "Transit-adjacent backup list", line2: "If primary slips" },
    ],
    tasks: [
      { id: "t5-1", label: "Prep offer worksheet + timeline", due: "Today", done: false },
      { id: "t5-2", label: "Confirm lender letter on file", due: "Today", done: false },
    ],
    budgetHint: "Flexible over ask",
    timelineHint: "Offer today",
    aiSummary: "Strong buy signals; wants offer conversation same day. Keep on SMS for speed.",
    reminderLabel: "Same-day call",
    messages: [
      { id: "m5a", content: "Saw your listing — can we talk offer?", timestamp: new Date(Date.now() - hours(6)), from: "lead", channel: "text" },
      { id: "m5b", content: "Absolutely. I’ll send a short checklist.", timestamp: new Date(Date.now() - hours(5)), from: "agent", channel: "text" },
      { id: "m5c", content: "We’re ready to discuss offer terms today.", timestamp: new Date(Date.now() - hours(1)), from: "lead", channel: "text" },
    ],
  },
  {
    id: "4",
    name: "Emma Wilson",
    email: "emma@example.com",
    phone: "+1 (415) 555-0112",
    lastMessage: "Can you send floor plan + HOA fees?",
    lastMessageTime: new Date(Date.now() - hours(6)),
    urgency: "medium",
    status: "waiting",
    stage: "follow-up",
    source: "SMS",
    tags: ["Buyer"],
    nextAction: "Send HOA + floor plan PDF",
    propertyInterest: "Court St condo",
    propertyInterests: [
      { id: "p4-1", title: "5 Court St #2", line2: "Condo · HOA + pets thread" },
      { id: "p4-2", title: "Court St building", line2: "Rules PDF pending" },
    ],
    tasks: [
      { id: "t4-1", label: "Send floor plan + HOA fees", due: "Today", done: false },
      { id: "t4-2", label: "Attach pet policy excerpt", due: "Today", done: false },
    ],
    budgetHint: "$520–560k",
    timelineHint: "2–4 weeks",
    aiSummary: "Requests documents before second showing. SMS preferred.",
    messages: [
      { id: "m4a", content: "Is the Court St unit pet-friendly?", timestamp: new Date(Date.now() - days(1)), from: "lead", channel: "text" },
      { id: "m4b", content: "Yes — two pets under 35 lbs. I’ll attach HOA rules.", timestamp: new Date(Date.now() - days(1) + hours(2)), from: "agent", channel: "text" },
      { id: "m4c", content: "Can you send floor plan + HOA fees?", timestamp: new Date(Date.now() - hours(6)), from: "lead", channel: "text" },
    ],
  },
  {
    id: "2",
    name: "Sarah Johnson",
    email: "sarah@example.com",
    phone: "+1 (415) 555-0122",
    lastMessage: "Thursday 4pm works for us for a tour.",
    lastMessageTime: new Date(Date.now() - hours(20)),
    urgency: "medium",
    status: "active",
    stage: "active",
    source: "SMS",
    tags: ["Buyer"],
    nextAction: "Confirm tour + lockbox",
    propertyInterest: "Harbor Ln townhome",
    budgetHint: "Under $700k",
    timelineHint: "Tour this week",
    aiSummary: "Scheduling positive; confirm access and parking instructions.",
    messages: [
      { id: "m2a", content: "Thanks for the info. When can we schedule a viewing?", timestamp: new Date(Date.now() - days(1)), from: "lead", channel: "text" },
      { id: "m2b", content: "I have Thu 3–5 or Sat morning. Which works?", timestamp: new Date(Date.now() - days(1) + hours(1)), from: "agent", channel: "text" },
      { id: "m2c", content: "Thursday 4pm works for us for a tour.", timestamp: new Date(Date.now() - hours(20)), from: "lead", channel: "text" },
    ],
  },
  {
    id: "6",
    name: "Priya Patel",
    email: "priya@example.com",
    lastMessage: "Do you have anything similar near the train station?",
    lastMessageTime: new Date(Date.now() - hours(30)),
    urgency: "medium",
    status: "active",
    stage: "active",
    source: "Gmail",
    tags: ["Buyer"],
    nextAction: "Send 3 station-adjacent listings",
    propertyInterest: "Transit-oriented",
    budgetHint: "$600–650k",
    timelineHint: "30–45 days",
    aiSummary: "Geo-specific ask; good opportunity to attach map links and comps.",
    messages: [
      { id: "m6a", content: "We’re relocating — need commute under 35 min.", timestamp: new Date(Date.now() - days(3)), from: "lead", channel: "email" },
      { id: "m6b", content: "Do you have anything similar near the train station?", timestamp: new Date(Date.now() - hours(30)), from: "lead", channel: "email" },
    ],
  },
  {
    id: "7",
    name: "Chris Lee",
    email: "chris@example.com",
    lastMessage: "Price drop on Maple — still accepting offers?",
    lastMessageTime: new Date(Date.now() - hours(8)),
    urgency: "medium",
    status: "waiting",
    stage: "follow-up",
    source: "Gmail",
    tags: ["Buyer"],
    nextAction: "Clarify offer deadline with listing agent",
    propertyInterest: "412 Maple Ave",
    budgetHint: "Near ask",
    timelineHint: "This weekend",
    aiSummary: "Triggered by MLS change; comps mode is relevant for pricing talk track.",
    messages: [
      { id: "m7a", content: "Price drop on Maple — still accepting offers?", timestamp: new Date(Date.now() - hours(8)), from: "lead", channel: "email" },
    ],
  },
  {
    id: "8",
    name: "Jordan Martinez",
    email: "jordan@example.com",
    lastMessage: "Voice note: asking about schools (transcribed mock).",
    lastMessageTime: new Date(Date.now() - hours(14)),
    urgency: "low",
    status: "active",
    stage: "active",
    source: "SMS",
    tags: ["Buyer"],
    nextAction: "Send school boundary links",
    propertyInterest: "Northside SFH",
    budgetHint: "TBD",
    timelineHint: "90+ days",
    aiSummary: "Early research phase; nurture with education content.",
    messages: [
      { id: "m8a", content: "Voice note: asking about schools (transcribed mock).", timestamp: new Date(Date.now() - hours(14)), from: "lead", channel: "text" },
    ],
  },
  {
    id: "3",
    name: "Mike Davis",
    email: "mike@example.com",
    phone: "+1 (415) 555-0199",
    lastMessage: "Hello, do you have any listings available?",
    lastMessageTime: new Date(Date.now() - days(2)),
    urgency: "low",
    status: "stale",
    stage: "new",
    source: "SMS",
    tags: ["Nurture"],
    nextAction: "Light check-in",
    propertyInterest: "General inventory",
    budgetHint: "Unknown",
    timelineHint: "Unknown",
    aiSummary: "Broad inquiry; low urgency until qualification questions answered.",
    messages: [
      { id: "m3a", content: "Hello, do you have any listings available?", timestamp: new Date(Date.now() - days(2)), from: "lead", channel: "text" },
    ],
  },
  {
    id: "9",
    name: "Taylor Brooks",
    email: "taylor@example.com",
    lastMessage: "Following up on CMA you mentioned.",
    lastMessageTime: new Date(Date.now() - days(4)),
    urgency: "low",
    status: "waiting",
    stage: "follow-up",
    source: "Email",
    tags: ["Seller"],
    nextAction: "Deliver CMA PDF (mock)",
    propertyInterest: "Seller CMA",
    propertyInterests: [
      { id: "p9-1", title: "Hawthorne listing (CMA)", line2: "Seller workspace · spring list" },
      { id: "p9-2", title: "Neighborhood roll-up", line2: "Supporting comps pack" },
    ],
    tasks: [
      { id: "t9-1", label: "Deliver CMA PDF (mock)", due: "This week", done: false },
      { id: "t9-2", label: "Walkthrough prep checklist", done: false },
    ],
    aiSummary: "Seller-side follow-up; comps workspace is primary tool.",
    messages: [
      { id: "m9a", content: "Thinking about listing our place in spring.", timestamp: new Date(Date.now() - days(6)), from: "lead", channel: "email" },
      { id: "m9b", content: "Following up on CMA you mentioned.", timestamp: new Date(Date.now() - days(4)), from: "lead", channel: "email" },
    ],
  },
  {
    id: "10",
    name: "Alex Kim",
    email: "alex@example.com",
    lastMessage: "Unsub question — still active buyer though.",
    lastMessageTime: new Date(Date.now() - days(5)),
    urgency: "low",
    status: "stale",
    stage: "new",
    source: "Gmail",
    tags: ["Buyer"],
    nextAction: "Confirm subscription prefs",
    aiSummary: "Mixed signal on marketing opt-out; keep thread warm.",
    messages: [
      { id: "m10a", content: "Unsub question — still active buyer though.", timestamp: new Date(Date.now() - days(5)), from: "lead", channel: "email" },
    ],
  },
];

export function getPrioritizedLeads(pool: Lead[] = mockLeads): Lead[] {
  const urgencyOrder = { high: 3, medium: 2, low: 1 } as const;
  return [...pool].sort((a, b) => {
    const u = urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
    if (u !== 0) return u;
    return b.lastMessageTime.getTime() - a.lastMessageTime.getTime();
  });
}

export function getTopQueue(limit = 10, pool: Lead[] = mockLeads): Lead[] {
  return getPrioritizedLeads(pool).slice(0, limit);
}

export function getLeadById(id: string): Lead | undefined {
  return mockLeads.find((l) => l.id === id);
}

/** Comps / CMA deep link with subject line; seller CMA demo uses Hawthorne workspace. */
export function buildCompsHrefForLead(leadId: string, subject: string): string {
  const params = new URLSearchParams();
  params.set("subject", subject);
  if (leadId === "9") {
    params.set("workspace", "hawthorne");
  }
  return `/comps?${params.toString()}`;
}

export function leadPropertyList(lead: Lead): LeadPropertyInterest[] {
  if (lead.propertyInterests?.length) {
    return lead.propertyInterests;
  }
  if (lead.propertyInterest) {
    return [{ id: "primary", title: lead.propertyInterest, line2: "Primary interest" }];
  }
  return [];
}

export function channelLabel(ch: Message["channel"]): string {
  if (ch === "email") return "Email";
  return "SMS";
}
