import { useCallback, useState } from "react";
import type {
  InstagramPostItem,
  SocialStatItem,
  TikTokVideoItem,
  YouTubeVideoItem,
} from "../../../lib/supabase/queries";
import SectionHead from "../../../fx/SectionHead";
import CountUp from "../../../fx/CountUp";
import DragRail from "../../../fx/DragRail";
import Reveal from "../../../fx/Reveal";
import VideoModal from "../../../fx/VideoModal";
import { PlayGlyph } from "./HomeVideos";
import { HOME_SOCIAL } from "../../../content/home";

type Slice<T> = { data: T[]; loading: boolean; error: Error | null; refetch: () => void };

interface HomeSocialProps {
  stats: Slice<SocialStatItem>;
  instagram: Slice<InstagramPostItem>;
  tiktok: Slice<TikTokVideoItem>;
  youtube: Slice<YouTubeVideoItem>;
}

function platformName(platform?: string | null) {
  return platform?.trim().replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Community";
}

function formatViews(value?: number | null) {
  const n = Number(value ?? 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".0", "")}M views`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(".0", "")}K views`;
  return n > 0 ? `${n.toLocaleString()} views` : null;
}

function Failure({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div className="state-note" role="alert">
      <p><strong>{title}</strong></p>
      <button type="button" onClick={onRetry}>Try again</button>
    </div>
  );
}

export default function HomeSocial({ stats, instagram, tiktok, youtube }: HomeSocialProps) {
  const [playing, setPlaying] = useState<{ url: string; title: string } | null>(null);
  const close = useCallback(() => setPlaying(null), []);

  const visibleStats = (stats.data ?? []).filter((s) => Number(s.follower_count ?? 0) > 0);
  const posts = (instagram.data ?? []).filter((p) => p.post_url);
  const clips = (tiktok.data ?? []).filter((v) => v.video_url);
  const vids = (youtube.data ?? []).filter((v) => v.video_id?.trim());

  const showStats = stats.loading || stats.error || visibleStats.length > 0;
  const showFeeds = posts.length || clips.length || vids.length
    || instagram.error || tiktok.error || youtube.error;

  return (
    <>
      {showStats ? (
        <section className="hso section" data-theme="cyan" aria-labelledby="hso-title">
          <div className="wrap">
            <SectionHead id="hso-title" kicker={HOME_SOCIAL.statsKicker} title={HOME_SOCIAL.statsTitle} size="xl" />
            {stats.loading ? (
              <div className="skeleton" style={{ height: "10rem" }} aria-label="Loading community numbers" />
            ) : stats.error ? (
              <Failure title="Community numbers couldn't be loaded" onRetry={stats.refetch} />
            ) : (
              <ul className="hso-grid">
                {visibleStats.map((s, i) => (
                  <li className="hso-item" key={`${s.platform}-${i}`}>
                    <CountUp className="hso-n" value={Number(s.follower_count ?? 0)} compact />
                    <span className="hso-p">{platformName(s.platform)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      {showFeeds ? (
        <section className="hfeed section" data-theme="paper" aria-label="Social feeds">
          {vids.length || youtube.error ? (
            <div className="hfeed-block">
              <div className="wrap"><SectionHead kicker="YouTube" title={HOME_SOCIAL.youtubeTitle} /></div>
              {youtube.error ? (
                <div className="wrap"><Failure title="YouTube couldn't be loaded" onRetry={youtube.refetch} /></div>
              ) : (
                <DragRail ariaLabel="Latest YouTube videos">
                  {vids.map((v) => {
                    const title = v.title ?? "Scribes Global video";
                    const views = formatViews(v.view_count);
                    return (
                      <button
                        type="button"
                        key={v.video_id}
                        className="hv-card hv-card--light"
                        data-cursor="Play"
                        onClick={() => setPlaying({ url: `https://www.youtube.com/embed/${v.video_id}?rel=0&modestbranding=1`, title })}
                      >
                        <span className="hv-thumb">
                          {v.thumbnail_url ? <img src={v.thumbnail_url} alt="" loading="lazy" /> : <span className="media-fallback" />}
                          <span className="hv-play"><PlayGlyph /></span>
                          {v.duration ? <span className="hv-duration nums">{v.duration}</span> : null}
                        </span>
                        <span className="hv-title">{title}</span>
                        {views ? <span className="hv-date nums">{views}</span> : null}
                      </button>
                    );
                  })}
                </DragRail>
              )}
            </div>
          ) : null}

          {posts.length || instagram.error ? (
            <div className="wrap hfeed-block">
              <SectionHead kicker="Instagram" title={HOME_SOCIAL.instagramTitle} />
              {instagram.error ? (
                <Failure title="Instagram couldn't be loaded" onRetry={instagram.refetch} />
              ) : (
                <Reveal className="hfeed-grid" stagger={0.08}>
                  {posts.map((p, i) => (
                    <a key={`${p.slot}-${i}`} className="hfeed-card hfeed-card--ig" href={p.post_url ?? "#"} target="_blank" rel="noreferrer noopener" data-cursor="Open">
                      <span className="hfeed-card-tag">Instagram</span>
                      <p className="hfeed-card-text">{p.caption || "View this post on Instagram."}</p>
                    </a>
                  ))}
                </Reveal>
              )}
            </div>
          ) : null}

          {clips.length || tiktok.error ? (
            <div className="wrap hfeed-block">
              <SectionHead kicker="TikTok" title={HOME_SOCIAL.tiktokTitle} />
              {tiktok.error ? (
                <Failure title="TikTok couldn't be loaded" onRetry={tiktok.refetch} />
              ) : (
                <Reveal className="hfeed-grid hfeed-grid--tall" stagger={0.08}>
                  {clips.map((c, i) => (
                    <a key={`${c.slot}-${i}`} className="hfeed-card hfeed-card--tt" href={c.video_url ?? "#"} target="_blank" rel="noreferrer noopener" data-cursor="Watch">
                      <span className="hfeed-card-tag">TikTok</span>
                      <span className="hfeed-card-play"><PlayGlyph /></span>
                      <p className="hfeed-card-text">Watch on TikTok</p>
                    </a>
                  ))}
                </Reveal>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      <VideoModal embedUrl={playing?.url ?? null} title={playing?.title} onClose={close} />
    </>
  );
}
