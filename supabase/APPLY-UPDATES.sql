-- ============================================================
-- Scribes Global — database updates (December 2026)
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run more than once (also if you ran an earlier version).
-- Only adds things; deletes no data.
-- ============================================================

begin;

-- Ministry pages: dedicated public page per ministry (Scribes Poetry,
-- Scribes Worship, Scribes Khoros, ...) managed from the admin dashboard.
-- Additive only: keeps the legacy `ministries` columns (ministry_name,
-- slug, description, image, leader_id) and their meaning.

-- 1. Richer ministry record --------------------------------------------------
alter table public.ministries
  add column if not exists short_name     varchar(60),
  add column if not exists discipline     varchar(120),
  add column if not exists tagline        text,
  add column if not exists story          text,
  add column if not exists hero_video_url text,
  add column if not exists theme          varchar(20) not null default 'purple',
  add column if not exists founded_on     date,
  add column if not exists sort_order     integer not null default 0,
  add column if not exists status         public.active_status not null default 'active',
  add column if not exists updated_at     timestamptz not null default now();

alter table public.ministries
  drop constraint if exists ministries_theme_check,
  add constraint ministries_theme_check check (theme in ('purple', 'cyan', 'magenta'));

comment on column public.ministries.description    is 'Short summary shown on cards (About, Ministries, Home).';
comment on column public.ministries.story          is 'Long-form text for the ministry page. Blank line = new paragraph.';
comment on column public.ministries.image          is 'Cover image: storage path in ministry-media, or an absolute URL.';
comment on column public.ministries.hero_video_url is 'Optional hero loop: storage path in ministry-media, or an absolute URL.';

-- Shared "touch updated_at" trigger function. Created here too so this
-- migration doesn't depend on it already existing in the live database.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.ministries;
create trigger set_updated_at before update on public.ministries
  for each row execute function public.set_updated_at();

-- Visitors only see active ministries; admins see everything.
drop policy if exists "public read" on public.ministries;
create policy "public read" on public.ministries
  for select to anon, authenticated
  using (status = 'active' or (select public.is_admin()));

-- Admins create, edit and delete ministries from the dashboard.
drop policy if exists "admin manage" on public.ministries;
create policy "admin manage" on public.ministries
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 2. Gallery: images, uploaded videos and YouTube links per ministry ---------
create table if not exists public.ministry_media (
  id           bigint generated always as identity primary key,
  ministry_id  bigint not null references public.ministries(id) on delete cascade,
  kind         varchar(10) not null check (kind in ('image', 'video', 'youtube')),
  url          text not null,          -- storage path in ministry-media, absolute URL, or YouTube URL
  caption      text,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists ministry_media_ministry_idx
  on public.ministry_media (ministry_id, sort_order);

alter table public.ministry_media enable row level security;

drop policy if exists "public read" on public.ministry_media;
create policy "public read" on public.ministry_media
  for select to anon, authenticated
  using (exists (
    select 1 from public.ministries m
    where m.id = ministry_id and (m.status = 'active' or (select public.is_admin()))
  ));

drop policy if exists "admin manage" on public.ministry_media;
create policy "admin manage" on public.ministry_media
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 3. Storage bucket for ministry uploads --------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ministry-media', 'ministry-media', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/avif','image/gif','video/mp4','video/webm']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ministry media admin insert" on storage.objects;
create policy "ministry media admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'ministry-media' and (select public.is_admin()));

drop policy if exists "ministry media admin update" on storage.objects;
create policy "ministry media admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'ministry-media' and (select public.is_admin()))
  with check (bucket_id = 'ministry-media' and (select public.is_admin()));

drop policy if exists "ministry media admin delete" on storage.objects;
create policy "ministry media admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'ministry-media' and (select public.is_admin()));

drop policy if exists "ministry media admin list" on storage.objects;
create policy "ministry media admin list" on storage.objects
  for select to authenticated
  using (bucket_id = 'ministry-media' and (select public.is_admin()));

-- 4. Seed the three ministries with the copy already on the site -------------
-- `slug` is NOT NULL with no default, so it must be listed (leaving it out
-- made this whole migration fail and roll back). The three rows already
-- exist from the old site, so on conflict fill in the new fields — but only
-- for rows nobody has edited in the new admin yet (short_name still null).
insert into public.ministries
  (ministry_name, slug, short_name, discipline, tagline, description, image, theme, sort_order, founded_on)
