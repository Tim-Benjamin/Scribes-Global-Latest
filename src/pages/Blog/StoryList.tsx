import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gsap, isTouchDevice, prefersReducedMotion } from "../../fx";
import { formatBlogDate, formatCount } from "../../lib/supabase/queries/blog";
import { storageUrl } from "../../lib/supabase/storage";

export interface StoryListPost {
  id: number | null;
  slug: string | null;
  title: string | null;
  excerpt?: string | null;
  featured_image: string | null;
  category: string | null;
  published_at: string | null;
  reading_time?: number | null;
  author_name: string | null;
  views?: number | null;
  likes?: number | null;
}

/**
 * Editorial story index (HoverList's sibling, with room for the
 * excerpt). Hovering a row floats its picture beside the pointer and
 * dims the others; touch screens get an inline thumbnail.
 */
export default function StoryList({ posts, minRead }: { posts: StoryListPost[]; minRead: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const float = floatRef.current;
    if (!float || isTouchDevice() || prefersReducedMotion()) return undefined;
    const xTo = gsap.quickTo(float, "x", { duration: 0.65, ease: "power3.out" });
    const yTo = gsap.quickTo(float, "y", { duration: 0.65, ease: "power3.out" });
    const rTo = gsap.quickTo(float, "rotate", { duration: 0.9, ease: "power3.out" });
    let lastX = 0;
    const move = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      rTo(gsap.utils.clamp(-14, 14, (e.clientX - lastX) * 0.6));
      lastX = e.clientX;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useEffect(() => {
    const float = floatRef.current;
    if (!float || prefersReducedMotion()) return;
    gsap.to(float, {
      scale: active === null ? 0 : 1,
      opacity: active === null ? 0 : 1,
      duration: 0.6,
      ease: active === null ? "power3.in" : "back.out(1.6)",
      overwrite: "auto",
    });
  }, [active]);

  return (
    <div ref={rootRef} className="hl bl-list" onPointerLeave={() => setActive(null)}>
      <ul className="hl-list">
        {posts.map((post, i) => {
          const image = storageUrl("blog-media", post.featured_image);
          const date = formatBlogDate(post.published_at);
          return (
            <li key={post.id ?? post.slug ?? i}>
              <Link
                to={`/blog/${post.slug}`}
                className={`hl-row bl-row ${active !== null && active !== i ? "is-dim" : ""}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                data-cursor="Read"
              >
                {image ? (
                  <span className="hl-thumb" aria-hidden="true"><img src={image} alt="" loading="lazy" /></span>
                ) : null}
                <span className="hl-meta">
                  {post.category ? <span className="bl-cat">{post.category}</span> : null}
                  {date ? <time className="bl-date" dateTime={post.published_at ?? undefined}>{date}</time> : null}
                </span>
                <span className="bl-row-main">
                  <span className="hl-title">{post.title}</span>
                  {post.excerpt ? <span className="bl-excerpt">{post.excerpt}</span> : null}
                </span>
                <span className="hl-aside">
                  {post.author_name ? <span className="bl-author">{post.author_name}</span> : null}
                  {post.reading_time ? <span className="nums">{post.reading_time} {minRead}</span> : null}
                  {post.views != null ? (
                    <span className="bl-counts nums">
                      {formatCount(post.views)} {post.views === 1 ? "view" : "views"} · {formatCount(post.likes)} {post.likes === 1 ? "like" : "likes"}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div ref={floatRef} className="hl-float" aria-hidden="true">
        {posts.map((post, i) => {
          const image = storageUrl("blog-media", post.featured_image);
          return (
            <div key={post.id ?? post.slug ?? i} className={`hl-float-img ${active === i ? "is-on" : ""}`}>
              {image ? <img src={image} alt="" /> : <div className="media-fallback" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
