import { useRef } from "react";
import { CountUp, Media, Reveal, Section, Split, gsap, useGsap } from "../../../fx";
import { ABOUT_IMAGES, ABOUT_PARTNERS, ABOUT_WHO } from "../../../content/about";
import Rich from "../Rich";

/**
 * Who we are: the photograph holds still (sticky) while the story
 * scrolls past it; the two image stickers drift at their own pace.
 */
export default function AboutWho() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    scope.querySelectorAll<HTMLElement>("[data-drift]").forEach((el) => {
      const d = Number(el.dataset.drift ?? 1);
      gsap.fromTo(el, { yPercent: 60 * d }, {
        yPercent: -60 * d,
        ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  }, [], ref);

  return (
    <Section ref={ref} theme="paper" className="ab-who" ariaLabelledby="ab-who-title">
      <div className="wrap ab-who-grid">
        <div className="ab-who-visual">
          <div className="ab-who-sticky">
            <Media src={ABOUT_IMAGES.hero} alt={ABOUT_WHO.imageAlt} reveal="iris" parallax={14} className="ab-who-media" />
            <div className="ab-sticker ab-sticker--members theme-cyan" data-drift="0.5">
              <CountUp className="ab-sticker-n" value={ABOUT_WHO.members.value} suffix={ABOUT_WHO.members.suffix} />
              <span>{ABOUT_WHO.members.label}</span>
            </div>
            <div className="ab-sticker ab-sticker--founded theme-night" data-drift="1">
              <CountUp className="ab-sticker-n" value={ABOUT_WHO.founded.value} separator={false} />
              <span>{ABOUT_WHO.founded.label}</span>
            </div>
          </div>
        </div>

        <div className="ab-who-copy">
          <Reveal><p className="kicker">{ABOUT_WHO.kicker}</p></Reveal>
          <h2 id="ab-who-title" className="ab-who-title t-display">
            <Split as="span" text={ABOUT_WHO.title[0]} effect="tilt" className="ab-line" />
            <Split as="span" text={ABOUT_WHO.title[1]} effect="tilt" delay={0.12} className="ab-line t-outline" />
          </h2>
          <Reveal className="ab-who-paras" stagger={0.1}>
            {ABOUT_WHO.paragraphs.map((p, i) => (
              <p key={i} className={i === 0 ? "t-lead ab-who-first" : "t-body"}><Rich text={p} /></p>
            ))}
          </Reveal>
          <dl className="ab-stats">
            {ABOUT_WHO.stats.map((s) => (
              <div className="ab-stat" key={s.label}>
                <dt className="ab-stat-l">{s.label}</dt>
                <dd className="ab-stat-n"><CountUp value={s.value} suffix={s.suffix} /></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <Reveal className="wrap ab-partners">
        <p className="ab-partners-label">{ABOUT_PARTNERS.label}</p>
        <span className="ab-partners-rule" aria-hidden="true" />
        <p className="ab-partners-copy t-h3">{ABOUT_PARTNERS.copy}</p>
      </Reveal>
    </Section>
  );
}
