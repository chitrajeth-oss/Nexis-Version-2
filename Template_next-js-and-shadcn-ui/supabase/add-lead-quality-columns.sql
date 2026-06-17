-- Run once in Supabase SQL Editor if `leads` was created before lead_quality columns existed.

alter table public.leads add column if not exists lead_source_type text;
alter table public.leads add column if not exists lead_quality_reason text;

-- Hide legacy unqualified Gmail sync rows from Nexis UI (optional cleanup):
-- update public.leads set source = 'gmail_sync_archived' where source = 'gmail_sync';
-- update public.leads set source = 'gmail_sync_archived' where source = 'gmail_real_estate' and lead_quality_reason is null;
