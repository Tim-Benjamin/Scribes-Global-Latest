import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { MediaContent } from "../../../lib/supabase/queries/media";
import { Section, SectionHead, ScrollTrigger, gsap, prefersReducedMotion, useGsap } from "../../../fx";
import { Flip } from "../../../fx/gsap";
import { MEDIA_ARCHIVE } from "../../../content/media";
import { formatNumber, getMediaFile, getMediaThumbnail } from "../format";
import Lightbox, { type LightboxItem } from "../Lightbox";

type MediaFilter = "all" | (typeof MEDIA_ARCHIVE.types)[number];

/** Varied frame shapes so the masonry has rhythm instead of a uniform grid. */
const RATIOS = ["4 / 5", "1 / 1", "3 / 4", "5 / 4", "2 / 3", "4 / 3"];

function Picture({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <span className="md-pic media-fallback" role={alt ? "img" : undefined} aria-label={alt || undefined} />;
  return <img className="md-pic" src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(src)} />;
}

/**
 * Masonry archive. Filter pills re-flow the wall with Flip (cards
 * glide to their new slots, leavers shrink out); photos open a
 * keyboard-driven lightbox.
 */
export default function MediaArchive({ media }: { media: MediaContent[] }) {
  const [filter, setFilter] = useState<MediaFilter>("all");
  const [open, setOpen] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const mediaTypes = useMemo(() => new Set(media.map((item) => item.media_type)), [media]);
  const visible = useCallback((item: MediaContent) => filter === "all" || item.media_type === filter, [filter]);

  const lightboxItems = useMemo<(LightboxItem & { id: number })[]>(() => media
    .filter((item) => visible(item) && item.media_type === "image")
    .map((item) => ({ id: item.id, src: getMediaFile(item), title: item.title }))
    .filter((item): item is LightboxItem & { id: number } => Boolean(item.src)), [media, visible]);

  const choose = (next: MediaFilter) => {
    if (next === filter) return;
    const grid = gridRef.current;
    if (grid && !prefersReducedMotion()) flipState.current = Flip.getState(grid.querySelectorAll(".md-item"));
    setFilter(next);
  };

  // Play the re-flow after React has applied the new filter.
  useLayoutEffect(() => {
    const state = flipState.current;
    const grid = gridRef.current;
    if (!state || !grid) return;
    flipState.current = null;
    Flip.from(state, {
      targets: grid.querySelectorAll(".md-item"),
      duration: 0.9,
      ease: "sg.inOut",
      absolute: true,
      stagger: 0.025,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.7, delay: 0.25 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.5 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
  }, [filter]);

  // Entrance: each card's frame wipes up as it scrolls in.
  useGsap(({ reduced, scope }) => {
    const cards = Array.from(scope.querySelectorAll<HTMLElement>(".md-item-in"));
    if (reduced || !cards.length) return undefined;
    gsap.set(cards, { clipPath: "inset(18% 0% 0% 0% round 24px)", y: 80, opacity: 0 });
    const triggers = ScrollTrigger.batch(cards, {
      start: "top 92%",
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        clipPath: "inset(0% 0% 0% 0% round 0px)", y: 0, opacity: 1, duration: 1.3, stagger: 0.1, ease: "sg.out", clearProps: "clipPath",
      }),
    });
    return () => triggers.forEach((t) => t.kill());
  }, [media.length], gridRef);

  const close = useCallback(() => setOpen(null), []);

  return (
    <Section theme="paper" className="md-archive" ariaLabelledby="md-archive-title">
      <div className="wrap">
        <SectionHead
          id="md-archive-title"
          kicker={MEDIA_ARCHIVE.kicker}
          title={MEDIA_ARCHIVE.title}
          size="xl"
          action={(
            <div className="md-pills" role="group" aria-label="Filter the archive">
              <button type="button" className="md-pill" aria-pressed={filter === "all"} onClick={() => choose("all")}>
                {MEDIA_ARCHIVE.all}
              </button>
              {MEDIA_ARCHIVE.types.map((type) => (mediaTypes.has(type) ? (
                <button key={type} type="button" className="md-pill" aria-pressed={filter === type} onClick={() => choose(type)}>
                  {type}
                </button>
              ) : null))}
            </div>
          )}
        />

        <div ref={gridRef} className="md-grid">
          {media.map((item, index) => {
            const file = getMediaFile(item);
            const thumbnail = getMediaThumbnail(item);
            const shown = visible(item);
            const ratio = item.featured && index === 0 ? "16 / 8" : RATIOS[index % RATIOS.length];
            const lbIndex = lightboxItems.findIndex((l) => l.id === item.id);

            return (
              <article
                key={item.id}
                className={`md-item md-item--${item.media_type} ${item.featured ? "is-featured" : ""} ${item.featured && index === 0 ? "is-lead" : ""}`}
                style={{ display: shown ? undefined : "none", "--ratio": ratio } as CSSProperties}
                data-flip-id={`m-${item.id}`}
              >
                <div className="md-item-in">
                  {item.media_type === "image" && file ? (
                    <button
                      type="button"
                      className="md-visual"
                      onClick={() => lbIndex >= 0 && setOpen(lbIndex)}
                      data-cursor="View"
                      aria-label={`View ${item.title}`}
                    >
                      <Picture src={file} alt={item.title} />
                    </button>
                  ) : null}

                  {item.media_type === "video" && (thumbnail || file) ? (
                    <div className="md-visual">
                      <Picture src={thumbnail} alt="" />
                      <span className="md-type">{MEDIA_ARCHIVE.videoTag}</span>
                    </div>
                  ) : null}

                  {item.media_type === "audio" ? (
                    <div className="md-audio">
                      <span className="md-wave" aria-hidden="true">
                        {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ "--d": i } as CSSProperties} />)}
                      </span>
                      {file ? <audio controls preload="none" src={file} aria-label={item.title} /> : null}
                    </div>
                  ) : null}

                  {item.media_type === "written" ? <span className="md-quote" aria-hidden="true">“</span> : null}

                  <div className="md-body">
                    <div className="md-meta">
                      {item.category ? <span className="md-cat">{item.category}</span> : null}
                      {item.featured ? <span className="md-chip">{MEDIA_ARCHIVE.featured}</span> : null}
                    </div>
                    <h3 className="md-item-title">{item.title}</h3>
                    {item.description ? <p className="md-desc">{item.description}</p> : null}
                    <span className="md-views nums">{formatNumber(item.view_count)} {MEDIA_ARCHIVE.views}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <Lightbox items={lightboxItems} index={open} onClose={close} onIndex={setOpen} />
    </Section>
  );
}
