import { useCallback, useMemo, useState } from "react";
import { useMediaPage } from "../../hooks/useMediaPage";
import { getYouTubeEmbedUrl, getYouTubeThumbnail } from "../../lib/supabase/youtube";
import { Marquee, RollButton, Section, Split, VideoModal } from "../../fx";
import { MEDIA_MODAL, MEDIA_STATES } from "../../content/media";
import { getMediaFile, getMediaThumbnail } from "./format";
import MediaHero from "./sections/MediaHero";
import MediaFeatured from "./sections/MediaFeatured";
import MediaArchive from "./sections/MediaArchive";
import MediaYouTube from "./sections/MediaYouTube";
import MediaSocial from "./sections/MediaSocial";
import MediaShare from "./sections/MediaShare";
import { MomentsRow } from "../../components/moments/Moments";
import { usePageMedia } from "../../hooks/usePageMedia";
import { PAGE_MEDIA_KEYS } from "../../lib/supabase/queries/pageMedia";
import "./media.css";

export default function Media() {
  const {
    media,
    featuredVideo,
    hashtags,
    youtube,
    instagram,
    tiktok,
    loading,
    error,
    refetch,
  } = useMediaPage();

  const { backdrops } = usePageMedia([PAGE_MEDIA_KEYS.mediaHero]);
  const [activeVideo, setActiveVideo] = useState<{ url: string; title: string } | null>(null);
  const closeVideo = useCallback(() => setActiveVideo(null), []);
  const playVideo = useCallback((url: string, title: string) => setActiveVideo({ url, title }), []);

  const hasContent =
    media.length > 0 ||
    featuredVideo ||
    youtube.length > 0 ||
    instagram.length > 0 ||
    tiktok.length > 0;

  const featuredEmbed = featuredVideo ? getYouTubeEmbedUrl(featuredVideo.video_id) : null;
  const featuredThumbnail = featuredVideo ? getYouTubeThumbnail(featuredVideo.video_id) : null;

  // Photos for the hero trail: gallery images first, then video stills.
  const trailImages = useMemo(() => {
    const out: string[] = [];
    media.forEach((item) => {
      const src = item.media_type === "image" ? getMediaFile(item) : getMediaThumbnail(item);
      if (src) out.push(src);
    });
    youtube.forEach((video) => {
      const src = video.thumbnail_url || getYouTubeThumbnail(video.video_id);
      if (src) out.push(src);
    });
    return out.slice(0, 12);
  }, [media, youtube]);

  return (
    <div className="page-media">
      <MediaHero images={trailImages} backdrop={backdrops[PAGE_MEDIA_KEYS.mediaHero] ?? null} />

      <MomentsRow />

      {hashtags.length > 0 ? (
        <Section theme="paper" flush className="md-tags" ariaLabel="Hashtags">
          <ul className="sr-only">
            {hashtags.map((hashtag) => <li key={hashtag.id}>#{hashtag.tag}</li>)}
          </ul>
          <div className="md-tags-band md-tags-band--a">
            <Marquee speed={70}>
              {hashtags.map((hashtag, i) => (
                <span key={hashtag.id} className={`md-tag ${i % 2 ? "md-tag--outline" : ""}`}>
                  #{hashtag.tag}<i aria-hidden="true">✦</i>
                </span>
              ))}
            </Marquee>
          </div>
          <div className="md-tags-band md-tags-band--b">
            <Marquee speed={55} reverse>
              {hashtags.map((hashtag) => (
                <span key={hashtag.id} className="md-tag md-tag--small">
                  #{hashtag.tag}<i aria-hidden="true">✦</i>
                </span>
              ))}
            </Marquee>
          </div>
        </Section>
      ) : null}

      {loading ? (
        <Section theme="paper" className="md-loading" ariaLabel={MEDIA_STATES.loadingLabel}>
          <div className="wrap" aria-busy="true">
            <div className="skeleton md-loading-hero" />
            <div className="md-loading-grid">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="skeleton md-loading-card" style={{ aspectRatio: index % 2 ? "4 / 5" : "1 / 1" }} />
              ))}
            </div>
          </div>
        </Section>
      ) : null}

      {!loading && error ? (
        <Section theme="paper" className="md-state" ariaLabelledby="md-state-title">
          <div className="wrap md-state-inner" role="alert">
            <p className="kicker">{MEDIA_STATES.errorKicker}</p>
            <Split as="h2" id="md-state-title" text={MEDIA_STATES.errorTitle} className="t-display" effect="tilt" />
            <p className="t-lead md-state-copy">{error}</p>
            <RollButton onClick={() => { void refetch(); }} variant="solid" size="lg" cursor="Retry">
              {MEDIA_STATES.retry}
            </RollButton>
          </div>
        </Section>
      ) : null}

      {!loading && !error && !hasContent ? (
        <Section theme="paper" className="md-state md-state--empty" ariaLabelledby="md-state-title">
          <div className="wrap md-state-inner">
            <p className="kicker">{MEDIA_STATES.emptyKicker}</p>
            <Split as="h2" id="md-state-title" text={MEDIA_STATES.emptyTitle} className="t-display" effect="tilt" />
            <p className="t-lead md-state-copy">{MEDIA_STATES.emptyCopy}</p>
          </div>
        </Section>
      ) : null}

      {!loading && !error && hasContent ? (
        <>
          {featuredVideo && featuredEmbed && featuredThumbnail ? (
            <MediaFeatured
              title={featuredVideo.title}
              thumbnail={featuredThumbnail}
              onPlay={() => playVideo(featuredEmbed, featuredVideo.title ?? MEDIA_MODAL.videoTitle)}
            />
          ) : null}

          {media.length > 0 ? <MediaArchive media={media} /> : null}

          {youtube.length > 0 ? <MediaYouTube videos={youtube} onPlay={playVideo} /> : null}

          <MediaSocial instagram={instagram} tiktok={tiktok} />
        </>
      ) : null}

      {/* Always available — even before anything has been published. */}
      {!loading ? <MediaShare /> : null}

      <VideoModal embedUrl={activeVideo?.url ?? null} title={activeVideo?.title ?? MEDIA_MODAL.videoTitle} onClose={closeVideo} />
    </div>
  );
}
