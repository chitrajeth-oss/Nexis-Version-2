# Nexis Product Document

## Product Overview
Nexis is a solo-agent-first omnichannel follow-up workspace for real estate agents that unifies lead conversations from Gmail, SMS, and WhatsApp into one prioritized queue with AI-assisted responses and comps/CMA support.[file:2][file:1]

Nexis captures fragmented lead interactions across channels, extracts key context like intent and urgency, ranks priorities, and suggests manual replies to accelerate follow-up without CRM overload.[file:2][file:1] It organizes around conversation threads rather than contact records, enabling agents to triage daily actions efficiently.[file:2] Core promise: Reduce lost leads by surfacing who needs attention now and aiding same-channel responses.[file:2]

## Target Users
Primary users are solo real estate agents handling personal inbound/outbound conversations across multiple channels, seeking minimal admin overhead.[file:2][file:1] Secondary expansion to small teams for shared visibility.[file:1] Focus avoids brokerage-scale complexity initially.[file:2]

## Core Functionalities
- **Unified Inbox**: Aggregates messages from Gmail, SMS, WhatsApp into a single searchable thread view per lead; supports filtering by channel, recency, unread status; auto-groups related threads by phone/email matching.[file:2][file:1]
- **Daily Priority Queue**: Ranks leads by urgency signals (e.g., unanswered questions, time since last reply, intent keywords like "price" or "showing"); displays top 10 with one-click access to thread; refreshes on new activity.[file:2]
- **Lead Thread Detail**: Chronological message history with AI-extracted summary (name, source, property interest, budget/timeline hints, next action); editable notes; tag assignment (e.g., buyer/seller/hot); stage progression (new/active/follow-up/qualified).[file:2][file:1]
- **AI Suggested Responses**: Generates 3-5 context-aware reply drafts per channel (professional tone for email, concise for SMS/WhatsApp); incorporates thread history, agent templates, property markers; manual copy/send only—no auto-send in V1.[file:2]
- **Follow-up Reminders**: Sets agent-defined timers (e.g., 24hr/3day); snooze/reschedule; overdue flags in queue.[file:2]
- **Tags and Markers**: Auto-suggests lead/source tags; manual property markers trigger comps mode.[file:2]
- **Comps/CMA Mode**: Activates on property mention; pulls mock MLS data (V1 demo); generates basic report with comparables, pricing rationale; exports to PDF/template.[file:2][file:1]

## Channel Integrations Detail
**Gmail**: Parses inbox threads matching agent filters (e.g., labels like "leads"); extracts sender details, attachments; simulates fetch via mock API (V1); unreads new emails as high priority.[file:2]  
**SMS/Text**: Captures inbound/outbound via phone number mapping; handles multimedia (photos of properties); threads by number; urgency boost for questions.[file:2][file:1]  
**WhatsApp**: Mirrors SMS logic for web-like chats; groups by contact; preserves rich media; simulates via demo endpoints (V1).[file:2] All channels unify under lead ID; V1 uses internal mocks for clickable flows—no external auth/API calls.[file:1]

## App Navigation
Four shallow sections: Today (queue/dashboard), Inbox (all threads), Lead Detail (thread actions), Comps (analysis mode); minimal Settings (channel mocks, templates).[file:2] Global search across threads; keyboard shortcuts for queue navigation/reply.[file:1]

## Success Metrics
Track time-to-response, follow-up completion rate, leads handled daily, active threads recovered.[file:2] V1 demos metrics via internal logs.

## Roadmap

### V1: Core App MVP
Fully clickable web app with internal data/mocks: unified inbox, queue, threads, AI suggestions (LLM-generated), reminders, comps demo; all links internal; no external integrations/auto-send.[file:2][file:1]

### V2: Integrations
Add real Gmail OAuth/IMAP polling, Twilio for SMS, WhatsApp Business API; Supabase for threads/leads storage (tables: leads, messages, tags, reminders; auth via email).[file:1]

### V3: Launch Ready
Real domains/emails; production Supabase (Postgres schema with indexes on urgency/timestamps); live accounts; beta testing flows.[file:7]

### V4: GTM
Marketing channels (SEO for "real estate lead follow-up", agent forums, content on dropped leads); pricing tiers (Solo: core; Pro: advanced AI).[file:1]

### V5: Automations
Auto-send replies (with approval toggle); advanced AI (intent prediction, CRM sync like Follow Up Boss).[file:2][file:1]

**Sources**: Combined from Nexis_Competetive-Analysis-2.txt [file:1], nexis_full_product_document.md [file:2], project history [file:7]. Use this spec in Cursor for V1 build.