import { useRef } from "react";
import { gsap, useGsap, Media, Section, SectionHead } from "../../fx";
import { HEAL_GALLERY, HEAL_GALLERY_HEAD, HEAL_UI } from "../../content/project-heal";
import type { LightboxImage } from "./HealLightbox";

const COLUMNS = 3;
const SPEEDS = [-6, 10, -14];

/**
 * Masonry in three columns that drift at different speeds as the page
 * scrolls past, so the wall of photographs shears apart and re-forms.
 */
export default function HealGallery({ onOpen }: { onOpen: (image: LightboxImage) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const columns = Array.from({ length: COLUMNS }, (_, c) =>
    HEAL_GALLERY.map((item, i) => ({ item, i })).filter(({ i }) => i % COLUMNS === c));

  useGsap(({ reduced, scope }) => {
    if (reduced) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 760px)", () => {
      scope.querySelectorAll<HTMLElement>(".heal-gal-col").forEach((col, c) => {
        gsap.fromTo(col, { yPercent: -SPEEDS[c] / 2 }, {
          yPercent: SPEEDS[c] / 2,
          ease: "none",
          scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    });
    return () => mm.revert();
  }, [], ref);

  return (
    <Section theme="paper" className="heal-gallery" ariaLabelledby="heal-gal-title">
      <div className="wrap">
        <SectionHead
          id="heal-gal-title"
          kicker={HEAL_GALLERY_HEAD.kicker}
          title={HEAL_GALLERY_HEAD.title}
          intro={HEAL_GALLERY_HEAD.hint}
          size="xl"
        />
        <div ref={ref} className="heal-gal">
          {columns.map((col, c) => (
            <div className="heal-gal-col" key={c}>
              {col.map(({ item, i }) => (
                <button
                  key={item.src}
                  type="button"
                  className={`heal-gal-item heal-gal-item--${item.size}`}
                  onClick={() => onOpen({ src: item.src, alt: item.alt })}
                  data-cursor={HEAL_UI.view}
                >
                  <Media src={item.src} alt={item.alt} reveal={i % 3 === 1 ? "iris" : "up"} parallax={10} />
                  <span className="heal-gal-cap">{item.alt}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
