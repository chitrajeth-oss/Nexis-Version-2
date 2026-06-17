-- Gmail unread flag on leads (synced from Gmail UNREAD labelIds).
alter table public.leads add column if not exists email_unread boolean;

-- Per-thread unread on conversations (source of truth during sync).
alter table public.conversations add column if not exists email_unread boolean;
