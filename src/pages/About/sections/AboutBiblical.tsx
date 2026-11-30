import { useRef } from "react";
import { Media, Reveal, ScrubWords, Section, Split, gsap, useGsap } from "../../../fx";
import { ABOUT_BIBLICAL, ABOUT_IMAGES } from "../../../content/about";

/**
 * Night. The story of Shaphan inks in word by word as you read;
 * a giant quote mark slides behind it, then John 8:32 lands.
 */
export default function AboutBiblical() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    gsap.fromTo(scope.querySelector(".ab-bib-mark"), { yPercent: -10, rotate: -8 }, {
      yPercent: 60,
      rotate: 6,
      ease: "none",
      scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: true },
    });
    gsap.fromTo(scope.querySelectorAll(".ab-bib-ids li"), { xPercent: (i: number) => (i % 2 ? 30 : -30) }, {
      xPercent: 0,
      ease: "none",
      scrollTrigger: { trigger: scope.querySelector(".ab-bib-figure"), start: "top bottom", end: "center center", scrub: true },
    });
  }, [], ref);

  return (
    <Section ref={ref} theme="night" className="ab-bib" ariaLabelledby="ab-bib-title">
      <span className="ab-bib-mark" aria-hidden="true">“</span>
      <div className="wrap ab-bib-inner">
        <header className="ab-bib-head">
          <Reveal><p className="kicker nums">{ABOUT_BIBLICAL.kicker}</p></Reveal>
          <h2 id="ab-bib-title" className="t-display ab-bib-title">
            <Split as="span" text={ABOUT_BIBLICAL.title[0]} effect="tilt" className="ab-line" />
            <Split as="span" text={ABOUT_BIBLICAL.title[1]} effect="tilt" delay={0.1} className="ab-line ab-line--indent t-italic" />
          </h2>
        </header>

        <div className="ab-bib-story">
          {ABOUT_BIBLICAL.paragraphs.map((p, i) => (
            <ScrubWords
              key={i}
              text={p.text}
              highlight={p.highlight}
              className={i === 0 ? "ab-bib-p ab-bib-p--lead" : "ab-bib-p"}
            />
          ))}
        </div>

        <div className="ab-bib-close">
          <figure className="ab-bib-figure">
            <Media src={ABOUT_IMAGES.biblical} alt={ABOUT_BIBLICAL.imageAlt} reveal="up" parallax={16} className="ab-bib-media" />
            <ul className="ab-bib-ids">
              {ABOUT_BIBLICAL.identities.map((id) => <li key={id}>{id}</li>)}
            </ul>
          </figure>
          <blockquote className="ab-bib-quote">
            <Split as="p" text={ABOUT_BIBLICAL.quote} effect="rise" className="ab-bib-quote-text" />
            <Reveal as="footer"><cite className="ab-bib-cite nums">{ABOUT_BIBLICAL.cite}</cite></Reveal>
          </blockquote>
        </div>
      </div>
    </Section>
  );
}
