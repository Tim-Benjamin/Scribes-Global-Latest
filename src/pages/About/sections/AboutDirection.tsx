import { useRef, useState } from "react";
import { Media, Reveal, Section, Split, gsap, useGsap } from "../../../fx";
import { ABOUT_DIRECTION, ABOUT_IMAGES } from "../../../content/about";
import Rich from "../Rich";

function StageImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`ab-dir-layer ${className}`}>
      {failed ? (
        <div className="ab-dir-img media-fallback" role="img" aria-label={alt} />
      ) : (
        <img className="ab-dir-img" src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      )}
    </div>
  );
}

/**
 * Mission & vision: on desktop the picture is pinned on the left and
 * wipes from mission to vision as the right-hand text scrolls past.
 * On phones each statement carries its own picture.
 */
export default function AboutDirection() {
  const ref = useRef<HTMLElement>(null);
  const { mission, vision } = ABOUT_DIRECTION;

  useGsap(({ reduced, scope }) => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const visionLayer = scope.querySelector<HTMLElement>(".ab-dir-layer--vision");
      const missionImg = scope.querySelector<HTMLElement>(".ab-dir-layer--mission .ab-dir-img");
      const visionImg = scope.querySelector<HTMLElement>(".ab-dir-layer--vision .ab-dir-img");
      const counter = scope.querySelector<HTMLElement>(".ab-dir-counter-track");
      const visionArticle = scope.querySelector<HTMLElement>(".ab-dir-article--vision");
      if (!visionLayer || !visionArticle) return;
      if (reduced) {
        // No wipe: simply swap pictures at the hand-off point.
        gsap.set(visionLayer, { clipPath: "inset(100% 0% 0% 0%)" });
        const st = gsap.to(visionLayer, {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 0.01,
          scrollTrigger: { trigger: visionArticle, start: "top 55%", toggleActions: "play none none reverse" },
        });
        return () => { st.kill(); };
      }
      const tl = gsap.timeline({
        scrollTrigger: { trigger: visionArticle, start: "top 85%", end: "top 25%", scrub: 0.6 },
      });
      tl.fromTo(visionLayer, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut" }, 0)
        .fromTo(visionImg, { scale: 1.35, yPercent: 8 }, { scale: 1.08, yPercent: 0, ease: "power2.out" }, 0)
        .to(missionImg, { scale: 1.25, yPercent: -10, ease: "power2.in" }, 0);
      if (counter) tl.to(counter, { yPercent: -50, ease: "power2.inOut" }, 0);
      return undefined;
    });
    return () => mm.revert();
  }, [], ref);

  return (
    <Section ref={ref} theme="paper" className="ab-dir" ariaLabelledby="ab-dir-title">
      <div className="wrap">
        <header className="ab-dir-head">
          <Reveal><p className="kicker">{ABOUT_DIRECTION.kicker}</p></Reveal>
          <h2 id="ab-dir-title" className="t-mega ab-dir-title">
            <Split as="span" text={ABOUT_DIRECTION.title[0]} by="chars" effect="rise" className="ab-line" />
            <Split as="span" text={ABOUT_DIRECTION.title[1]} by="chars" effect="rise" delay={0.15} className="ab-line ab-line--indent gradient-solid" />
          </h2>
        </header>

        <div className="ab-dir-grid">
          <div className="ab-dir-stage" aria-hidden="true">
            <div className="ab-dir-frame">
              <StageImage src={ABOUT_IMAGES.mission} alt="" className="ab-dir-layer--mission" />
              <StageImage src={ABOUT_IMAGES.vision} alt="" className="ab-dir-layer--vision" />
              <div className="ab-dir-counter nums">
                <span className="ab-dir-counter-window">
                  <span className="ab-dir-counter-track">
                    <span>{mission.number}</span>
                    <span>{vision.number}</span>
                  </span>
                </span>
                <span className="ab-dir-counter-of">/ {vision.number}</span>
              </div>
            </div>
          </div>

          <div className="ab-dir-texts">
            <article className="ab-dir-article ab-dir-article--mission" aria-labelledby="ab-mission">
              <Media src={ABOUT_IMAGES.mission} alt={mission.imageAlt} className="ab-dir-inline" ratio="4 / 3" />
              <div className="ab-dir-label">
                <span className="nums ab-dir-num">{mission.number}</span>
                <h3 id="ab-mission" className="t-display">{mission.title}</h3>
                <p className="ab-dir-refs nums">{mission.refs}</p>
              </div>
              <Reveal as="p" className="ab-dir-lead"><Rich text={mission.lead} /></Reveal>
              <Reveal className="ab-dir-points" stagger={0.12}>
                {mission.points.map((pt) => (
                  <div className="ab-dir-point" key={pt.label}>
                    <span className="ab-dir-point-label">{pt.label}</span>
                    <p className="t-body"><Rich text={pt.copy} /></p>
                  </div>
                ))}
              </Reveal>
            </article>

            <article className="ab-dir-article ab-dir-article--vision" aria-labelledby="ab-vision">
              <Media src={ABOUT_IMAGES.vision} alt={vision.imageAlt} className="ab-dir-inline" ratio="4 / 3" />
              <div className="ab-dir-label">
                <span className="nums ab-dir-num">{vision.number}</span>
                <h3 id="ab-vision" className="t-display">{vision.title}</h3>
                <p className="ab-dir-refs nums">{vision.refs}</p>
              </div>
              <Reveal as="p" className="ab-dir-lead"><Rich text={vision.lead} /></Reveal>
              <Reveal as="p" className="ab-dir-copy t-lead"><Rich text={vision.copy} /></Reveal>
            </article>
          </div>
        </div>
      </div>
    </Section>
  );
}
