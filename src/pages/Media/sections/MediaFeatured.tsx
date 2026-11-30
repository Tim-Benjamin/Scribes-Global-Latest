import { ExpandMedia, Section, SectionHead } from "../../../fx";
import { PlayGlyph } from "../../Home/sections/HomeVideos";
import { MEDIA_FEATURED } from "../../../content/media";

interface MediaFeaturedProps {
  title: string | null;
  thumbnail: string;
  onPlay: () => void;
}

/** The featured film grows from a framed still to full-bleed; the play control lands on top. */
export default function MediaFeatured({ title, thumbnail, onPlay }: MediaFeaturedProps) {
  return (
    <Section theme="night" className="md-feat" ariaLabelledby="md-feat-title">
      <div className="wrap">
        <SectionHead id="md-feat-title" kicker={MEDIA_FEATURED.kicker} title={MEDIA_FEATURED.title} size="xl" />
      </div>
      <ExpandMedia src={thumbnail} alt={title ?? MEDIA_FEATURED.fallbackAlt} length={1.4} className="md-feat-xm">
        <div className="md-feat-overlay">
          <div className="md-feat-copy">
            <span className="md-feat-label">{MEDIA_FEATURED.label}</span>
            <h3 className="md-feat-title">{title ?? MEDIA_FEATURED.fallbackTitle}</h3>
          </div>
          <button type="button" className="md-play" onClick={onPlay} data-cursor="Play">
            <span className="md-play-disc"><PlayGlyph /></span>
            <span className="md-play-label">
              <span className="roll" data-text={MEDIA_FEATURED.cta}>{MEDIA_FEATURED.cta}</span>
            </span>
          </button>
        </div>
      </ExpandMedia>
    </Section>
  );
}
