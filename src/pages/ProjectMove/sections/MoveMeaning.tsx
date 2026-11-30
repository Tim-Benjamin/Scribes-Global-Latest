import { useEffect, useRef } from "react";
import { gsap, useGsap, prefersReducedMotion, Split, Reveal } from "../../../fx";
import { useMotionEngine } from "../../../components/motion/motion-context";
import { MOVE_MEANING } from "../../../content/project-move";

const PANEL_THEMES = ["theme-purple", "theme-magenta", "theme-cyan", "theme-paper"];

/**
 * Pinned sideways run through the acronym. Each panel arrives as a single
 * giant letter; as it slides to centre the rest of the word unfolds out of
 * it. Scroll speed leans the whole track.
 */
export default function MoveMeaning() {
  const ref = useRef<HTMLElement>(null);
  const engine = useMotionEngine();

  useGsap(({ scope }) => {
    const pin = scope.querySelector<HTMLElement>(".mv-mean-pin");
    const track = scope.querySelector<HTMLElement>(".mv-mean-track");
    const bar = scope.querySelector<HTMLElement>(".mv-mean-bar i");
    if (!pin || !track) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.9,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            if (bar) bar.style.transform = `scaleX(${self.progress})`;
          },
        },
      });

      track.querySelectorAll<HTMLElement>(".mv-pillar").forEach((panel) => {
        const letter = panel.querySelector<HTMLElement>(".mv-pl-letter");
        const rest = panel.querySelector<HTMLElement>(".mv-pl-rest");
        const restIn = panel.querySelector<HTMLElement>(".mv-pl-rest-i");
        const copy = panel.querySelector<HTMLElement>(".mv-pl-copy");
        const ghost = panel.querySelector<HTMLElement>(".mv-pl-ghost");
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: panel,
            containerAnimation: tween,
            start: "left 92%",
            end: "left 18%",
            scrub: true,
          },
        });
        tl.fromTo(letter, { scale: 2.1, rotate: -8 }, { scale: 1, rotate: 0, ease: "power2.out", duration: 1 }, 0)
          .fromTo(rest, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut", duration: 0.8 }, 0.2)
          .fromTo(restIn, { xPercent: -60 }, { xPercent: 0, ease: "power2.out", duration: 0.8 }, 0.2)
          .fromTo(copy, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4 }, 0.65);
        if (ghost) {
          gsap.fromTo(ghost, { xPercent: 30 }, {
            xPercent: -30,
            ease: "none",
            scrollTrigger: { trigger: panel, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
          });
        }
      });
    });
    return () => mm.revert();
  }, [], ref);

  // Vertical scroll speed becomes sideways lean while pinned.
  useEffect(() => {
    const scope = ref.current;
    if (!scope || prefersReducedMotion()) return undefined;
    const lean = scope.querySelector<HTMLElement>(".mv-mean-lean");
    if (!lean) return undefined;
    let s = 0;
    const tick = () => {
      const target = window.innerWidth >= 900 ? gsap.utils.clamp(-8, 8, engine.scroll.current.velocity * -0.35) : 0;
      s += (target - s) * 0.1;
      lean.style.transform = `skewX(${s.toFixed(2)}deg)`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [engine]);

  return (
    <section ref={ref} className="mv-meaning" data-theme="night" aria-labelledby="mv-mean-title">
      <div className="mv-mean-pin">
        <header className="mv-mean-head wrap">
          <Reveal><p className="kicker">{MOVE_MEANING.kicker}</p></Reveal>
          <h2 id="mv-mean-title" className="mv-mean-title t-display">
            <Split as="span" text={MOVE_MEANING.titleLead} effect="tilt" />{" "}
            <Split as="span" text={MOVE_MEANING.titleAccent} effect="tilt" delay={0.12} className="t-italic mv-accent" />
          </h2>
        </header>

        <div className="mv-mean-viewport" data-lenis-prevent-touch>
          <div className="mv-mean-lean">
            <ol className="mv-mean-track">
              {MOVE_MEANING.pillars.map((p, i) => (
                <li key={p.word} className={`mv-pillar ${PANEL_THEMES[i]}`}>
                  <span className="mv-pl-ghost t-outline" aria-hidden="true">{p.letter}</span>
                  <h3 className="mv-pl-word">
                    <span className="mv-pl-letter">{p.letter}</span>
                    <span className="mv-pl-rest"><span className="mv-pl-rest-i">{p.word.slice(p.letter.length)}</span></span>
                  </h3>
                  <p className="mv-pl-copy t-lead">{p.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="mv-mean-bar wrap" aria-hidden="true"><span><i /></span></div>
      </div>
    </section>
  );
}
