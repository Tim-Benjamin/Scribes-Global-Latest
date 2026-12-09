import type { LatestPostItem } from "../../../lib/supabase/queries/home";
import { storageUrl } from "../../../lib/supabase/storage";
import { formatShortDate } from "../../../lib/events/format";
import SectionHead from "../../../fx/SectionHead";
import HoverList from "../../../fx/HoverList";
import RollButton from "../../../fx/RollButton";
import { HOME_STORIES } from "../../../content/home";

interface HomeStoriesProps {
  posts: LatestPostItem[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export default function HomeStories({ posts, loading, error, onRetry }: HomeStoriesProps) {
  const list = Array.isArray(posts) ? posts : [];
  if (!loading && !error && list.length === 0) return null;

  return (
    <section className="hs-stories section" data-theme="paper" aria-labelledby="hst-title">
      <div className="wrap">
        <SectionHead
          id="hst-title"
          kicker={HOME_STORIES.kicker}
          title={HOME_STORIES.title}
          size="xl"
          action={<RollButton to="/blog" variant="outline" cursor="Stories">{HOME_STORIES.all}</RollButton>}
        />
        {loading ? (
          <div className="skeleton" style={{ height: "18rem" }} aria-label="Loading stories" />
        ) : error ? (
          <div className="state-note" role="alert">
            <p><strong>{HOME_STORIES.errorTitle}</strong></p>
            <p>{HOME_STORIES.errorCopy}</p>
            <button type="button" onClick={onRetry}>Try again</button>
          </div>
        ) : (
          <HoverList
            items={list.map((post) => ({
              key: String(post.id),
              title: post.title ?? "Untitled",
              to: `/blog/${post.slug}`,
              image: storageUrl("blog-media", post.featured_image),
              meta: (
                <>
                  {post.category ? <span className="hl-cat">{post.category}</span> : null}
                  <time className="hl-date" dateTime={post.published_at ?? undefined}>{formatShortDate(post.published_at)}</time>
                </>
              ),
              aside: post.reading_time ? `${post.reading_time} min read` : post.author_name,
            }))}
          />
        )}
      </div>
    </section>
  );
}
