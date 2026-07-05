-- Run this in the Supabase SQL editor for your project.

create extension if not exists "pgcrypto";

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Untitled Report',
  report_text text not null,
  analysis text,
  model_used text,
  biomarkers jsonb not null default '[]',
  health_score int,
  chat_history jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reports_user_id_idx on public.reports (user_id);

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
before update on public.reports
for each row execute procedure public.set_updated_at();

-- Row Level Security: users can only access their own reports
alter table public.reports enable row level security;

drop policy if exists "Users can manage their own reports" on public.reports;
create policy "Users can manage their own reports"
on public.reports
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
