import { useCallback, useState } from "react";
import type { HomepageVideoItem } from "../../../lib/supabase/queries";
import { groupHomepageVideos } from "../../../lib/supabase/home";
import { getYouTubeEmbedUrl, getYouTubeId, getYouTubeThumbnail } from "../../../lib/supabase/youtube";
import { formatShortDate } from "../../../lib/events/format";
import SectionHead from "../../../fx/SectionHead";
import DragRail from "../../../fx/DragRail";
import VideoModal from "../../../fx/VideoModal";
import Reveal from "../../../fx/Reveal";
import { HOME_VIDEOS } from "../../../content/home";

interface HomeVideosProps {
  videos: HomepageVideoItem[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" /></svg>
  );
}

export default function HomeVideos({ videos, loading, error, onRetry }: HomeVideosProps) {
  const [playing, setPlaying] = useState<{ url: string; title: string } | null>(null);
  const close = useCallback(() => setPlaying(null), []);
  const valid = (Array.isArray(videos) ? videos : []).filter((v) => getYouTubeId(v.youtube_url));
  const groups = groupHomepageVideos(valid);
  if (!loading && !error && groups.length === 0) return null;

  return (
    <section className="hv section" data-theme="night" aria-labelledby="hv-title">
      <div className="wrap">
        <SectionHead id="hv-title" kicker={HOME_VIDEOS.kicker} title={HOME_VIDEOS.title} size="xl" />
      </div>

      {loading ? (
        <div className="wrap"><div className="skeleton" style={{ height: "16rem" }} aria-label="Loading videos" /></div>
      ) : error ? (
        <div className="wrap">
          <div className="state-note" role="alert">
            <p><strong>{HOME_VIDEOS.errorTitle}</strong></p>
            <p>{HOME_VIDEOS.errorCopy}</p>
            <button type="button" onClick={onRetry}>Try again</button>
          </div>
        </div>
      ) : (
        <div className="hv-rows">
          {groups.map((group) => (
            <div className="hv-row" key={group.title}>
              <Reveal className="wrap hv-row-head">
                <h3 className="t-h3">{group.title}</h3>
                <span className="hv-count nums">{String(group.videos.length).padStart(2, "0")}</span>
              </Reveal>
              <DragRail ariaLabel={`${group.title} videos`}>
                {group.videos.map((video) => {
                  const embed = getYouTubeEmbedUrl(video.youtube_url);
                  const thumb = getYouTubeThumbnail(video.youtube_url);
                  const title = video.title ?? "Scribes Global video";
                  return (
                    <button
                      type="button"
                      key={video.id}
                      className="hv-card"
                      data-cursor="Play"
                      onClick={() => embed && setPlaying({ url: embed, title })}
                    >
                      <span className="hv-thumb">
                        {thumb ? <img src={thumb} alt="" loading="lazy" /> : <span className="media-fallback" />}
                        <span className="hv-play"><PlayGlyph /></span>
                      </span>
                      <span className="hv-title">{title}</span>
                      {video.video_date ? <span className="hv-date nums">{formatShortDate(video.video_date)}</span> : null}
                    </button>
                  );
                })}
              </DragRail>
            </div>
          ))}
        </div>
      )}

      <VideoModal embedUrl={playing?.url ?? null} title={playing?.title} onClose={close} />
    </section>
  );
}
