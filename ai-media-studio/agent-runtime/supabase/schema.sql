-- Initial Supabase schema for the AI Media & Commerce Network.
-- Apply in a new Supabase project after reviewing owner access and RLS.

create extension if not exists pgcrypto;

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null,
  idempotency_key text not null,
  agent_id text not null check (agent_id in (
    'media_trend_intelligence','media_studio','media_quality',
    'product_opportunity_intelligence','digital_product_studio','product_quality','product_promo_creative'
  )),
  capability text not null,
  objective text not null,
  input_refs jsonb not null default '[]'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  status text not null default 'queued' check (status in (
    'queued','running','needs_review','approved','rejected','failed','published','delivered','cancelled'
  )),
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 3),
  max_attempts integer not null default 2 check (max_attempts between 0 and 2),
  max_cost numeric(12,4) not null default 0 check (max_cost >= 0),
  error_message text,
  scheduled_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, idempotency_key),
  unique(owner_id, task_id)
);

create index if not exists jobs_status_scheduled_idx
  on public.jobs(status, scheduled_at, created_at);

create table if not exists public.artifacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  artifact_type text not null check (artifact_type in (
    'video','script','source_log','rights_manifest','product','product_preview','sales_page','report','other'
  )),
  artifact_id text not null,
  version text not null,
  storage_path text,
  content jsonb not null default '{}'::jsonb,
  qa_status text not null default 'pending' check (qa_status in ('pending','pass','fail','needs_expert_review')),
  rights_cleared boolean not null default false,
  created_at timestamptz not null default now(),
  unique(owner_id, artifact_id, version)
);

create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  artifact_id text not null,
  artifact_version text not null,
  decision text not null check (decision in ('approved','rejected','changes_requested')),
  decision_notes text,
  decided_at timestamptz not null default now()
);

create index if not exists approvals_artifact_idx
  on public.approvals(owner_id, artifact_id, artifact_version, decided_at desc);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  actor text not null,
  event_type text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_owner_created_idx
  on public.audit_events(owner_id, created_at desc);

create table if not exists public.metrics_snapshots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  platform text not null,
  content_id text not null,
  captured_at timestamptz not null default now(),
  metrics jsonb not null default '{}'::jsonb,
  source text not null default 'manual'
);

create index if not exists metrics_content_captured_idx
  on public.metrics_snapshots(owner_id, platform, content_id, captured_at desc);

create table if not exists public.commerce_transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_transaction_id text,
  product_id text,
  currency text not null,
  gross_amount numeric(14,2) not null default 0,
  fees numeric(14,2) not null default 0,
  refunds numeric(14,2) not null default 0,
  net_amount numeric(14,2) not null default 0,
  status text not null check (status in ('pending','paid','refunded','disputed','payout_pending','settled')),
  settled_at timestamptz,
  raw_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists commerce_owner_status_idx
  on public.commerce_transactions(owner_id, status, created_at desc);

-- Row-level security: owner can read their records. Writes should be made by
-- trusted server-side functions using the Supabase service role, never a browser key.
alter table public.jobs enable row level security;
alter table public.artifacts enable row level security;
alter table public.approvals enable row level security;
alter table public.audit_events enable row level security;
alter table public.metrics_snapshots enable row level security;
alter table public.commerce_transactions enable row level security;

create policy "owner reads own jobs" on public.jobs
  for select using (auth.uid() = owner_id);
drop policy if exists "owner queues own jobs" on public.jobs;
create policy "owner queues own jobs" on public.jobs
  for insert with check (auth.uid() = owner_id);
create policy "owner reads own artifacts" on public.artifacts
  for select using (auth.uid() = owner_id);
create policy "owner reads own approvals" on public.approvals
  for select using (auth.uid() = owner_id);
create policy "owner reads own audit events" on public.audit_events
  for select using (auth.uid() = owner_id);
create policy "owner reads own metrics" on public.metrics_snapshots
  for select using (auth.uid() = owner_id);
create policy "owner reads own transactions" on public.commerce_transactions
  for select using (auth.uid() = owner_id);
