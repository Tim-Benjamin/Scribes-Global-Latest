import { useRef, type CSSProperties } from "react";
import { ImageTrail, Section, Split, gsap, isTouchDevice, onPageReady, useGsap } from "../../../fx";
import { MEDIA_HERO } from "../../../content/media";
import Backdrop from "../../../components/media/Backdrop";
import type { Backdrop as BackdropData } from "../../../lib/supabase/queries/pageMedia";

/** Resting spots for the touch collage (percent of the hero). */
const DRIFT = [
  { x: 6, y: 14, r: -7 },
  { x: 62, y: 8, r: 5 },
  { x: 74, y: 46, r: -4 },
  { x: 10, y: 58, r: 6 },
  { x: 40, y: 72, r: -3 },
  { x: 82, y: 76, r: 8 },
  { x: 34, y: 26, r: 3 },
];

/**
 * Pointer-driven photo trail behind a three-line kinetic title.
 * The lines lean with the pointer and peel apart on scroll; on
 * arrival a short scripted sweep drops the first photos so the
 * effect explains itself. Touch screens get a slow drifting collage.
 */
export default function MediaHero({ images, backdrop }: { images: string[]; backdrop?: BackdropData | null }) {
  // With an admin-chosen photo/video, it fills the hero and the photo trail steps aside.
  const trail = backdrop ? [] : images;
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    const lines = Array.from(scope.querySelectorAll<HTMLElement>(".md-title .sl"));
    const fades = scope.querySelectorAll<HTMLElement>(".md-fade");
    if (reduced || !lines.length) return undefined;

    gsap.set(fades, { opacity: 0, y: 24 });
    const area = scope.querySelector<HTMLElement>(".md-trail");
    let sweep: gsap.core.Tween | null = null;

    const stop = onPageReady(() => {
      gsap.to(fades, { opacity: 1, y: 0, stagger: 0.08, duration: 1, delay: 0.7 });
      // Scripted sweep: synthetic pointer moves along a lazy S-curve.
      if (area && trail.length && !isTouchDevice()) {
        const p = { t: 0 };
        sweep = gsap.to(p, {
          t: 1,
          duration: 1.8,
          delay: 0.5,
          ease: "power1.inOut",
          onUpdate: () => {
            const r = area.getBoundingClientRect();
            const x = r.left + r.width * (0.12 + 0.76 * p.t);
            const y = r.top + r.height * (0.5 + Math.sin(p.t * Math.PI * 2) * 0.22);
            area.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, bubbles: true }));
          },
        });
      }
    });

    // Scroll: the lines peel apart in alternating directions.
    lines.forEach((line, i) => {
      gsap.to(line, {
        x: () => (i % 2 ? 1 : -1) * window.innerWidth * 0.18,
        ease: "none",
        scrollTrigger: { trigger: scope, start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true },
      });
    });

    // Pointer: each line leans a different amount, like layered paper.
    let onMove: ((e: PointerEvent) => void) | null = null;
    if (!isTouchDevice()) {
      const movers = lines.map((line) => gsap.quickTo(line, "xPercent", { duration: 1.1, ease: "power3.out" }));
      const skews = lines.map((line) => gsap.quickTo(line, "skewX", { duration: 0.8, ease: "power3.out" }));
      let lastX = 0;
      onMove = (e: PointerEvent) => {
        const n = e.clientX / window.innerWidth - 0.5;
        const v = gsap.utils.clamp(-10, 10, (e.clientX - lastX) * 0.25);
        lastX = e.clientX;
        movers.forEach((to, i) => to(n * (i + 1) * -2.4));
        skews.forEach((to) => to(-v));
      };
      scope.addEventListener("pointermove", onMove);
    }

    return () => {
      stop();
      sweep?.kill();
      if (onMove) scope.removeEventListener("pointermove", onMove);
    };
  }, [trail.length], ref);

  return (
    <Section ref={ref} theme={backdrop ? "night" : "paper"} flush className={`md-hero${backdrop ? " md-hero--media" : ""}`} ariaLabelledby="md-title">
      {backdrop ? <Backdrop media={backdrop} className="md-hero-bg" /> : null}
      <ImageTrail images={trail} className="md-trail" threshold={70}>
        {trail.length ? (
          <div className="md-drift" aria-hidden="true">
            {DRIFT.map((spot, i) => (
              <span
                key={i}
                className="md-drift-img"
                style={{ "--x": `${spot.x}%`, "--y": `${spot.y}%`, "--r": `${spot.r}deg`, "--i": i } as CSSProperties}
              >
                <img src={trail[i % trail.length]} alt="" loading="lazy" />
              </span>
            ))}
          </div>
        ) : null}

        <div className="md-hero-inner wrap">
          <div className="md-hero-top md-fade">
            <span className="md-hero-brand">{MEDIA_HERO.brand}</span>
            <span className="md-hero-tag">{MEDIA_HERO.tagline}</span>
          </div>

          <div className="md-hero-mid">
            <p className="kicker md-fade">{MEDIA_HERO.kicker}</p>
            <Split as="h1" id="md-title" text={MEDIA_HERO.title} by="chars" trigger="load" effect="rise" stagger={0.035} className="md-title" />
          </div>

          <div className="md-hero-foot">
            <div className="md-hero-intro-wrap md-fade">
              <p className="md-hero-intro t-lead">{MEDIA_HERO.intro}</p>
              <a className="md-hero-share" href="#share">
                <span aria-hidden="true">✦</span> {MEDIA_HERO.share}
              </a>
            </div>
            <span className="md-hero-hint md-fade" aria-hidden="true">
              <span className="md-hero-hint-dot" />
            </span>
          </div>
        </div>
      </ImageTrail>
    </Section>
  );
}
