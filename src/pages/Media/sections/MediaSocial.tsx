import { useState } from "react";
import type { InstagramPost, TikTokPost } from "../../../lib/supabase/queries/media";
import { Section, SectionHead } from "../../../fx";
import { MEDIA_SOCIAL } from "../../../content/media";
import { SITE } from "../../../content/site";
import { instagramEmbed, tiktokEmbed } from "../../../lib/media/embeds";

const profileUrl = (host: string) => SITE.sameAs.find((s) => s.includes(host)) ?? null;

/* ---------- one phone-shaped frame ---------- */

function Frame({ platform, embed, label, href, index }: {
  platform: "instagram" | "tiktok";
  embed: string;
  label: string;
  href: string;
  index: number;
}) {
  const [playing, setPlaying] = useState(false);
  const name = platform === "instagram" ? MEDIA_SOCIAL.instagram : MEDIA_SOCIAL.tiktok;

  return (
    <li className={`md-frame md-frame--${platform}${playing ? " is-playing" : ""}`}>
      {playing ? (
        <iframe
          className="md-frame-embed"
          src={embed}
          title={`${name}: ${label}`}
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          scrolling="no"
        />
      ) : (
        // The post only loads (and the platform only sees the visitor) after a tap.
        <button type="button" className="md-frame-cover" onClick={() => setPlaying(true)} aria-label={`Play ${name} post: ${label}`}>
          <span className="md-frame-n nums" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className="md-frame-logo" aria-hidden="true">{platform === "instagram" ? <InstagramGlyph /> : <TikTokGlyph />}</span>
          <span className="md-frame-play" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" /></svg>
          </span>
          <span className="md-frame-label">{label}</span>
          <span className="md-frame-hint" aria-hidden="true">{MEDIA_SOCIAL.tapToPlay}</span>
        </button>
      )}
      <a className="md-frame-out" href={href} target="_blank" rel="noopener noreferrer">
        {MEDIA_SOCIAL.openOn(name)} <span aria-hidden="true">↗</span>
      </a>
    </li>
  );
}

function Row({ id, title, follow, followHref, children }: {
  id: string;
  title: string;
  follow: string;
  followHref: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="md-row" aria-labelledby={id}>
      <div className="md-row-head">
        <h3 id={id} className="md-row-title">{title}</h3>
        {followHref ? (
          <a className="md-row-follow" href={followHref} target="_blank" rel="noopener noreferrer">{follow}</a>
        ) : null}
      </div>
      <ul className="md-frames">{children}</ul>
    </div>
  );
}

/* ---------- section ---------- */

export default function MediaSocial({ instagram, tiktok }: { instagram: InstagramPost[]; tiktok: TikTokPost[] }) {
  const ig = instagram
    .map((p) => ({ p, embed: instagramEmbed(p.post_url) }))
    .filter((x): x is { p: InstagramPost; embed: string } => !!x.embed);
  const tt = tiktok
    .map((p) => ({ p, embed: tiktokEmbed(p.video_url) }))
    .filter((x): x is { p: TikTokPost; embed: string } => !!x.embed);
  if (!ig.length && !tt.length) return null;

  return (
    <Section theme="night" className="md-social" ariaLabelledby="md-social-title">
      <div className="wrap">
        <SectionHead id="md-social-title" kicker={MEDIA_SOCIAL.kicker} title={MEDIA_SOCIAL.title} size="xl" />

        {ig.length ? (
          <Row id="md-row-ig" title={MEDIA_SOCIAL.instagram} follow={MEDIA_SOCIAL.follow} followHref={profileUrl("instagram.com")}>
            {ig.map(({ p, embed }, i) => (
              <Frame
                key={`ig-${p.id}`}
                platform="instagram"
                embed={embed}
                label={p.caption || MEDIA_SOCIAL.instagramFallback(p.slot)}
                href={p.post_url ?? "#"}
                index={i}
              />
            ))}
          </Row>
        ) : null}

        {tt.length ? (
          <Row id="md-row-tt" title={MEDIA_SOCIAL.tiktok} follow={MEDIA_SOCIAL.follow} followHref={profileUrl("tiktok.com")}>
            {tt.map(({ p, embed }, i) => (
              <Frame
                key={`tt-${p.id}`}
                platform="tiktok"
                embed={embed}
                label={MEDIA_SOCIAL.tiktokLabel(p.slot)}
                href={p.video_url ?? "#"}
                index={i}
              />
            ))}
          </Row>
        ) : null}
      </div>
    </Section>
  );
}

function InstagramGlyph() {
  return (
    <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" /></svg>
  );
}
function TikTokGlyph() {
  return (
    <svg viewBox="0 0 24 24"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.4 2.6 2.2 4.4 5 4.6" /></svg>
  );
}
