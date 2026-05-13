/** V1 mock — Contacts profile + activity (internal demo). */

export type ContactEmailRow = {
  id: string;
  sender: string;
  toLine: string;
  subject: string;
  preview: string;
  initials: string;
  avatarUrl?: string;
};

export const MOCK_CONTACT = {
  name: "John Smith",
  company: "Amazon art Inc.",
  badge: "New Lead",
  email: "john.smith@example.com",
  phone: "+1 (555) 019-2834",
  phoneLabel: "Primary",
  addressLines: ["1200 Market Street", "San Francisco, CA 94102"],
  created: "October 23, 2023",
  leadSource: "Google ad",
  assignedTo: "Jane Cooper",
  avatarUrl:
    "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&h=256&q=82",
} as const;

export const MOCK_CONTACT_EMAILS: ContactEmailRow[] = [
  {
    id: "e1",
    sender: "Bessie Cooper",
    toLine: "@Cameron Williamson",
    subject: "How to grow your business with our CRM",
    preview: "We can help you streamline outreach and follow-ups…",
    initials: "BC",
  },
  {
    id: "e2",
    sender: "Cameron Williamson",
    toLine: "@John Smith",
    subject: "Re: Proposal for Q1 rollout",
    preview: "Attached is the updated timeline and pricing sheet…",
    initials: "CW",
  },
  {
    id: "e3",
    sender: "Jane Cooper",
    toLine: "@John Smith",
    subject: "Intro — design partner",
    preview: "Great speaking today. Next steps on the dashboard…",
    initials: "JC",
  },
  {
    id: "e4",
    sender: "Robert Fox",
    toLine: "@Team",
    subject: "Weekly sync notes",
    preview: "Key decisions: prioritize onboarding fixes first…",
    initials: "RF",
  },
];
