import { useRef } from "react";
import { Badge, Reveal, RollButton, Section, Split, gsap, useGsap } from "../../../fx";
import { ABOUT_FINAL } from "../../../content/about";

/** Cyan close: the question spreads across the page as you arrive. */
export default function AboutFinal() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    const lines = scope.querySelectorAll<HTMLElement>(".ab-final-title .ab-line");
    gsap.fromTo(lines, { xPercent: (i: number) => (i % 2 ? 12 : -12) }, {
      xPercent: 0,
      ease: "none",
      scrollTrigger: { trigger: scope, start: "top bottom", end: "top 20%", scrub: true },
    });
  }, [], ref);

  return (
    <Section ref={ref} theme="cyan" className="ab-final" ariaLabelledby="ab-final-title">
      <div className="wrap ab-final-inner">
        <Reveal><p className="kicker">{ABOUT_FINAL.kicker}</p></Reveal>
        <h2 id="ab-final-title" className="ab-final-title">
          <Split as="span" text={ABOUT_FINAL.title[0]} effect="tilt" className="ab-line t-italic" />
          <Split as="span" text={ABOUT_FINAL.title[1]} by="chars" effect="rise" delay={0.1} className="ab-line" />
        </h2>
        <div className="ab-final-row">
          <Reveal as="p" className="t-lead ab-final-copy">{ABOUT_FINAL.copy}</Reveal>
          <Reveal className="ab-final-actions" stagger={0.08}>
            <RollButton to={ABOUT_FINAL.primary.to} size="lg" cursor="Join">{ABOUT_FINAL.primary.label}</RollButton>
            <RollButton to={ABOUT_FINAL.secondary.to} size="lg" variant="outline" cursor="Invite">{ABOUT_FINAL.secondary.label}</RollButton>
          </Reveal>
          <div className="ab-final-badge">
            <Badge text={`${ABOUT_FINAL.kicker} ✦ ${ABOUT_FINAL.kicker} ✦ `}><span aria-hidden="true">✦</span></Badge>
          </div>
        </div>
      </div>
    </Section>
  );
}
