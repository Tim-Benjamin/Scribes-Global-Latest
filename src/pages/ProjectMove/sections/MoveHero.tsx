import { useEffect, useRef, useState, type TouchEvent } from "react";
import { gsap, useGsap, onPageReady, prefersReducedMotion, RollButton, Badge } from "../../../fx";
import { useMotionEngine } from "../../../components/motion/motion-context";
import { MOVE_DONATION_URL, MOVE_HERO, MOVE_HERO_SLIDES } from "../../../content/project-move";

const SLIDE_MS = 6500;

/** The word, drawn twice: ink on paper, and white inside the photo frame. */
function Word() {
  return (
    <span className="mv-hero-wordbox" aria-hidden="true">
      <span className="mv-hero-lead mv-hero-ui">{MOVE_HERO.titleLead}</span>
      <span className="mv-hero-letters">
        {Array.from(MOVE_HERO.titleWord).map((ch) => (
          <span className="mv-letter" key={ch}>
            <span className="mv-letter-v">
              <span className="mv-letter-m"><span className="mv-letter-i">{ch}</span></span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * MOVE is four loose letters. They rise in on arrival, wobble and skew with
 * scroll speed, then fly apart as you scroll — and the slideshow that sat
 * behind them tears open to full-bleed, revealing the meaning underneath.
 */
export default function MoveHero() {
  const ref = useRef<HTMLElement>(null);
  const engine = useMotionEngine();
  const total = MOVE_HERO_SLIDES.length;

  const [slide, setSlide] = useState({ current: 0, prev: -1 });
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(0);

  /* ---------- slideshow (same timing + controls as before) ---------- */
  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      setSlide((s) => ({ current: (s.current + 1) % total, prev: s.current }));
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [paused, total]);

  const goNext = () => setSlide((s) => ({ current: (s.current + 1) % total, prev: s.current }));
  const goPrevious = () => setSlide((s) => ({ current: (s.current - 1 + total) % total, prev: s.current }));

  const onTouchStart = (e: TouchEvent<HTMLElement>) => {
    touchStart.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const distance = e.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) < 50) return;
    if (distance < 0) goNext();
    else goPrevious();
  };

  /* ---------- scroll velocity → letters skew and bob ---------- */
  useEffect(() => {
    const scope = ref.current;
    if (!scope || prefersReducedMotion()) return undefined;
    const vs = Array.from(scope.querySelectorAll<HTMLElement>(".mv-letter-v"));
    let s = 0;
    const tick = () => {
      const v = engine.scroll.current.velocity;
      const target = gsap.utils.clamp(-22, 22, v * -0.9);
      s += (target - s) * 0.1;
      vs.forEach((el, n) => {
        const side = (n % 4) - 1.5;
        el.style.transform = `translateY(${(s * side * 1.4).toFixed(2)}px) skewX(${(s * (1 + Math.abs(side) * 0.3)).toFixed(2)}deg)`;
      });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [engine]);

  /* ---------- intro + scroll choreography ---------- */
  useGsap(({ reduced, scope }) => {
    const letters = Array.from(scope.querySelectorAll<HTMLElement>(".mv-letter"));
    const inners = scope.querySelectorAll<HTMLElement>(".mv-letter-i");
    const words = scope.querySelectorAll<HTMLElement>(".mv-hero-wordbox");
    const frame = scope.querySelector<HTMLElement>(".mv-hero-frame");
    const frameIn = scope.querySelector<HTMLElement>(".mv-hero-frame-in");
    const shade = scope.querySelector<HTMLElement>(".mv-hero-shade");
    const ui = scope.querySelectorAll<HTMLElement>(".mv-hero-ui");
    const finale = scope.querySelector<HTMLElement>(".mv-hero-finale");
    const bits = scope.querySelectorAll<HTMLElement>(".mv-fin");
    if (reduced || !frame || !frameIn || !words.length || !finale) return undefined;

    gsap.set(inners, { yPercent: 112 });
    gsap.set(ui, { opacity: 0, y: 24 });
    gsap.set(frameIn, { clipPath: "inset(50% 50% 50% 50%)" });

    const stop = onPageReady(() => {
      gsap.timeline()
        .to(inners, { yPercent: 0, duration: 1.3, stagger: 0.09, ease: "sg.out" })
        .to(frameIn, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "sg.inOut" }, 0.2)
        .to(ui, { opacity: 1, y: 0, duration: 1, stagger: 0.08 }, 0.6);
    });

    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 760px)", narrow: "(max-width: 759px)" }, (c) => {
      const wide = Boolean(c.conditions?.wide);
      const w = () => window.innerWidth;
      const h = () => window.innerHeight;
      const flights = [
        { x: () => -w() * 0.62, y: () => -h() * 0.08, rotate: -18 },
        { x: () => -w() * 0.22, y: () => -h() * 0.62, rotate: 10 },
        { x: () => w() * 0.22, y: () => h() * 0.62, rotate: -10 },
        { x: () => w() * 0.62, y: () => h() * 0.08, rotate: 18 },
      ];
      const tl = gsap.timeline({
        scrollTrigger: { trigger: scope, start: "top top", end: "bottom bottom", scrub: 1, invalidateOnRefresh: true },
      });
      tl.to(ui, { opacity: 0, y: -30, duration: 0.1, stagger: 0 }, 0)
        .fromTo(frame,
          { clipPath: wide ? "inset(20% 33% 20% 33% round 36px)" : "inset(27% 10% 27% 10% round 24px)" },
          { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 0.6, ease: "power2.inOut" }, 0)
        .fromTo(frameIn, { scale: 1.35 }, { scale: 1, duration: 0.6, ease: "power2.inOut" }, 0);
      letters.forEach((el, n) => {
        const i = n % 4;
        tl.to(el, { ...flights[i], scale: 1.25, duration: 0.55, ease: "power2.in" }, 0.03 + Math.abs(i - 1.5) * 0.02);
      });
      tl.to(words, { opacity: 0, duration: 0.08 }, 0.5)
        .to(shade, { opacity: 1, duration: 0.2 }, 0.42)
        .to(finale, { autoAlpha: 1, duration: 0.01 }, 0.56)
        .fromTo(bits, { opacity: 0, y: 60 }, { opacity: 1, y: 0, stagger: 0.025, duration: 0.18 }, 0.57)
        .to({}, { duration: 0.18 });
    });

    return () => {
      stop();
      mm.revert();
    };
  }, [], ref);

  const current = MOVE_HERO_SLIDES[slide.current];

  return (
    <section
      ref={ref}
      className="mv-hero"
      data-theme="paper"
      aria-labelledby="mv-hero-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="mv-hero-stage">
        <div className="mv-hero-frame">
          <div className="mv-hero-frame-in">
            {MOVE_HERO_SLIDES.map((s, i) => (
              <div
                key={s.image}
                className={`mv-slide ${i === slide.current ? "is-active" : ""} ${i === slide.prev ? "is-prev" : ""}`}
              >
                <img src={s.image} alt="" loading={i === 0 ? "eager" : "lazy"} />
              </div>
            ))}
            <div className="mv-hero-shade" aria-hidden="true" />
          </div>
          <div className="mv-hero-word mv-hero-word--light" aria-hidden="true"><Word /></div>
        </div>

        <h1 id="mv-hero-title" className="mv-hero-word mv-hero-word--ink">
          <span className="sr-only">{MOVE_HERO.titleLead} {MOVE_HERO.titleWord}</span>
          <Word />
        </h1>

        <div className="mv-hero-top wrap mv-hero-ui">
          <p className="mv-hero-badge"><span className="mv-dot" aria-hidden="true" />{MOVE_HERO.badge}</p>
          <p className="mv-hero-caption" aria-live="polite">
            <span>{MOVE_HERO.captionOwner}</span>
            <strong key={slide.current} className="mv-caption-label">{current.label}</strong>
            <span className="nums mv-hero-count">{pad(slide.current + 1)} / {pad(total)}</span>
          </p>
        </div>

        <div className="mv-hero-bottom wrap mv-hero-ui">
          <p className="mv-hero-lede">{MOVE_HERO.description}</p>
          <Badge text="Scroll to move ✦ Scroll to move ✦ " className="mv-hero-spin">
            <span aria-hidden="true">↓</span>
          </Badge>
        </div>

        <div className="mv-hero-finale wrap">
          <ul className="mv-acronym" aria-label={MOVE_HERO.acronym.join(", ")}>
            {MOVE_HERO.acronym.map((wd) => (
              <li className="mv-fin" key={wd}>
                <strong>{wd.charAt(0)}</strong>{wd.slice(1)}
              </li>
            ))}
          </ul>
          <div className="mv-hero-fin-row">
            <ul className="mv-pills mv-fin">
              {MOVE_HERO.pills.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <div className="mv-fin mv-hero-cta">
              <RollButton href={MOVE_DONATION_URL} variant="light" size="lg" cursor="Give">{MOVE_HERO.cta}</RollButton>
            </div>
          </div>
          <div className="mv-hero-controls mv-fin">
            <button type="button" className="mv-arrow" onClick={goPrevious} aria-label="Previous slide" data-cursor="Prev">←</button>
            <div className="mv-rail" aria-hidden="true">
              <span className="nums">{pad(slide.current + 1)}</span>
              <i><b key={slide.current} className={paused ? "is-paused" : ""} /></i>
              <span className="nums">{pad(total)}</span>
            </div>
            <button type="button" className="mv-arrow" onClick={goNext} aria-label="Next slide" data-cursor="Next">→</button>
          </div>
        </div>
      </div>
    </section>
  );
}
