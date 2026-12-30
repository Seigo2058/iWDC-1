-- Signed-in users' scan history (web/md/recent-scans.md 3.5). One row per scan;
-- foods is the same snapshot the app keeps in Local Storage.
create table public.user_scan_history (
  user_id integer not null references public.users (user_id) on delete cascade,
  scan_id text not null,
  scanned_at timestamptz not null,
  foods jsonb not null check (jsonb_typeof(foods) = 'array'),
  primary key (user_id, scan_id)
);

create index user_scan_history_recent on public.user_scan_history (user_id, scanned_at desc);

alter table public.user_scan_history enable row level security;

revoke all on public.user_scan_history from anon;
grant select, insert, update, delete on public.user_scan_history to authenticated;

create policy "user_scan_history_own_rows" on public.user_scan_history
  for all to authenticated
  using (user_id in (select u.user_id from public.users u where u.auth_user_id = (select auth.uid())))
  with check (user_id in (select u.user_id from public.users u where u.auth_user_id = (select auth.uid())));
