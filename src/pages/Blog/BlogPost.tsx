import { useCallback, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { storageUrl } from "../../lib/supabase/storage";
import { formatBlogDate } from "../../lib/supabase/queries/blog";
import { useBlogPost } from "../../hooks/useBlogPost";
import { useBlogPosts } from "../../hooks/useBlogPosts";
import { Media, Reveal, RollButton, Section, Split, gsap, useGsap } from "../../fx";
import Lightbox from "../Media/Lightbox";
import { BLOG_POST } from "../../content/blog";
import StoryList from "./StoryList";
import { LikeButton, PostStats } from "./PostReactions";
import { usePostCounts } from "./usePostCounts";
import BlogComments from "./BlogComments";
import "./blog.css";

/** gallery is a JSON column: keep only usable string paths. */
function galleryPaths(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string" && v.trim().length > 0);
}

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const { post, loading, error, refetch } = useBlogPost(slug);
  const { posts } = useBlogPosts();
  const [shot, setShot] = useState<number | null>(null);
  const closeShot = useCallback(() => setShot(null), []);
  const pageRef = useRef<HTMLDivElement>(null);
  const counts = usePostCounts(post);

  // Reading progress: the bar fills as the article body passes.
  useGsap(({ reduced, scope }) => {
    const bar = scope.querySelector<HTMLElement>(".bp-progress-fill");
    const body = scope.querySelector<HTMLElement>(".bp-article");
    if (!bar || !body) return;
    gsap.fromTo(bar, { scaleX: 0 }, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: body, start: "top 70%", end: "bottom bottom", scrub: reduced ? true : 0.3 },
    });
  }, [post?.id], pageRef);

  const gallery = useMemo(() => galleryPaths(post?.gallery)
    .map((path, i) => ({ src: storageUrl("blog-media", path), title: `${post?.title ?? ""} — ${i + 1}` }))
    .filter((g): g is { src: string; title: string } => Boolean(g.src)), [post]);

  const more = useMemo(() => posts.filter((p) => p.slug !== slug).slice(0, 4), [posts, slug]);

  if (loading) {
    return (
      <div className="page-post">
        <Section theme="paper" className="bp-loading" ariaLabel="Loading story">
          <div className="wrap bp-narrow" aria-busy="true">
            <span className="skeleton bp-sk bp-sk--a" />
            <span className="skeleton bp-sk bp-sk--b" />
            <span className="skeleton bp-sk bp-sk--c" />
          </div>
        </Section>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="page-post">
        <Section theme="paper" className="bp-missing" ariaLabelledby="bp-missing-title">
          <div className="wrap bp-missing-inner">
            <span className="bp-missing-mark" aria-hidden="true">?</span>
            <Split as="h1" id="bp-missing-title" text={BLOG_POST.notFoundTitle} by="chars" trigger="load" className="t-display" />
            <p className="t-lead bp-missing-copy">{error ?? BLOG_POST.notFoundCopy}</p>
            <div className="bp-missing-actions">
              {error ? <RollButton onClick={refetch} variant="solid" cursor="Retry">{BLOG_POST.retry}</RollButton> : null}
              <RollButton to="/blog" variant="outline" cursor="Back">{BLOG_POST.back}</RollButton>
            </div>
          </div>
        </Section>
      </div>
    );
  }

  const imageUrl = storageUrl("blog-media", post.featured_image);
  const published = formatBlogDate(post.published_at);
  const paragraphs = (post.content ?? "").split(/\n{2,}/);
  const tags = (post.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const long = post.title.length > 42;

  return (
    <div ref={pageRef} className="page-post">
      <div className="bp-progress" aria-hidden="true">
        <span className="bp-progress-fill" />
      </div>

      <article className="bp-article-wrap">
        <Section theme="paper" className="bp-hero" ariaLabelledby="bp-title">
          <div className="wrap">
            <Reveal className="bp-topline">
              <Link to="/blog" className="bp-back" data-cursor="Back">
                <span aria-hidden="true">←</span> <span className="roll" data-text={BLOG_POST.backShort}>{BLOG_POST.backShort}</span>
              </Link>
              {post.category ? <span className="bp-chip">{post.category}</span> : null}
            </Reveal>
            <Split
              as="h1"
              id="bp-title"
              text={post.title}
              by="chars"
              trigger="load"
              stagger={long ? 0.012 : 0.025}
              className={`bp-title ${long ? "bp-title--long" : ""}`}
            />
            <Reveal className="bp-meta" stagger={0.08}>
              {post.author_name ? (
                <span className="bp-meta-item bp-author">
                  <span className="bp-avatar" aria-hidden="true">{post.author_name.trim().charAt(0)}</span>
                  {post.author_name}
                </span>
              ) : null}
              {published ? <time className="bp-meta-item" dateTime={post.published_at ?? undefined}>{published}</time> : null}
              {post.reading_time ? <span className="bp-meta-item nums">{post.reading_time} {BLOG_POST.minRead}</span> : null}
              <PostStats api={counts} />
            </Reveal>
          </div>
        </Section>

        {imageUrl ? (
          <Section theme="paper" flush className="bp-figure">
            <div className="wrap">
              <Media src={imageUrl} alt="" reveal="iris" parallax={16} className="bp-figure-media" eager />
            </div>
          </Section>
        ) : null}

        <Section theme="paper" className="bp-body">
          <div className="wrap">
            <Reveal className="bp-article" stagger={0.06}>
              {paragraphs.map((paragraph, i) => (
                <p key={i} className={i === 0 ? "bp-first" : undefined}>{paragraph}</p>
              ))}
            </Reveal>
            {tags.length ? (
              <ul className="bp-tags" aria-label="Tags">
                {tags.map((t) => <li key={t}>#{t}</li>)}
              </ul>
            ) : null}
            <LikeButton api={counts} />
            <BlogComments postId={post.id} />
          </div>
        </Section>

        {gallery.length ? (
          <Section theme="night" className="bp-gallery" ariaLabelledby="bp-gallery-title">
            <div className="wrap">
              <h2 id="bp-gallery-title" className="t-h2 bp-gallery-title">{BLOG_POST.gallery}</h2>
              <div className="bp-gallery-grid">
                {gallery.map((g, i) => (
                  <button
                    key={g.src}
                    type="button"
                    className={`bp-shot bp-shot--${i % 5}`}
                    onClick={() => setShot(i)}
                    data-cursor="View"
                    aria-label={`View ${g.title}`}
                  >
                    <Media src={g.src} alt="" reveal={i % 2 ? "left" : "up"} parallax={8} className="bp-shot-media" />
                  </button>
                ))}
              </div>
            </div>
            <Lightbox items={gallery} index={shot} onClose={closeShot} onIndex={setShot} />
          </Section>
        ) : null}
      </article>

      <Section theme="purple" className={`bp-more ${more.length ? "" : "bp-more--solo"}`} ariaLabelledby={more.length ? "bp-more-title" : undefined}>
        <div className="wrap">
          <div className="bp-more-head">
            {more.length ? <Split as="h2" id="bp-more-title" text={BLOG_POST.more} className="t-display" effect="tilt" /> : null}
            <RollButton to="/blog" variant="light" size="lg" cursor="Back">{BLOG_POST.back}</RollButton>
          </div>
          {more.length ? <StoryList posts={more} minRead={BLOG_POST.minRead} /> : null}
        </div>
      </Section>
    </div>
  );
}
