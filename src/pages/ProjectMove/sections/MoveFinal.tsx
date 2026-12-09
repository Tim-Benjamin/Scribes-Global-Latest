import { useRef } from "react";
import { gsap, useGsap, Split, Reveal, RollButton, Marquee, GradientField } from "../../../fx";
import { MOVE_DONATION_URL, MOVE_FINAL } from "../../../content/project-move";

/**
 * Closing call on magenta. A liquid panel shears open from a slanted cut
 * to a full rectangle, a giant M turns in the background, and the
 * headline drops in line by line.
 */
export default function MoveFinal() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    const panel = scope.querySelector<HTMLElement>(".mv-final-panel");
    const m = scope.querySelector<HTMLElement>(".mv-final-m");
    if (panel) {
      gsap.fromTo(panel, { clipPath: "polygon(6% 22%, 94% 6%, 94% 78%, 6% 94%)" }, {
        clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
        ease: "none",
        scrollTrigger: { trigger: panel, start: "top 95%", end: "top 20%", scrub: 1 },
      });
    }
    if (m) {
      gsap.fromTo(m, { rotate: -20, xPercent: 10 }, {
        rotate: 12,
        xPercent: -10,
        ease: "none",
        scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: true },
      });
    }
  }, [], ref);

  return (
    <section ref={ref} className="mv-final" data-theme="magenta" aria-labelledby="mv-final-title">
      <div className="mv-final-band" aria-hidden="true">
        <Marquee speed={70}>
          <span className="mv-final-band-word">{MOVE_FINAL.kicker}<span className="mv-final-sep">✦</span></span>
        </Marquee>
      </div>

      <div className="mv-final-panel theme-night">
        <GradientField className="mv-final-field" tone="ink" />
        <span className="mv-final-m t-outline" aria-hidden="true">M</span>
        <div className="wrap mv-final-inner">
          <Reveal><p className="kicker">{MOVE_FINAL.kicker}</p></Reveal>
          <h2 id="mv-final-title" className="t-mega mv-final-title">
            {MOVE_FINAL.titleLines.map((line, i) => (
              <Split
                key={line}
                as="span"
                text={line}
                by="chars"
                effect={i === 0 ? "drop" : "rise"}
                delay={i * 0.12}
                stagger={0.02}
                className={i === 1 ? "mv-final-line t-italic mv-final-grad" : "mv-final-line"}
              />
            ))}
          </h2>
          <div className="mv-final-row">
            <Reveal><p className="t-lead mv-final-copy">{MOVE_FINAL.description}</p></Reveal>
            <Reveal className="mv-final-actions" stagger={0.1}>
              <RollButton href={MOVE_DONATION_URL} variant="light" size="lg" cursor="Give">{MOVE_FINAL.give}</RollButton>
              <RollButton to={MOVE_FINAL.joinTo} variant="outline" size="lg" cursor="Join">{MOVE_FINAL.join}</RollButton>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
