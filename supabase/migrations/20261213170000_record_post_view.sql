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
