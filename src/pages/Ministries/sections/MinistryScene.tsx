import { useRef } from "react";
import { Link } from "react-router-dom";
import { Media, Reveal, RollButton, Section, Split, gsap, useGsap } from "../../../fx";
import { MINISTRY_SCENE, type Ministry } from "../../../content/ministries";

interface MinistrySceneProps {
  ministry: Ministry;
  index: number;
  total: number;
}

/**
 * One full-viewport chapter per ministry. The giant name crosses the
 * screen as an outline and fills solid as you scroll through; the
 * photo opens from an iris; the page takes the ministry's colour.
 */
export default function MinistryScene({ ministry, index, total: count }: MinistrySceneProps) {
  const ref = useRef<HTMLElement>(null);
  const flip = index % 2 === 1;
  const total = String(count).padStart(2, "0");

  useGsap(({ reduced, scope }) => {
    const solid = scope.querySelector<HTMLElement>(".mi-word-solid");
    const word = scope.querySelector<HTMLElement>(".mi-word");
    const bar = scope.querySelector<HTMLElement>(".mi-progress-fill");
    if (reduced) {
      if (solid) gsap.set(solid, { clipPath: "inset(0% 0% 0% 0%)" });
      return;
    }
    gsap.fromTo(word, { xPercent: flip ? 14 : -14 }, {
      xPercent: flip ? -10 : 10,
      ease: "none",
      scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: true },
    });
    gsap.fromTo(solid,
      { clipPath: flip ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        ease: "none",
        scrollTrigger: { trigger: scope, start: "top 75%", end: "center 40%", scrub: true },
      });
    if (bar) {
      gsap.fromTo(bar, { scaleX: 0 }, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: scope, start: "top center", end: "bottom center", scrub: true },
      });
    }
  }, [flip], ref);

  return (
    <Section
      ref={ref}
      id={`mi-${ministry.id}`}
      theme={ministry.theme}
      flush
      className={`mi-scene mi-scene--${ministry.theme} ${flip ? "mi-scene--flip" : ""}`}
      ariaLabelledby={`mi-${ministry.id}-title`}
    >
      <div className="mi-word" aria-hidden="true">
        <span className="mi-word-outline">{ministry.short}</span>
        <span className="mi-word-solid">{ministry.short}</span>
      </div>

      <div className="wrap mi-scene-grid">
        <Link to={ministry.to} className="mi-scene-medialink" data-cursor="Open" aria-label={ministry.name}>
        <Media
          src={ministry.image}
          alt={ministry.name}
          reveal="iris"
          parallax={18}
          className="mi-scene-media"
        />
        </Link>

        <div className="mi-scene-copy">
          <div className="mi-scene-top">
            <p className="kicker">{ministry.discipline}</p>
            <span className="mi-scene-count nums" aria-hidden="true">{ministry.number}/{total}</span>
          </div>
          <Split as="h2" id={`mi-${ministry.id}-title`} text={ministry.name} by="chars" effect="rise" className="t-display mi-scene-title" />
          <Split as="p" text={ministry.statement} effect="blur" delay={0.15} className="mi-scene-statement" />
          <Reveal as="p" className="t-lead mi-scene-desc">{ministry.description}</Reveal>
          <Reveal className="mi-scene-actions" stagger={0.08}>
            <RollButton to={ministry.to} variant="light" cursor="Open">{MINISTRY_SCENE.explore.replace("{name}", ministry.short)}</RollButton>
            <RollButton to={MINISTRY_SCENE.link.to} variant="outline" cursor="Join">{MINISTRY_SCENE.link.label}</RollButton>
          </Reveal>
        </div>
      </div>

      <div className="wrap mi-scene-foot" aria-hidden="true">
        <span>{MINISTRY_SCENE.brand}</span>
        <span className="mi-progress"><span className="mi-progress-fill" /></span>
        <span>{ministry.short}</span>
      </div>
    </Section>
  );
}
