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
