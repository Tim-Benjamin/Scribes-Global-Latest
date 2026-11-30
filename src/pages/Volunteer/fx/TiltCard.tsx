import { useRef, type PointerEvent, type ReactNode } from "react";
import { gsap, isTouchDevice, prefersReducedMotion } from "../../../fx";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Max tilt in degrees. */
  max?: number;
}

/**
 * Card that leans toward the pointer and catches a light glint at the
 * pointer position. Flat on touch screens and with reduced motion.
 */
export default function TiltCard({ children, className, max = 7 }: TiltCardProps) {
  const innerRef = useRef<HTMLDivElement>(null);

  const move = (e: PointerEvent<HTMLElement>) => {
    const inner = innerRef.current;
    if (!inner || isTouchDevice() || prefersReducedMotion()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    inner.style.setProperty("--gx", `${px * 100}%`);
    inner.style.setProperty("--gy", `${py * 100}%`);
    gsap.to(inner, {
      rotateY: (px - 0.5) * max * 2,
      rotateX: (0.5 - py) * max * 2,
      duration: 0.6,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  const leave = () => {
    const inner = innerRef.current;
    if (!inner) return;
    gsap.to(inner, { rotateX: 0, rotateY: 0, duration: 0.9, ease: "elastic.out(1, 0.6)", overwrite: "auto" });
  };

  return (
    <article className={`vo-tilt ${className ?? ""}`} onPointerMove={move} onPointerLeave={leave}>
      <div ref={innerRef} className="vo-tilt-inner">
        {children}
        <span className="vo-tilt-glint" aria-hidden="true" />
      </div>
    </article>
  );
}
