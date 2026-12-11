-- Page backgrounds chosen in the admin (Events hero, Media hero) and
-- Scribes Moments (status / stories). Safe to run more than once.

-- 1. Page media ---------------------------------------------------------------
-- One row per place on the site that shows an admin-chosen background:
--   'media-hero'           — top of /media
--   'event-hero:<event id>' — each signature event slide on /events
create table if not exists public.page_media (
  key        varchar(80) primary key,
  kind       varchar(10) not null check (kind in ('image', 'video', 'youtube')),
  url        text not null,           -- storage path in general-media, absolute URL, or YouTube link
  poster     text,                    -- optional still shown while a video loads
  overlay    smallint not null default 55 check (overlay between 0 and 90),
  updated_at timestamptz not null default now()
);

alter table public.page_media enable row level security;

drop policy if exists "public read" on public.page_media;
create policy "public read" on public.page_media
  for select to anon, authenticated using (true);

drop policy if exists "admin manage" on public.page_media;
create policy "admin manage" on public.page_media
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 2. Scribes Moments ------------------------------------------------------------
create table if not exists public.moment_groups (
  id          bigint generated always as identity primary key,
  title       varchar(80) not null,
  cover_path  text,                    -- storage path in general-media (falls back to first item)
  expires_at  timestamptz not null default (now() + interval '1 day'),
  pinned      boolean not null default false,   -- pinned groups never expire (like Highlights)
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.moment_items (
  id          bigint generated always as identity primary key,
  group_id    bigint not null references public.moment_groups(id) on delete cascade,
  kind        varchar(10) not null check (kind in ('image', 'video', 'text')),
  url         text,                    -- storage path in general-media (image/video)
  body        text,                    -- the words of a text status
  background  varchar(20),             -- text status colour: purple | magenta | cyan | ink
  caption     text,
  sort_order  integer not null default 0,
  view_count  integer not null default 0,
  created_at  timestamptz not null default now(),
  constraint moment_items_content check (
    (kind = 'text' and body is not null and length(trim(body)) > 0)
    or (kind <> 'text' and url is not null)
  )
);

create index if not exists moment_items_group_idx on public.moment_items (group_id, sort_order);
create index if not exists moment_groups_live_idx on public.moment_groups (pinned, expires_at);

alter table public.moment_groups enable row level security;
alter table public.moment_items enable row level security;

-- Visitors see groups that are pinned or haven't expired; admins see all.
drop policy if exists "public read" on public.moment_groups;
create policy "public read" on public.moment_groups
  for select to anon, authenticated
  using (pinned or expires_at > now() or (select public.is_admin()));

drop policy if exists "admin manage" on public.moment_groups;
create policy "admin manage" on public.moment_groups
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "public read" on public.moment_items;
create policy "public read" on public.moment_items
  for select to anon, authenticated
  using (exists (
    select 1 from public.moment_groups g
    where g.id = group_id and (g.pinned or g.expires_at > now() or (select public.is_admin()))
  ));

drop policy if exists "admin manage" on public.moment_items;
create policy "admin manage" on public.moment_items
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 3. View counts ----------------------------------------------------------------
-- Visitors can't update moment_items, so a view is recorded through this
-- function, which only ever adds 1 to a live item. The site calls it once per
-- item per device.
create or replace function public.record_moment_view(p_item_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.moment_items i
     set view_count = i.view_count + 1
   where i.id = p_item_id
     and exists (
       select 1 from public.moment_groups g
        where g.id = i.group_id and (g.pinned or g.expires_at > now())
     );
$$;

revoke all on function public.record_moment_view(bigint) from public;
grant execute on function public.record_moment_view(bigint) to anon, authenticated;
