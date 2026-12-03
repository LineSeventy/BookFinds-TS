create table if not exists public.bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  isbn text not null,
  created_at timestamptz not null default now(),
  constraint bookmarks_user_id_isbn_key unique (user_id, isbn)
);

alter table public.bookmarks enable row level security;
grant select, insert, delete on public.bookmarks to authenticated;

drop policy if exists bookmarks_select_own on public.bookmarks;
create policy bookmarks_select_own
  on public.bookmarks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists bookmarks_insert_own on public.bookmarks;
create policy bookmarks_insert_own
  on public.bookmarks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists bookmarks_delete_own on public.bookmarks;
create policy bookmarks_delete_own
  on public.bookmarks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
