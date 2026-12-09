import { useRef } from "react";
import { gsap } from "../../../fx/gsap";
import { useGsap } from "../../../fx/useGsap";
import ScrubWords from "../../../fx/ScrubWords";
import Split from "../../../fx/Split";
import CountUp from "../../../fx/CountUp";
import RollButton from "../../../fx/RollButton";
import Reveal from "../../../fx/Reveal";
import { HOME_ABOUT, HOME_IMAGES } from "../../../content/home";

/**
 * Statement section: the mission inks in word by word while two
 * photographs drift past at different depths.
 */
export default function HomeAbout() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    scope.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
      const depth = Number(el.dataset.depth ?? 1);
      gsap.fromTo(el, { yPercent: 40 * depth, rotate: -4 * depth }, {
        yPercent: -60 * depth,
        rotate: 4 * depth,
        ease: "none",
        scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  }, [], ref);

  return (
    <section ref={ref} className="ha section" data-theme="paper" aria-labelledby="ha-title">
      <figure className="ha-float ha-float--a" data-depth="1.2" aria-hidden="true">
        <img src={HOME_IMAGES.gathering} alt="" loading="lazy" />
      </figure>
      <figure className="ha-float ha-float--b" data-depth="0.7" aria-hidden="true">
        <img src={HOME_IMAGES.mission} alt="" loading="lazy" />
      </figure>

      <div className="wrap ha-inner">
        <Reveal><p className="kicker">{HOME_ABOUT.kicker}</p></Reveal>
        <Split as="h2" id="ha-title" text={HOME_ABOUT.title} className="ha-title t-h1" effect="tilt" />
        <ScrubWords
          text={HOME_ABOUT.statement}
          className="ha-statement"
          highlight={["gospel", "creative", "arts"]}
        />

        <div className="ha-stats">
          {HOME_ABOUT.stats.map((s) => (
            <div className="ha-stat" key={s.label}>
              <CountUp className="ha-stat-n" value={s.value} suffix={s.suffix} separator={!("year" in s)} />
              <span className="ha-stat-l">{s.label}</span>
            </div>
          ))}
        </div>

        <Reveal className="ha-cta">
          <RollButton to="/about" size="lg" cursor="About">{HOME_ABOUT.cta}</RollButton>
        </Reveal>
      </div>
    </section>
  );
}
