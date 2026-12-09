import { useMemo, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import { Media, PageHero, Reveal, RollButton, Section, SectionHead, Split, VideoModal } from "../../fx";
import { useMinistries, useMinistry } from "../../hooks/useMinistry";
import {
  ministryAssetUrl,
  ministryPath,
  storyParagraphs,
  type MinistryMediaRow,
  type MinistryTheme,
} from "../../lib/supabase/queries/ministries";
import { getYouTubeEmbedUrl, getYouTubeId, getYouTubeThumbnail } from "../../lib/supabase/youtube";
import "./ministry-detail.css";

const ACCENTS: Record<MinistryTheme, string> = {
  purple: "#4e0d85",
  cyan: "#1ebcf9",
  magenta: "#c538bf",
};

const COPY = {
  aboutKicker: "The ministry",
  galleryKicker: "In pictures and motion",
  galleryTitle: "Moments.",
  othersKicker: "One message. Many expressions.",
  othersTitle: "Other ministries.",
  ctaKicker: "Step in",
  ctaTitle: "Bring your gift.",
  ctaCopy: "Whether you're a poet, musician, or simply someone who loves the Lord — there is a place for you in this community.",
  join: "Join / Volunteer",
  invite: "Invite Scribes Global",
  founded: "Since",
  notFoundTitle: "Ministry not found.",
  notFoundCopy: "This ministry may have moved or is no longer listed.",
  back: "All ministries",
  retry: "Try again",
};

/** "Scribes Poetry" → "SCRIBES\nPOETRY" so each word gets its own hero line. */
function heroTitle(name: string) {
  return name.trim().split(/\s+/).join("\n");
}

function formatFounded(date?: string | null) {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default function MinistryDetail() {
  const { slug } = useParams();
  const { ministry, loading, error, refetch } = useMinistry(slug);
  const { ministries } = useMinistries();
  const [playing, setPlaying] = useState<{ url: string; title: string } | null>(null);

  const media = useMemo(() => ministry?.ministry_media ?? [], [ministry]);
  const pictures = media.filter((m) => m.kind === "image");
  const films = media.filter((m) => m.kind !== "image");
  const others = ministries.filter((m) => m.slug !== slug);

  // Moving between ministries: don't show the previous one while the next loads.
  const stale = Boolean(ministry && slug && ministry.slug !== slug);

  if ((loading && !ministry) || stale) {
    return (
      <div className="mind-skeleton" aria-busy="true" aria-label="Loading ministry">
        <div className="mind-skeleton-hero" />
      </div>
    );
  }

  if (!ministry) {
    return (
      <Section theme="paper" className="mind-nf" ariaLabelledby="mind-nf-title">
        <div className="wrap mind-nf-inner">
          <Split as="h1" id="mind-nf-title" text={COPY.notFoundTitle} trigger="load" by="chars" className="t-display" />
          <Reveal><p className="t-lead mind-nf-copy" role={error ? "alert" : undefined}>{error ?? COPY.notFoundCopy}</p></Reveal>
          <Reveal className="mind-nf-actions" stagger={0.08}>
            <RollButton to="/ministries" size="lg">{COPY.back}</RollButton>
            {error ? <RollButton onClick={() => void refetch()} variant="outline" size="lg">{COPY.retry}</RollButton> : null}
          </Reveal>
        </div>
      </Section>
    );
  }

  const theme = (ministry.theme as MinistryTheme) in ACCENTS ? (ministry.theme as MinistryTheme) : "purple";
  const accentStyle = { "--min-accent": ACCENTS[theme] } as CSSProperties;
  const cover = ministryAssetUrl(ministry.image);
  const heroVideo = ministryAssetUrl(ministry.hero_video_url);
  const story = storyParagraphs(ministry.story);
  const founded = formatFounded(ministry.founded_on);

  return (
    <div className={`mind mind--${theme}`} style={accentStyle}>
      <PageHero
        variant="cover"
        title={heroTitle(ministry.ministry_name)}
        kicker={ministry.discipline ?? undefined}
        intro={ministry.tagline ?? undefined}
        image={cover}
        video={heroVideo}
        imageAlt={ministry.ministry_name}
        badge={`${ministry.short_name ?? ministry.ministry_name} ✦ Scroll ✦ `}
        actions={<RollButton to="/volunteer" variant="light" cursor="Join">{COPY.join}</RollButton>}
      />

      <Section theme="paper" className="mind-about" ariaLabelledby="mind-about-title">
        <div className="wrap mind-about-grid">
          <SectionHead
            kicker={COPY.aboutKicker}
            title={ministry.short_name ?? ministry.ministry_name}
            id="mind-about-title"
            className="mind-about-head"
          />
          <div className="mind-about-body">
            {ministry.description ? (
              <Reveal><p className="t-h3 mind-lead">{ministry.description}</p></Reveal>
            ) : null}
            {story.length ? (
              <Reveal className="mind-story" stagger={0.08}>
                {story.map((p, i) => <p key={i} className="t-lead">{p}</p>)}
              </Reveal>
            ) : null}
            {founded ? (
              <Reveal><p className="mind-founded"><span>{COPY.founded}</span> <time dateTime={ministry.founded_on ?? undefined}>{founded}</time></p></Reveal>
            ) : null}
          </div>
        </div>
      </Section>

      {media.length ? (
        <Section theme="night" className="mind-gallery" ariaLabelledby="mind-gallery-title">
          <div className="wrap">
            <SectionHead kicker={COPY.galleryKicker} title={COPY.galleryTitle} id="mind-gallery-title" />

            {films.length ? (
              <div className="mind-films">
                {films.map((f) => <Film key={f.id} item={f} onPlay={setPlaying} />)}
              </div>
            ) : null}

            {pictures.length ? (
              <div className="mind-pictures">
                {pictures.map((p, i) => (
                  <figure key={p.id} className={`mind-pic mind-pic--${(i % 5) + 1}`}>
                    <Media src={ministryAssetUrl(p.url)} alt={p.caption ?? ministry.ministry_name} parallax={6} />
                    {p.caption ? <figcaption>{p.caption}</figcaption> : null}
                  </figure>
                ))}
              </div>
            ) : null}
          </div>
        </Section>
      ) : null}

      {others.length ? (
        <Section theme="paper" className="mind-others" ariaLabelledby="mind-others-title">
          <div className="wrap">
            <SectionHead kicker={COPY.othersKicker} title={COPY.othersTitle} id="mind-others-title" />
            <ul className="mind-others-list">
              {others.map((m) => (
                <li key={m.id}>
                  <Link to={ministryPath(m)} className="mind-other" data-cursor="Open">
                    <span className="mind-other-name">{m.ministry_name}</span>
                    <span className="mind-other-tag">{m.discipline ?? m.tagline}</span>
                    <span className="mind-other-arrow" aria-hidden="true">↗</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      ) : null}

      <Section theme="purple" className="mind-cta" ariaLabelledby="mind-cta-title">
        <div className="wrap mind-cta-inner">
          <Reveal><p className="kicker">{COPY.ctaKicker}</p></Reveal>
          <Split as="h2" id="mind-cta-title" text={COPY.ctaTitle} className="t-display" effect="tilt" />
          <Reveal><p className="t-lead mind-cta-copy">{COPY.ctaCopy}</p></Reveal>
          <Reveal className="mind-cta-actions" stagger={0.08}>
            <RollButton to="/volunteer" variant="light" size="lg">{COPY.join}</RollButton>
            <RollButton to="/invite-us" variant="outline" size="lg">{COPY.invite}</RollButton>
          </Reveal>
        </div>
      </Section>

      <VideoModal embedUrl={playing?.url ?? null} title={playing?.title} onClose={() => setPlaying(null)} />
    </div>
  );
}

function Film({ item, onPlay }: { item: MinistryMediaRow; onPlay: (v: { url: string; title: string }) => void }) {
  const title = item.caption ?? "Video";

  if (item.kind === "youtube") {
    const id = getYouTubeId(item.url);
    const embed = id ? getYouTubeEmbedUrl(item.url) : null;
    if (!id || !embed) return null;
    return (
      <figure className="mind-film">
        <button type="button" className="mind-film-btn" data-cursor="Play" onClick={() => onPlay({ url: `${embed}&autoplay=1`, title })}>
          <img src={getYouTubeThumbnail(item.url) ?? undefined} alt="" loading="lazy" />
          <span className="mind-film-play" aria-hidden="true">▶</span>
          <span className="sr-only">Play {title}</span>
        </button>
        {item.caption ? <figcaption>{item.caption}</figcaption> : null}
      </figure>
    );
  }

  const src = ministryAssetUrl(item.url);
  if (!src) return null;
  return (
    <figure className="mind-film">
      <video src={src} controls playsInline preload="metadata" />
      {item.caption ? <figcaption>{item.caption}</figcaption> : null}
    </figure>
  );
}
