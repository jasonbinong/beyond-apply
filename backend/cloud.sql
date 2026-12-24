-- Run in a new Supabase project before enabling the browser client.
create table public.career_workspaces (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1 check (revision > 0),
 payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 2000000),
 updated_at timestamptz not null default now()
);
alter table public.career_workspaces enable row level security;
revoke all on public.career_workspaces from anon, authenticated;
grant select, insert, update, delete on public.career_workspaces to authenticated;
create policy own_workspace on public.career_workspaces
 for all to authenticated using ((select auth.uid()) = owner_id)
 with check ((select auth.uid()) = owner_id);