values
  ('Scribes Poetry', 'scribes-poetry', 'Poetry', 'Spoken Word / Poetry',
   'Words shaped with truth. Voices carrying Christ.',
   'Established as the initial step in fulfilling our mission, spreading the gospel through poetry, spoken word and short stories. The first official meeting was held on May 22nd, 2017.',
   'https://static.wixstatic.com/media/521bf8_dda9d495fdf54dffaeb6b90d070166e7~mv2.jpg/v1/fill/w_966,h_644,al_c,q_85,usm_0.66_1.00_0.01,enc_auto/521bf8_dda9d495fdf54dffaeb6b90d070166e7~mv2.jpg',
   'purple', 1, '2017-05-22'),
  ('Scribes Worship', 'scribes-worship', 'Worship', 'Music / Worship',
   'Sound becomes surrender. Music becomes ministry.',
   'Overwhelmed by the gift of salvation found in Jesus, we have a heart for authentic worship — making room for believers to intimately fellowship with God through music and song.',
   null,
   'cyan', 2, null),
  ('Scribes Khoros', 'scribes-khoros', 'Khoros', 'Dance / Movement',
   'Faith expressed beyond words through movement.',
   'Movement as a form of worship and expression interpreting Scripture. We seek to raise up a generation of worshippers who will dance before the Lord with all their hearts, souls and minds.',
   null,
   'magenta', 3, null)
on conflict (slug) do update
  set short_name  = excluded.short_name,
      discipline  = excluded.discipline,
      tagline     = excluded.tagline,
      description = excluded.description,
      image       = coalesce(public.ministries.image, excluded.image),
      theme       = excluded.theme,
      sort_order  = excluded.sort_order,
      founded_on  = coalesce(public.ministries.founded_on, excluded.founded_on)
  where public.ministries.short_name is null;

-- Media page: "Share your creative work" + admin management of the Media page.
-- Safe to run more than once (every step is "if not exists" / drop-then-create).

