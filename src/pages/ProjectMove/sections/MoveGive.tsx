import { useRef } from "react";
import { gsap, useGsap, Split, Reveal, RollButton } from "../../../fx";
import { MOVE_DONATION_URL, MOVE_GIVE } from "../../../content/project-move";

/**
 * Three steps, three rows that swing in from alternate sides, skewed
 * while they travel. The giant step numbers slide the opposite way.
 */
export default function MoveGive() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    scope.querySelectorAll<HTMLElement>(".mv-step").forEach((row, i) => {
      const dir = i % 2 === 0 ? -1 : 1;
      const num = row.querySelector<HTMLElement>(".mv-step-num");
      const line = row.querySelector<HTMLElement>(".mv-step-line");
      const tl = gsap.timeline({
        scrollTrigger: { trigger: row, start: "top 98%", end: "top 45%", scrub: 0.8 },
      });
      tl.fromTo(row, { xPercent: 28 * dir, skewX: -10 * dir, opacity: 0.2 }, { xPercent: 0, skewX: 0, opacity: 1, ease: "power3.out" }, 0);
      if (num) tl.fromTo(num, { xPercent: -60 * dir }, { xPercent: 0, ease: "power3.out" }, 0);
      if (line) tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: "power2.inOut" }, 0.1);
    });
  }, [], ref);

  return (
    <section ref={ref} className="mv-give section" data-theme="purple" aria-labelledby="mv-give-title">
      <div className="wrap">
        <header className="mv-give-head">
          <Reveal><p className="kicker">{MOVE_GIVE.kicker}</p></Reveal>
          <h2 id="mv-give-title" className="t-mega mv-give-title">
            <Split as="span" text={MOVE_GIVE.titleLead} by="chars" effect="drop" />{" "}
            <Split as="span" text={MOVE_GIVE.titleAccent} by="chars" effect="rise" delay={0.15} className="t-outline" />
          </h2>
        </header>

        <ol className="mv-steps">
          {MOVE_GIVE.steps.map((s, i) => (
            <li key={s.number} className="mv-step">
              <span className="mv-step-num nums" aria-hidden="true">{s.number}</span>
              <div className="mv-step-main">
                <p className="mv-step-label">
                  <span className="mv-step-icon" aria-hidden="true">{s.icon}</span>
                  <span className="nums">{MOVE_GIVE.stepLabel} {String(i + 1).padStart(2, "0")}</span>
                </p>
                <h3 className="t-h2">{s.title}</h3>
              </div>
              <p className="mv-step-copy t-body">{s.description}</p>
              <span className="mv-step-line" aria-hidden="true" />
            </li>
          ))}
        </ol>

        <Reveal className="mv-give-action">
          <RollButton href={MOVE_DONATION_URL} variant="light" size="lg" cursor="Give">{MOVE_GIVE.cta}</RollButton>
          <p className="mv-give-secure">
            {MOVE_GIVE.secure}
            {MOVE_GIVE.tags.map((t) => <span key={t}>{t}</span>)}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
