-- Gmail lead activity + thread/message pointers on leads (run in Supabase SQL Editor).
alter table public.leads add column if not exists last_activity_at timestamptz;
alter table public.leads add column if not exists gmail_thread_id text;
alter table public.leads add column if not exists gmail_message_id text;

create index if not exists leads_owner_last_activity_idx
  on public.leads (owner_id, last_activity_at desc nulls last);
