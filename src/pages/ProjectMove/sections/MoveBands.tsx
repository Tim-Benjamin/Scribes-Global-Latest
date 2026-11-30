import { Marquee, ImageTrail } from "../../../fx";
import { MOVE_HERO, MOVE_HERO_SLIDES } from "../../../content/project-move";

const Star = () => (
  <svg className="mv-star" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
  </svg>
);

/**
 * Two bands cross like traffic; scroll speed drags and flips them. Move the
 * pointer through the gap and the outreach photographs spill out behind.
 */
export default function MoveBands() {
  const images = MOVE_HERO_SLIDES.map((s) => s.image);
  return (
    <section className="mv-bands" data-theme="paper" aria-label={MOVE_HERO.pills.join(", ")}>
      <ImageTrail images={[...images, ...images]} className="mv-bands-trail" threshold={80}>
        <div className="mv-band mv-band--a">
          <Marquee speed={90}>
            {MOVE_HERO.pills.map((p, i) => (
              <span key={p} className={`mv-band-word ${i === 1 ? "t-outline" : ""}`}>{p}<Star /></span>
            ))}
          </Marquee>
        </div>
        <div className="mv-band mv-band--b">
          <Marquee speed={60} reverse>
            {MOVE_HERO_SLIDES.map((s) => (
              <span key={s.label} className="mv-band-word">{s.label}<Star /></span>
            ))}
          </Marquee>
        </div>
      </ImageTrail>
    </section>
  );
}
