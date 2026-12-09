import { useRef } from "react";
import type { InstagramPost, SocialStat, TikTokPost } from "../../../lib/supabase/queries/media";
import { Reveal, ScrollTrigger, Section, SectionHead, gsap, useGsap } from "../../../fx";
import { PlayGlyph } from "../../Home/sections/HomeVideos";
import { MEDIA_SOCIAL } from "../../../content/media";
import { formatNumber } from "../format";

/** Counts up through the same 12.4K-style formatting the page always used. */
function StatCount({ value }: { value: number | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  const final = formatNumber(value);

  useGsap(({ reduced, scope }) => {
    const target = value ?? 0;
    if (reduced || target <= 0) return undefined;
    const state = { n: 0 };
    scope.textContent = formatNumber(0);
    const st = ScrollTrigger.create({
      trigger: scope,
      start: "top 90%",
      once: true,
      onEnter: () => gsap.to(state, {
        n: target,
        duration: 2.2,
        ease: "power3.out",
        onUpdate: () => { scope.textContent = formatNumber(Math.round(state.n)); },
        onComplete: () => { scope.textContent = final; },
      }),
    });
    return () => st.kill();
  }, [value, final], ref);

  return <span ref={ref} className="md-stat-n nums">{final}</span>;
}

interface MediaSocialProps {
  stats: SocialStat[];
  instagram: InstagramPost[];
  tiktok: TikTokPost[];
}

export default function MediaSocial({ stats, instagram, tiktok }: MediaSocialProps) {
  if (!stats.length && !instagram.length && !tiktok.length) return null;

  return (
    <Section theme="cyan" className="md-social" ariaLabelledby="md-social-title">
      <div className="wrap">
        <SectionHead id="md-social-title" kicker={MEDIA_SOCIAL.kicker} title={MEDIA_SOCIAL.title} size="xl" />

        {stats.length ? (
          <ul className="md-stats">
            {stats.map((stat) => (
              <li key={stat.id} className="md-stat">
                <StatCount value={stat.follower_count} />
                <span className="md-stat-p">{stat.platform}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {instagram.length || tiktok.length ? (
          <Reveal className="md-links" stagger={0.07}>
            {instagram.map((post) => (
              <a
                key={`ig-${post.id}`}
                className="md-link md-link--ig"
                href={post.post_url ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="Open"
              >
                <span className="md-link-tag">{MEDIA_SOCIAL.instagram}</span>
                <strong className="md-link-text">{post.caption || MEDIA_SOCIAL.instagramFallback(post.slot)}</strong>
                <span className="md-link-arrow" aria-hidden="true">↗</span>
              </a>
            ))}
            {tiktok.map((post) => (
              <a
                key={`tt-${post.id}`}
                className="md-link md-link--tt"
                href={post.video_url ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="Watch"
              >
                <span className="md-link-tag">{MEDIA_SOCIAL.tiktok}</span>
                <span className="md-link-play" aria-hidden="true"><PlayGlyph /></span>
                <strong className="md-link-text">{MEDIA_SOCIAL.tiktokLabel(post.slot)}</strong>
              </a>
            ))}
          </Reveal>
        ) : null}
      </div>
    </Section>
  );
}
