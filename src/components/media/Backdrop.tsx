import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../../fx";
import type { Backdrop as BackdropData } from "../../lib/supabase/queries/pageMedia";
import "./backdrop.css";

/**
 * A full-bleed background: image, looping muted video, or a muted YouTube
 * loop — always cover-fit, with an adjustable dark overlay so text on top
 * stays readable. Videos pause when `active` is false or off screen, and
 * show only their poster when the visitor prefers reduced motion.
 */
export default function Backdrop({ media, active = true, className }: {
  media: BackdropData;
  active?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    if (!active || reduced) {
      v.pause();
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void v.play().catch(() => undefined);
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [active, reduced]);

  const overlay = { "--bd-overlay": String(media.overlay / 100) } as React.CSSProperties;

  return (
    <div className={`bd ${active ? "is-active" : ""} ${className ?? ""}`} style={overlay} aria-hidden="true">
      {media.kind === "image" ? <img className="bd-media" src={media.src} alt="" decoding="async" /> : null}
      {media.kind === "video" ? (
        reduced && media.poster ? (
          <img className="bd-media" src={media.poster} alt="" />
        ) : (
          <video
            ref={videoRef}
            className="bd-media"
            src={media.src}
            poster={media.poster ?? undefined}
            muted
            loop
            playsInline
            preload={active ? "auto" : "metadata"}
          />
        )
      ) : null}
      {media.kind === "youtube" ? (
        reduced || !active ? (
          <img className="bd-media" src={media.poster ?? `https://i.ytimg.com/vi/${media.src}/maxresdefault.jpg`} alt="" />
        ) : (
          <div className="bd-yt">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${media.src}?autoplay=1&mute=1&loop=1&playlist=${media.src}&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3`}
              title=""
              tabIndex={-1}
              allow="autoplay; encrypted-media"
            />
          </div>
        )
      ) : null}
      <span className="bd-shade" />
    </div>
  );
}
