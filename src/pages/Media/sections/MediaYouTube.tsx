import type { YouTubeCachedVideo } from "../../../lib/supabase/queries/media";
import { getYouTubeEmbedUrl, getYouTubeThumbnail } from "../../../lib/supabase/youtube";
import { DragRail, Reveal, Section, SectionHead } from "../../../fx";
import { PlayGlyph } from "../../Home/sections/HomeVideos";
import { MEDIA_YOUTUBE } from "../../../content/media";
import { formatNumber } from "../format";

interface MediaYouTubeProps {
  videos: YouTubeCachedVideo[];
  onPlay: (embedUrl: string, title: string) => void;
}

/** The channel archive as a throwable rail; the newest upload leads, larger. */
export default function MediaYouTube({ videos, onPlay }: MediaYouTubeProps) {
  const cards = videos
    .map((video) => ({
      video,
      embed: getYouTubeEmbedUrl(video.video_id),
      thumbnail: video.thumbnail_url || getYouTubeThumbnail(video.video_id),
    }))
    .filter((c): c is { video: YouTubeCachedVideo; embed: string; thumbnail: string } => Boolean(c.embed && c.thumbnail));

  if (!cards.length) return null;

  return (
    <Section theme="purple" className="md-yt" ariaLabelledby="md-yt-title">
      <div className="wrap">
        <SectionHead
          id="md-yt-title"
          kicker={MEDIA_YOUTUBE.kicker}
          title={MEDIA_YOUTUBE.title}
          size="xl"
          intro={<span className="md-yt-count nums">{String(cards.length).padStart(2, "0")}</span>}
        />
      </div>
      <Reveal>
        <DragRail ariaLabel="YouTube videos">
          {cards.map(({ video, embed, thumbnail }, index) => (
            <button
              key={video.id}
              type="button"
              className={`md-yt-card ${index === 0 ? "md-yt-card--lead" : ""}`}
              onClick={() => onPlay(embed, video.title)}
              data-cursor="Play"
            >
              <span className="md-yt-thumb">
                <img src={thumbnail} alt="" loading="lazy" />
                <span className="md-yt-play"><PlayGlyph /></span>
                {video.duration ? <span className="md-yt-duration nums">{video.duration}</span> : null}
              </span>
              <span className="md-yt-tag">{MEDIA_YOUTUBE.tag}</span>
              <span className="md-yt-title">{video.title}</span>
              <span className="md-yt-stats nums">
                <span>{formatNumber(video.view_count)} {MEDIA_YOUTUBE.views}</span>
                <span>{formatNumber(video.like_count)} {MEDIA_YOUTUBE.likes}</span>
              </span>
            </button>
          ))}
        </DragRail>
      </Reveal>
    </Section>
  );
}
