import { useEffect, useRef } from "react";
import { gsap, isTouchDevice, prefersReducedMotion } from "./gsap";

type Tone = "light" | "dark" | "media";

const LIGHT_THEMES = new Set(["paper", "cyan"]);

/**
 * What is the cursor sitting on? Walks up from the hovered element to the
 * first opaque background and checks its brightness. Pictures and video
 * count as "media" (the cursor gets a halo so it reads on any photo).
 * Falls back to the page palette ThemeController is currently showing.
 */
function toneAt(el: Element | null): Tone {
  for (let n: Element | null = el; n && n !== document.documentElement; n = n.parentElement) {
    if (n.matches("img, video, canvas, picture, iframe, .media-fallback")) return "media";
    const bg = getComputedStyle(n).backgroundColor;
    const m = bg.match(/rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/);
    if (!m) continue;
    const alpha = m[4] === undefined ? 1 : Number(m[4]);
    if (alpha < 0.5) continue;
    const [r, g, b] = [m[1], m[2], m[3]].map((v) => Number(v) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? "light" : "dark";
  }
  return LIGHT_THEMES.has(document.documentElement.dataset.pageTheme ?? "paper") ? "light" : "dark";
}

/**
 * Two-part cursor: a precise dot plus a lagging disc that swells
 * into a labelled bubble over anything carrying data-cursor="Label",
 * and tightens over plain links and buttons. Movement never touches
 * React state.
 */
export default function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const disc = discRef.current;
    const label = labelRef.current;
    if (!dot || !disc || !label || isTouchDevice() || prefersReducedMotion()) return undefined;

    document.documentElement.classList.add("has-cursor");
    gsap.set([dot, disc], { xPercent: -50, yPercent: -50, x: -100, y: -100 });
    const dx = gsap.quickTo(dot, "x", { duration: 0.08, ease: "none" });
    const dy = gsap.quickTo(dot, "y", { duration: 0.08, ease: "none" });
    const cx = gsap.quickTo(disc, "x", { duration: 0.55, ease: "power3.out" });
    const cy = gsap.quickTo(disc, "y", { duration: 0.55, ease: "power3.out" });

    let mode = "";
    let tone: Tone | "" = "";
    let lastTarget: Element | null = null;
    const setTone = (next: Tone) => {
      if (next === tone) return;
      tone = next;
      disc.dataset.tone = next;
      dot.dataset.tone = next;
    };
    const setMode = (next: string, text = "") => {
      if (next === mode && label.textContent === text) return;
      mode = next;
      label.textContent = text;
      disc.dataset.mode = next;
      dot.dataset.mode = next;
    };

    const move = (e: PointerEvent) => {
      dx(e.clientX);
      dy(e.clientY);
      cx(e.clientX);
      cy(e.clientY);
    };

    const over = (e: Event) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      lastTarget = t;
      setTone(toneAt(t));
      const labelled = t.closest<HTMLElement>("[data-cursor]");
      if (labelled && labelled.dataset.cursor) {
        setMode("label", labelled.dataset.cursor);
        return;
      }
      if (t.closest("a, button, [role='button'], label, select, summary")) {
        setMode("link");
        return;
      }
      if (t.closest("input, textarea")) {
        setMode("text");
        return;
      }
      setMode("");
    };

    const down = () => gsap.to(disc, { scale: 0.8, duration: 0.2 });
    const up = () => gsap.to(disc, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" });
    const leave = () => gsap.to([dot, disc], { opacity: 0, duration: 0.3 });
    const enter = () => gsap.to([dot, disc], { opacity: 1, duration: 0.3 });

    let raf = 0;
    const recheck = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setTone(toneAt(lastTarget)));
    };
    const settle = setInterval(recheck, 400);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", recheck, { passive: true });
    document.addEventListener("pointerover", over);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.addEventListener("pointerenter", enter);

    return () => {
      document.documentElement.classList.remove("has-cursor");
      cancelAnimationFrame(raf);
      clearInterval(settle);
      window.removeEventListener("scroll", recheck);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.removeEventListener("pointerenter", enter);
    };
  }, []);

  return (
    <div className="cursor" aria-hidden="true">
      <div ref={discRef} className="cursor-disc">
        <span ref={labelRef} className="cursor-label" />
      </div>
      <div ref={dotRef} className="cursor-dot" />
    </div>
  );
}
