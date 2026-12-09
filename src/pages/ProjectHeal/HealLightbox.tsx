import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "../../fx";
import { useMotionEngine } from "../../components/motion/motion-context";
import { HEAL_UI } from "../../content/project-heal";

export interface LightboxImage {
  src: string;
  alt: string;
}

interface HealLightboxProps {
  image: LightboxImage | null;
  onClose: () => void;
}

/**
 * Same behaviour as the old preview: click any photo to enlarge,
 * Escape / backdrop / close button dismiss, page scroll is locked
 * while it's open. Now it irises open and returns focus on close.
 */
export default function HealLightbox({ image, onClose }: HealLightboxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const engine = useMotionEngine();

  useEffect(() => {
    if (!image) return undefined;
    const el = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    engine.lenis.current?.stop();
    closeRef.current?.focus({ preventScroll: true });

    if (el && !prefersReducedMotion()) {
      gsap.fromTo(el, { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(80% at 50% 50%)", duration: 0.8, ease: "sg.inOut" });
      gsap.fromTo(
        el.querySelector(".heal-lb-figure"),
        { scale: 0.88, y: 30, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.9, delay: 0.2, ease: "sg.out" },
      );
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      engine.lenis.current?.start();
      previous?.focus?.({ preventScroll: true });
    };
  }, [image, engine, onClose]);

  if (!image) return null;

  return (
    <div
      ref={ref}
      className="heal-lb theme-night"
      role="dialog"
      aria-modal="true"
      aria-label={HEAL_UI.previewLabel}
      onClick={onClose}
      data-lenis-prevent
    >
      <button
        ref={closeRef}
        type="button"
        className="heal-lb-close"
        onClick={onClose}
        aria-label={HEAL_UI.closePreview}
        data-cursor="Close"
      >
        <span aria-hidden="true">×</span>
      </button>
      <figure className="heal-lb-figure" onClick={(e) => e.stopPropagation()}>
        <img src={image.src} alt={image.alt} />
        <figcaption>{image.alt}</figcaption>
      </figure>
    </div>
  );
}