-- 1. Storage buckets ----------------------------------------------------------
-- Private bucket for submissions awaiting review. Files arrive through a
-- one-time signed upload URL issued by the media-upload-url function.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media-submissions', 'media-submissions', false, 52428800,
  array[
    'image/jpeg','image/png','image/webp','image/avif','image/gif','image/heic',
    'video/mp4','video/webm','video/quicktime',
    'audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/ogg','audio/webm',
    'application/pdf'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = greatest(coalesce(storage.buckets.file_size_limit, 0), excluded.file_size_limit),
      allowed_mime_types = excluded.allowed_mime_types;

-- Public bucket approved work is copied into (so the site can show it).
insert into storage.buckets (id, name, public, file_size_limit)
values ('general-media', 'general-media', true, 52428800)
on conflict (id) do update
  set public = true,
      file_size_limit = case
        when storage.buckets.file_size_limit is null then null
        else greatest(storage.buckets.file_size_limit, excluded.file_size_limit)
      end,
      -- Approved submissions can be any of the submission types.
      allowed_mime_types = null;

-- Admins review private submissions (preview, move on approve, delete on reject).
drop policy if exists "media submissions admin read" on storage.objects;
create policy "media submissions admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'media-submissions' and (select public.is_admin()));

-- (insert: "Unpublish" moves an approved file back into the private bucket)
drop policy if exists "media submissions admin insert" on storage.objects;
create policy "media submissions admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media-submissions' and (select public.is_admin()));

drop policy if exists "media submissions admin delete" on storage.objects;
create policy "media submissions admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media-submissions' and (select public.is_admin()));

drop policy if exists "general media admin insert" on storage.objects;
create policy "general media admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'general-media' and (select public.is_admin()));

drop policy if exists "general media admin update" on storage.objects;
create policy "general media admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'general-media' and (select public.is_admin()))
  with check (bucket_id = 'general-media' and (select public.is_admin()));

drop policy if exists "general media admin delete" on storage.objects;
create policy "general media admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'general-media' and (select public.is_admin()));

-- 2. Submissions table: admins moderate, feature and order ------------------
alter table public.media_content enable row level security;

drop policy if exists "admin manage" on public.media_content;
create policy "admin manage" on public.media_content
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 3. Media page content the admin can now edit -------------------------------
-- (featured video, hashtags, Instagram/TikTok slots, follower counts)
do $$
declare
  t text;
begin
  foreach t in array array['media_featured_video', 'media_hashtags', 'instagram_manual_posts', 'tiktok_featured', 'social_media_stats']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "admin manage" on public.%I', t);
    execute format(
      'create policy "admin manage" on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      t
    );
  end loop;
end $$;

-- Slots and platforms the admin screens edit in place.
insert into public.instagram_manual_posts (slot, post_url, caption)
select s, null, null from generate_series(1, 6) as s
where not exists (select 1 from public.instagram_manual_posts p where p.slot = s);

insert into public.tiktok_featured (slot, video_url)
select s, null from generate_series(1, 4) as s
where not exists (select 1 from public.tiktok_featured p where p.slot = s);

insert into public.social_media_stats (platform, follower_count)
select p, 0 from unnest(array['youtube', 'instagram', 'facebook', 'twitter', 'tiktok']) as p
where not exists (select 1 from public.social_media_stats s where s.platform = p);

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


-- Story view counter that visitors can actually use.
-- The old increment_post_views runs with the visitor's own rights, and
-- visitors may not change blog_posts, so reads were never counted. This one
-- runs with the owner's rights but can only add 1 to a published story.
create or replace function public.record_post_view(p_post_id bigint)
returns integer
language sql
security definer
set search_path = public
as $$
  update public.blog_posts
     set views = coalesce(views, 0) + 1
   where id = p_post_id
     and status = 'published'
  returning views;
$$;

revoke all on function public.record_post_view(bigint) from public;
grant execute on function public.record_post_view(bigint) to anon, authenticated;


-- 1. Story likes that work without the like-post Edge Function.
--    The function needed a DEVICE_HASH_SALT secret; without it every like
--    failed with "Something went wrong". This does the same job inside the
--    database: one like per device (or per signed-in member), stored only as
--    a salted hash, and keeps blog_posts.likes in step.
-- 2. Lets staff read and manage event registrations and RSVPs in the admin.
-- Safe to run more than once.

-- A private salt for hashing device ids. RLS is on with no policies, so no
-- visitor or admin can read it through the API; only the function below can.
create table if not exists public.app_secrets (
  name  text primary key,
  value text not null
);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;

insert into public.app_secrets (name, value)
values ('device_hash_salt', md5(random()::text || clock_timestamp()::text) || md5(random()::text))
on conflict (name) do nothing;

create or replace function public.set_post_like(p_post_id bigint, p_device_id text, p_like boolean)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mode    text;
  v_user    uuid := auth.uid();
  v_salt    text;
  v_hash    text;
  v_exists  boolean;
  v_likes   integer;
begin
  begin
    v_mode := coalesce(public.get_site_settings()::json ->> 'likes_mode', 'anonymous');
  exception when others then
    v_mode := 'anonymous';
  end;
  if v_mode = 'hidden' then
    raise exception 'likes_disabled' using errcode = 'P0001';
  end if;
  if v_user is null and v_mode = 'members_only' then
    raise exception 'sign_in_required' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.blog_posts where id = p_post_id and status = 'published') then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  if v_user is null then
    if p_device_id is null or p_device_id !~ '^[A-Za-z0-9_-]{16,128}$' then
      raise exception 'bad_device' using errcode = 'P0001';
    end if;
    select value into v_salt from public.app_secrets where name = 'device_hash_salt';
    v_hash := encode(sha256(convert_to(v_salt || ':' || p_device_id, 'UTF8')), 'hex');
    select exists (select 1 from public.blog_likes where post_id = p_post_id and device_hash = v_hash) into v_exists;
    if p_like and not v_exists then
      insert into public.blog_likes (post_id, device_hash) values (p_post_id, v_hash);
    elsif not p_like and v_exists then
      delete from public.blog_likes where post_id = p_post_id and device_hash = v_hash;
    end if;
  else
    select exists (select 1 from public.blog_likes where post_id = p_post_id and user_id = v_user) into v_exists;
    if p_like and not v_exists then
      insert into public.blog_likes (post_id, user_id) values (p_post_id, v_user);
    elsif not p_like and v_exists then
      delete from public.blog_likes where post_id = p_post_id and user_id = v_user;
    end if;
  end if;

  select count(*) into v_likes from public.blog_likes where post_id = p_post_id;
  update public.blog_posts set likes = v_likes where id = p_post_id and likes is distinct from v_likes;

  return json_build_object('liked', p_like, 'likes', v_likes);
end;
$$;

revoke all on function public.set_post_like(bigint, text, boolean) from public;
grant execute on function public.set_post_like(bigint, text, boolean) to anon, authenticated;

-- Staff can see, check in and remove registrations and RSVPs.

drop policy if exists "staff read registrations" on public.event_registrations;
create policy "staff read registrations" on public.event_registrations
  for select to authenticated using ((select public.is_staff()));
drop policy if exists "staff update registrations" on public.event_registrations;
create policy "staff update registrations" on public.event_registrations
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "staff delete registrations" on public.event_registrations;
create policy "staff delete registrations" on public.event_registrations
  for delete to authenticated using ((select public.is_staff()));

drop policy if exists "staff read rsvps" on public.event_rsvps;
create policy "staff read rsvps" on public.event_rsvps
  for select to authenticated using ((select public.is_staff()));
drop policy if exists "staff delete rsvps" on public.event_rsvps;
create policy "staff delete rsvps" on public.event_rsvps
  for delete to authenticated using ((select public.is_staff()));

commit;
