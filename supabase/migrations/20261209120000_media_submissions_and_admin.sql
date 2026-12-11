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
