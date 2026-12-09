import { useCallback } from "react";
import { useMotionEngine } from "../../../components/motion/motion-context";
import { prefersReducedMotion } from "../../../fx";

/** Smooth-scroll (through Lenis when present) to an element id. */
export function useScrollToId() {
  const engine = useMotionEngine();
  return useCallback((id: string, focusSelector?: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const focus = () => {
      if (!focusSelector) return;
      el.querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true });
    };
    const lenis = engine.lenis.current;
    if (lenis && !prefersReducedMotion()) {
      lenis.scrollTo(el, { offset: -40, duration: 1.6, onComplete: focus });
    } else {
      el.scrollIntoView({ block: "start" });
      focus();
    }
  }, [engine]);
}
