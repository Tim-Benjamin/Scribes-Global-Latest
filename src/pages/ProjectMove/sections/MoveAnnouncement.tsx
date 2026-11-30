import { useRef } from "react";
import { gsap, useGsap, Split, Reveal } from "../../../fx";
import { MOVE_ANNOUNCEMENT, MOVE_DONATION_URL } from "../../../content/project-move";
import Runs from "../Runs";

/**
 * The family note, set as a big editorial letter. It tips up off the page
 * as it arrives, the bold words get a marker stroke that sweeps across, and
 * a giant quotation mark spins slowly behind the heading.
 */
export default function MoveAnnouncement() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    const letter = scope.querySelector<HTMLElement>(".mv-note");
    const quote = scope.querySelector<HTMLElement>(".mv-note-quote");
    if (letter) {
      gsap.fromTo(letter, { rotateX: 14, rotate: -2.5, y: 120, transformPerspective: 1400, transformOrigin: "50% 100%" }, {
        rotateX: 0,
        rotate: 0,
        y: 0,
        ease: "none",
        scrollTrigger: { trigger: letter, start: "top 95%", end: "top 40%", scrub: 1 },
      });
    }
    if (quote) {
      gsap.fromTo(quote, { rotate: -25, yPercent: 20 }, {
        rotate: 25,
        yPercent: -30,
        ease: "none",
        scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: true },
      });
    }
    scope.querySelectorAll<HTMLElement>(".mv-mark").forEach((m) => {
      gsap.fromTo(m, { backgroundSize: "0% 0.38em" }, {
        backgroundSize: "100% 0.38em",
        duration: 1.1,
        ease: "sg.inOut",
        scrollTrigger: { trigger: m, start: "top 80%", once: true },
      });
    });
  }, [], ref);

  return (
    <section ref={ref} className="mv-ann section" data-theme="paper" aria-labelledby="mv-ann-title">
      <div className="wrap mv-ann-grid">
        <header className="mv-ann-head">
          <span className="mv-note-quote gradient-text" aria-hidden="true">“</span>
          <Reveal><p className="kicker">{MOVE_ANNOUNCEMENT.kicker}</p></Reveal>
          <h2 id="mv-ann-title" className="t-display mv-ann-title">
            <Split as="span" text={MOVE_ANNOUNCEMENT.titleLead} effect="tilt" />{" "}
            <Split as="span" text={MOVE_ANNOUNCEMENT.titleAccent} effect="tilt" delay={0.1} className="t-italic mv-accent" />
          </h2>
        </header>

        <article className="mv-note">
          <div className="mv-note-meta">
            {MOVE_ANNOUNCEMENT.meta.map((m) => <span key={m}>{m}</span>)}
          </div>
          <p className="mv-note-hello">{MOVE_ANNOUNCEMENT.hello}</p>
          <div className="mv-note-body">
            {MOVE_ANNOUNCEMENT.paragraphs.map((p, i) => (
              <p key={i}><Runs runs={p} /></p>
            ))}
          </div>
          <a className="mv-note-link" href={MOVE_DONATION_URL} target="_blank" rel="noopener noreferrer" data-cursor="Give">
            <span className="roll" data-text={MOVE_ANNOUNCEMENT.linkLabel}>{MOVE_ANNOUNCEMENT.linkLabel}</span>
            <span className="mv-note-arrow" aria-hidden="true">↗</span>
          </a>
          <ul className="mv-tags">
            {MOVE_ANNOUNCEMENT.tags.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </article>
      </div>
    </section>
  );
}
