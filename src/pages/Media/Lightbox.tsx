import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap, prefersReducedMotion } from "../../fx/gsap";
import { useMotionEngine } from "../../components/motion/motion-context";
import "./lightbox.css";

export interface LightboxItem {
  src: string;
  title: string;
}

interface LightboxProps {
  items: LightboxItem[];
  /** Index of the open item, or null when closed. */
  index: number | null;
  onClose: () => void;
  onIndex: (index: number) => void;
}

/**
 * Full-screen photo viewer. Irises open from the centre, slides
 * between photos, and answers to ←/→/Esc. Shared by Media and Blog.
 */
export default function Lightbox({ items, index, onClose, onIndex }: LightboxProps) {
  const engine = useMotionEngine();
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastIndex = useRef<number | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const open = index !== null && items.length > 0;
  const safeIndex = open ? ((index % items.length) + items.length) % items.length : 0;
  const item = open ? items[safeIndex] : null;

  // Open / close: lock scroll, move focus, listen for keys.
  useEffect(() => {
    if (!open) return undefined;
    const root = rootRef.current;
    engine.lenis.current?.stop();
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    if (root && !prefersReducedMotion()) {
      gsap.fromTo(root, { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)", duration: 0.9, ease: "sg.inOut" });
    }
    return () => {
      engine.lenis.current?.start();
      lastIndex.current = null;
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, engine]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (items.length < 2) return;
      if (e.key === "ArrowRight") onIndex((safeIndex + 1) % items.length);
      if (e.key === "ArrowLeft") onIndex((safeIndex - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, safeIndex, items.length, onClose, onIndex]);

  // Slide the new photo in from the side we travelled towards.
  useEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    const prev = lastIndex.current;
    lastIndex.current = safeIndex;
    if (!root || prev === null || prev === safeIndex || prefersReducedMotion()) return;
    const forward = safeIndex === (prev + 1) % items.length;
    const fig = root.querySelector(".lb-figure");
    gsap.fromTo(fig, { xPercent: forward ? 12 : -12, opacity: 0, rotate: forward ? 2 : -2 }, {
      xPercent: 0, opacity: 1, rotate: 0, duration: 0.8, ease: "sg.out",
    });
  }, [open, safeIndex, items.length]);

  if (!open || !item) return null;

  const showImage = failed !== item.src;
  const many = items.length > 1;

  return createPortal(
    <div
      ref={rootRef}
      className="lb theme-night"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      data-lenis-prevent
    >
      <div className="lb-bar">
        {many ? (
          <span className="lb-count nums" aria-live="polite">
            {safeIndex + 1} / {items.length}
          </span>
        ) : <span />}
        <button ref={closeRef} type="button" className="lb-btn lb-close" onClick={onClose} data-cursor="Close">
          <span className="roll" data-text="Close">Close</span>
        </button>
      </div>

      <figure className="lb-figure" onClick={(e) => e.stopPropagation()}>
        {showImage ? (
          <img key={item.src} src={item.src} alt={item.title} onError={() => setFailed(item.src)} />
        ) : (
          <div className="lb-fallback media-fallback" role="img" aria-label={item.title} />
        )}
        <figcaption className="lb-caption">{item.title}</figcaption>
      </figure>

      {many ? (
        <div className="lb-nav" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="lb-btn"
            onClick={() => onIndex((safeIndex - 1 + items.length) % items.length)}
            data-cursor="Prev"
          >
            <span className="roll" data-text="Previous">Previous</span>
          </button>
          <button
            type="button"
            className="lb-btn"
            onClick={() => onIndex((safeIndex + 1) % items.length)}
            data-cursor="Next"
          >
            <span className="roll" data-text="Next">Next</span>
          </button>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
