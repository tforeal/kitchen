-- Tyler & Daisey's Kitchen — run this once in Supabase: SQL Editor → New query → paste → Run.

-- 1) One table holds everything the app saves (favorites, notes, made-it log, plan, list, added recipes, edits).
create table if not exists public.docs (
  path        text primary key check (path ~ '^[a-z]+/[A-Za-z0-9_.:@+~-]+$'),
  data        jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid()
);
alter table public.docs enable row level security;

-- Only signed-in people can read or write. Sign-ups are turned off, so that means only the two of you.
drop policy if exists "household read"   on public.docs;
drop policy if exists "household insert" on public.docs;
drop policy if exists "household update" on public.docs;
drop policy if exists "household delete" on public.docs;
create policy "household read"   on public.docs for select to authenticated using (true);
create policy "household insert" on public.docs for insert to authenticated with check (true);
create policy "household update" on public.docs for update to authenticated using (true) with check (true);
create policy "household delete" on public.docs for delete to authenticated using (true);

-- Live sync between both phones.
alter table public.docs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- 2) Recipe photos. Files get random names; only signed-in people can upload or remove them.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;
drop policy if exists "household upload" on storage.objects;
drop policy if exists "household change" on storage.objects;
drop policy if exists "household remove" on storage.objects;
create policy "household upload" on storage.objects for insert to authenticated with check (bucket_id = 'photos');
create policy "household change" on storage.objects for update to authenticated using (bucket_id = 'photos');
create policy "household remove" on storage.objects for delete to authenticated using (bucket_id = 'photos');

-- 3) What you'd already saved in the Claude version.
insert into public.docs (path, data) values
  ('meta/choc-banana-bread', '{"made":[{"d":"2026-11-28","by":"Tyler"}]}'),
  ('meta/salsa',             '{"made":[{"d":"2026-11-28","by":"Tyler"}]}')
on conflict (path) do nothing;
