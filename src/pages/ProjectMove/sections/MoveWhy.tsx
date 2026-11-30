import { useEffect, useRef } from "react";
import { gsap, useGsap, prefersReducedMotion, Media, Split, Reveal } from "../../../fx";
import { useMotionEngine } from "../../../components/motion/motion-context";
import { MOVE_WHY } from "../../../content/project-move";
import Runs from "../Runs";

const BARS = 32;

/**
 * The practical case. A live level-meter under the photo jumps harder the
 * faster you scroll — the page is literally louder when it moves.
 */
export default function MoveWhy() {
  const ref = useRef<HTMLElement>(null);
  const engine = useMotionEngine();

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    scope.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
      const d = Number(el.dataset.depth ?? 1);
      gsap.fromTo(el, { yPercent: 60 * d }, {
        yPercent: -60 * d,
        ease: "none",
        scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  }, [], ref);

  useEffect(() => {
    const scope = ref.current;
    if (!scope || prefersReducedMotion()) return undefined;
    const meter = scope.querySelector<HTMLElement>(".mv-meter");
    if (!meter) return undefined;
    let amp = 0.35;
    const tick = () => {
      const target = 0.35 + Math.min(Math.abs(engine.scroll.current.velocity) * 0.06, 0.65);
      amp += (target - amp) * 0.08;
      meter.style.setProperty("--amp", amp.toFixed(3));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [engine]);

  return (
    <section ref={ref} className="mv-why section" data-theme="cyan" aria-labelledby="mv-why-title">
      <div className="wrap mv-why-grid">
        <div className="mv-why-visual">
          <Media src={MOVE_WHY.image} alt={MOVE_WHY.imageAlt} reveal="iris" className="mv-why-media" parallax={16} />
          {MOVE_WHY.chips.map((c, i) => (
            <div key={c.title} className={`mv-chip mv-chip--${i === 0 ? "top" : "bottom"} theme-night`} data-depth={i === 0 ? 0.6 : 1}>
              <span className="mv-chip-glyph" aria-hidden="true">{c.glyph}</span>
              <span>
                <strong>{c.title}</strong>
                <small>{c.note}</small>
              </span>
            </div>
          ))}
          <div className="mv-meter" aria-hidden="true">
            {Array.from({ length: BARS }, (_, i) => (
              <span key={i} style={{ ["--h" as string]: `${18 + ((i * 37) % 72)}%`, ["--d" as string]: `${(i % 7) * -0.13}s` }} />
            ))}
          </div>
        </div>

        <div className="mv-why-copy">
          <Reveal><p className="kicker">{MOVE_WHY.kicker}</p></Reveal>
          <h2 id="mv-why-title" className="t-h1 mv-why-title">
            <Split as="span" text={MOVE_WHY.titleLead} effect="tilt" />{" "}
            <Split as="span" text={MOVE_WHY.titleAccent} effect="tilt" delay={0.1} className="t-italic" />
          </h2>
          <Reveal className="mv-why-paras" stagger={0.1}>
            {MOVE_WHY.paragraphs.map((p, i) => <p key={i} className="t-body"><Runs runs={p} markClass="mv-strong" /></p>)}
          </Reveal>
          <Reveal>
            <blockquote className="mv-why-quote">
              <p>{MOVE_WHY.quote}</p>
              <cite>{MOVE_WHY.quoteCite}</cite>
            </blockquote>
          </Reveal>
          <Reveal className="mv-fund theme-night">
            <div className="mv-fund-top">
              <strong>{MOVE_WHY.fund.title}</strong>
              <span className="mv-fund-status"><span className="mv-dot" aria-hidden="true" />{MOVE_WHY.fund.status}</span>
            </div>
            <div className="mv-fund-track" aria-hidden="true"><span /></div>
            <p className="t-small">{MOVE_WHY.fund.note}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
