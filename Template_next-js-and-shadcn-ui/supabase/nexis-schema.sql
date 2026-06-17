-- Nexis V1 — profiles, leads, conversations, messages, gmail_connections
-- Run in Supabase SQL Editor (Dashboard → SQL → New query).
--
-- IMPORTANT (production):
-- Route Handlers use the Supabase **service role** key server-side so writes bypass RLS.
-- Add `SUPABASE_SERVICE_ROLE_KEY` to your deployment env (Project Settings → API).
-- Never expose it to the browser or commit it to git.
--
-- OAuth redirect URI in Google Cloud Console:
--   {NEXT_PUBLIC_APP_URL}/api/gmail/callback

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles: stable owner id (matches httpOnly cookie until you add Supabase Auth)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- leads
-- ---------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  email text not null,
  name text,
  phone text,
  source text,
  lead_source_type text,
  lead_quality_reason text,
  last_activity_at timestamptz,
  gmail_thread_id text,
  gmail_message_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If `leads` already exists, run in SQL Editor:
-- alter table public.leads add column if not exists lead_source_type text;
-- alter table public.leads add column if not exists lead_quality_reason text;
-- alter table public.leads add column if not exists last_activity_at timestamptz;
-- alter table public.leads add column if not exists gmail_thread_id text;
-- alter table public.leads add column if not exists gmail_message_id text;

create unique index if not exists leads_owner_email_lower_uidx
  on public.leads (owner_id, lower(email));

create index if not exists leads_owner_id_idx on public.leads (owner_id);

-- ---------------------------------------------------------------------------
-- conversations (one row per Gmail thread per owner)
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete set null,
  channel text not null default 'email',
  subject text,
  gmail_thread_id text not null,
  snippet text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists conversations_owner_gmail_thread_uidx
  on public.conversations (owner_id, gmail_thread_id);

create index if not exists conversations_lead_id_idx on public.conversations (lead_id);

-- ---------------------------------------------------------------------------
-- messages
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  gmail_message_id text not null,
  direction text not null check (direction in ('inbound', 'outbound')),
  from_email text,
  to_emails text[],
  snippet text,
  body_text text,
  headers jsonb,
  occurred_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists messages_conv_gmail_msg_uidx
  on public.messages (conversation_id, gmail_message_id);

create index if not exists messages_conversation_id_idx on public.messages (conversation_id);

-- ---------------------------------------------------------------------------
-- gmail_connections (tokens — protect with service role + RLS)
-- ---------------------------------------------------------------------------
create table if not exists public.gmail_connections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  google_email text,
  refresh_token text not null,
  access_token text not null,
  token_expires_at timestamptz,
  scope text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gmail_connections_owner_uid unique (owner_id)
);

-- ---------------------------------------------------------------------------
-- Row Level Security (deny public anon/authenticated; service_role bypasses)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.gmail_connections enable row level security;

-- No policies: default deny for roles that respect RLS.
-- Server Route Handlers should use SUPABASE_SERVICE_ROLE_KEY.
