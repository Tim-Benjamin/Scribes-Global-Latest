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
