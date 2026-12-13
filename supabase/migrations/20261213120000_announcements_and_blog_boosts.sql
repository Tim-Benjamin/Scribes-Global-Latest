-- Homepage notices (the corner deck shown on every page) and admin boosts for
-- blog view / like counts. Safe to run more than once.

-- 1. Announcements ---------------------------------------------------------------
-- kind:   image_text (photo + words), text (coloured card), image (a finished flyer)
-- label:  event | chapters | heads_up   (the little tag on the card)
-- A notice is live when published, started and not ended.
create table if not exists public.announcements (
  id              bigint generated always as identity primary key,
  kind            varchar(12) not null default 'image_text' check (kind in ('image_text', 'text', 'image')),
  label           varchar(12) not null default 'heads_up' check (label in ('event', 'chapters', 'heads_up')),
  title           varchar(120),
  body            text,
  meta            varchar(120),                 -- short line under the text, e.g. "24 Jan · Accra"
  image_path      text,                         -- storage path in general-media, or an absolute URL
  image_alt       text,                         -- what the flyer says, for screen readers
  background      varchar(10) not null default 'purple' check (background in ('purple', 'magenta', 'cyan', 'ink')),
  event_id        bigint references public.events(id) on delete set null,
  chapter_scope   varchar(10) check (chapter_scope in ('all', 'selected')),
  chapter_ids     bigint[] not null default '{}',
  primary_label   varchar(40),
  primary_url     text,
  secondary_label varchar(40),
  secondary_url   text,
  published       boolean not null default false,
  starts_at       timestamptz not null default now(),
  ends_at         timestamptz,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint announcements_content check (
    (kind = 'image' and image_path is not null)
    or (kind = 'text' and title is not null and length(trim(title)) > 0)
    or (kind = 'image_text' and image_path is not null and title is not null and length(trim(title)) > 0)
  ),
  constraint announcements_window check (ends_at is null or ends_at > starts_at)
);

create index if not exists announcements_live_idx on public.announcements (published, starts_at, ends_at);

alter table public.announcements enable row level security;

drop policy if exists "public read" on public.announcements;
create policy "public read" on public.announcements
  for select to anon, authenticated
  using (
    (published and starts_at <= now() and (ends_at is null or ends_at > now()))
    or (select public.is_admin())
  );

drop policy if exists "admin manage" on public.announcements;
create policy "admin manage" on public.announcements
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 2. Blog boosts -------------------------------------------------------------------
-- Extra views / likes an admin adds on top of the real counts. The site shows
-- real + boost; the real counts in blog_posts are never changed by a boost.
create table if not exists public.blog_post_boosts (
  post_id    bigint primary key references public.blog_posts(id) on delete cascade,
  views      integer not null default 0 check (views >= 0),
  likes      integer not null default 0 check (likes >= 0),
  updated_at timestamptz not null default now()
);

alter table public.blog_post_boosts enable row level security;

drop policy if exists "public read" on public.blog_post_boosts;
create policy "public read" on public.blog_post_boosts
  for select to anon, authenticated using (true);

drop policy if exists "admin manage" on public.blog_post_boosts;
create policy "admin manage" on public.blog_post_boosts
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Visitors record a read through increment_post_views (already in the
-- database). Make sure the site's anonymous visitors are allowed to call it.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'increment_post_views'
  loop
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
end $$;
