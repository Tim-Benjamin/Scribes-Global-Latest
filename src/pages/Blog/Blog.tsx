import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { storageUrl } from "../../lib/supabase/storage";
import { formatBlogDate, formatCount } from "../../lib/supabase/queries/blog";
import { useBlogPosts } from "../../hooks/useBlogPosts";
import {
  Badge, Marquee, Media, Reveal, RollButton, Section, Split, gsap, prefersReducedMotion, useGsap,
} from "../../fx";
import { BLOG_INDEX, BLOG_POST } from "../../content/blog";
import StoryList from "./StoryList";
import "./blog.css";

export default function Blog() {
  const { posts, loading, error, refetch } = useBlogPosts();
  const [category, setCategory] = useState<string>("all");
  const listRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLElement>(null);

  const lead = posts[0] ?? null;
  const categories = useMemo(
    () => Array.from(new Set(posts.map((p) => p.category).filter((c): c is string => Boolean(c)))),
    [posts],
  );
  const listed = category === "all" ? posts.slice(1) : posts.filter((p) => p.category === category);

  // Rows rise in again whenever the filter changes.
  useLayoutEffect(() => {
    const root = listRef.current;
    if (!root || prefersReducedMotion() || category === "all") return;
    gsap.fromTo(root.querySelectorAll(".hl-list li"), { opacity: 0, y: 40 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.8, ease: "sg.out" });
  }, [category]);

  // Lead story: the picture opens wider as it scrolls through the viewport.
  useGsap(({ reduced, scope }) => {
    const frame = scope.querySelector<HTMLElement>(".bl-lead-frame");
    if (reduced || !frame) return;
    gsap.fromTo(frame, { clipPath: "inset(0% 7% 0% 7% round 40px)" }, {
      clipPath: "inset(0% 0% 0% 0% round 0px)",
      ease: "none",
      scrollTrigger: { trigger: frame, start: "top 90%", end: "center 45%", scrub: true },
    });
  }, [lead?.id], leadRef);

  const leadImage = lead ? storageUrl("blog-media", lead.featured_image) : null;
  const leadDate = lead ? formatBlogDate(lead.published_at) : null;

  return (
    <div className="page-blog">
      <Section theme="paper" className="bl-hero" ariaLabelledby="bl-title">
        <div className="wrap bl-hero-inner">
          <h1 id="bl-title" className="bl-title">
            <Split as="span" text={BLOG_INDEX.title.replace(" from", "\nfrom")} by="chars" trigger="load" effect="rise" className="bl-title-main" />
            <Split as="span" text={BLOG_INDEX.titleAccent} by="chars" trigger="load" effect="drop" delay={0.35} className="bl-title-accent" />
          </h1>
          <div className="bl-hero-side">
            <Reveal><p className="t-lead bl-intro">{BLOG_INDEX.intro}</p></Reveal>
            <Badge text="Write ✦ Reflect ✦ Share ✦ " className="bl-badge">
              <span aria-hidden="true">↓</span>
            </Badge>
          </div>
        </div>
      </Section>

      {loading ? (
        <Section theme="paper" flush className="bl-state" ariaLabel={BLOG_INDEX.loadingLabel}>
          <div className="wrap bl-skeleton" aria-busy="true">
            <div className="skeleton bl-skeleton-lead" />
            {[0, 1, 2].map((i) => <div key={i} className="skeleton bl-skeleton-row" />)}
          </div>
        </Section>
      ) : null}

      {!loading && error ? (
        <Section theme="paper" flush className="bl-state">
          <div className="wrap">
            <div className="bl-note" role="alert">
              <p className="t-lead">{error}</p>
              <RollButton onClick={refetch} variant="solid" cursor="Retry">{BLOG_INDEX.retry}</RollButton>
            </div>
          </div>
        </Section>
      ) : null}

      {!loading && !error && posts.length === 0 ? (
        <Section theme="paper" flush className="bl-state bl-empty">
          <div className="wrap bl-empty-inner">
            <span className="bl-empty-mark" aria-hidden="true">✦</span>
            <Split as="p" text={BLOG_INDEX.empty} className="t-h1 bl-empty-text" effect="blur" />
          </div>
        </Section>
      ) : null}

      {!loading && !error && lead ? (
        <>
          <Section ref={leadRef} theme="paper" flush className="bl-lead" ariaLabelledby="bl-lead-title">
            <div className="wrap">
              <Link to={`/blog/${lead.slug}`} className="bl-lead-link" data-cursor="Read" aria-labelledby="bl-lead-title">
                <div className="bl-lead-frame">
                  <Media src={leadImage} alt="" reveal="iris" parallax={14} className="bl-lead-media" eager>
                    {!leadImage ? <span className="bl-placeholder" aria-hidden="true">{BLOG_INDEX.placeholder}</span> : null}
                  </Media>
                  <span className="bl-lead-flag">{BLOG_INDEX.latest}</span>
                </div>
              </Link>
              <div className="bl-lead-copy">
                <div className="bl-lead-meta">
                  {lead.category ? <span className="bl-chip">{lead.category}</span> : null}
                  {leadDate ? <time dateTime={lead.published_at ?? undefined}>{leadDate}</time> : null}
                  {lead.author_name ? <span>{lead.author_name}</span> : null}
                  <span className="nums">{formatCount(lead.views)} views · {formatCount(lead.likes)} likes</span>
                </div>
                <Split as="h2" id="bl-lead-title" text={lead.title ?? ""} className="t-display bl-lead-title" effect="tilt" />
                <Reveal className="bl-lead-side" stagger={0.1}>
                  {lead.excerpt ? <p className="t-lead">{lead.excerpt}</p> : null}
                  <div><RollButton to={`/blog/${lead.slug}`} size="lg" cursor="Read">{BLOG_INDEX.read}</RollButton></div>
                </Reveal>
              </div>
            </div>
          </Section>

          {posts.length > 1 ? (
            <Section theme="night" className="bl-index" ariaLabelledby="bl-index-title">
              <div className="bl-band" aria-hidden="true">
                <Marquee speed={60}>
                  <span className="bl-band-item">{BLOG_INDEX.title} <em>{BLOG_INDEX.titleAccent}</em><i>✦</i></span>
                </Marquee>
              </div>
              <div className="wrap">
                <div className="bl-index-head">
                  <h2 id="bl-index-title" className="t-h2">{BLOG_INDEX.allStories}</h2>
                  {categories.length > 1 ? (
                    <div className="bl-pills" role="group" aria-label={BLOG_INDEX.filterLabel}>
                      <button type="button" className="bl-pill" aria-pressed={category === "all"} onClick={() => setCategory("all")}>
                        {BLOG_INDEX.all}
                      </button>
                      {categories.map((c) => (
                        <button key={c} type="button" className="bl-pill" aria-pressed={category === c} onClick={() => setCategory(c)}>
                          {c}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div ref={listRef}>
                  <StoryList posts={listed} minRead={BLOG_POST.minRead} />
                </div>
              </div>
            </Section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
