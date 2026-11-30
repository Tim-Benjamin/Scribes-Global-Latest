import { useRef } from "react";
import { gsap, ScrollTrigger, Section, Split, Reveal, useGsap } from "../../../fx";
import { INVITE_INTRO, INVITE_STEPS } from "../../../content/invite-us";

/**
 * The three-step invitation process. On desktop the stage pins while a
 * progress line draws down the steps and a giant numeral rolls to the
 * current one. On small screens / reduced motion it is a plain list.
 */
export default function InviteProcess() {
  const ref = useRef<HTMLDivElement>(null);

  useGsap(({ reduced, scope }) => {
    const steps = Array.from(scope.querySelectorAll<HTMLElement>(".iu-step"));
    const fill = scope.querySelector<HTMLElement>(".iu-steps-fill");
    const digits = scope.querySelector<HTMLElement>(".iu-digits-track");
    if (reduced) {
      steps.forEach((s) => s.classList.add("is-on"));
      return undefined;
    }

    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px)", () => {
      const setActive = (p: number) => {
        const idx = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
        steps.forEach((s, i) => {
          s.classList.toggle("is-on", i <= idx);
          s.classList.toggle("is-current", i === idx);
        });
      };
      setActive(0);
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: scope,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          onUpdate: (self) => setActive(self.progress),
        },
      });
      tl.fromTo(fill, { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
      if (digits) {
        tl.to(digits, { yPercent: -((steps.length - 1) / steps.length) * 100, duration: 1, ease: "sg.inOut" }, 0);
      }
    });
    mm.add("(max-width: 900px)", () => {
      steps.forEach((s) => {
        ScrollTrigger.create({
          trigger: s,
          start: "top 75%",
          once: true,
          onEnter: () => s.classList.add("is-on", "is-current"),
        });
      });
      gsap.fromTo(fill, { scaleY: 0 }, {
        scaleY: 1,
        ease: "none",
        scrollTrigger: { trigger: scope.querySelector(".iu-steps"), start: "top 70%", end: "bottom 60%", scrub: true },
      });
    });
    return () => mm.revert();
  }, [], ref);

  return (
    <Section theme="night" flush className="iu-process" ariaLabelledby="iu-process-title">
      <div ref={ref} className="iu-process-runway">
        <div className="iu-process-stage wrap">
          <div className="iu-process-copy">
            <Reveal><p className="kicker">{INVITE_INTRO.kicker}</p></Reveal>
            <Split as="h2" id="iu-process-title" text={INVITE_INTRO.title} className="t-display iu-process-title" effect="tilt" />
            <Reveal><p className="t-lead iu-process-lead">{INVITE_INTRO.copy}</p></Reveal>
          </div>

          <div className="iu-process-seq">
            <div className="iu-digits" aria-hidden="true">
              <div className="iu-digits-track">
                {INVITE_STEPS.map((_, i) => (
                  <span key={i} className="nums">{String(i + 1).padStart(2, "0")}</span>
                ))}
              </div>
            </div>
            <ol className="iu-steps">
              <span className="iu-steps-line" aria-hidden="true"><span className="iu-steps-fill" /></span>
              {INVITE_STEPS.map((step, i) => (
                <li key={step} className="iu-step">
                  <span className="iu-step-n nums" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span className="iu-step-t">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </Section>
  );
}
