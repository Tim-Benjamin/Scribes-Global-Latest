import { useRef } from "react";
import { gsap, useGsap } from "../../../fx";
import "./formkit.css";

const COLORS = ["var(--cyan)", "var(--magenta)", "#fff", "var(--purple)", "var(--paper)"];
const COUNT = 46;

/** Deterministic pseudo-random so render stays pure. */
function rand(i: number, salt: number) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * A burst of brand discs and rings fired from the centre of the parent
 * when mounted — the "it went through" moment. Purely decorative.
 */
export default function Celebrate({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    const discs = scope.querySelectorAll<HTMLElement>(".fk-confetti-d");
    const w = scope.clientWidth;
    const h = scope.clientHeight;
    discs.forEach((d, i) => {
      const angle = rand(i, 1) * Math.PI * 2;
      const power = 0.35 + rand(i, 2) * 0.65;
      const dx = Math.cos(angle) * w * 0.55 * power;
      const up = -(h * 0.25 + rand(i, 3) * h * 0.45) * power;
      gsap.timeline({ delay: rand(i, 4) * 0.18 })
        .fromTo(d, { x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }, {
          x: dx * 0.7,
          y: up,
          scale: 1,
          rotate: (rand(i, 5) - 0.5) * 360,
          duration: 0.7,
          ease: "power3.out",
        })
        .to(d, {
          x: dx,
          y: h * (0.35 + rand(i, 6) * 0.4),
          rotate: `+=${(rand(i, 7) - 0.5) * 540}`,
          duration: 1.6 + rand(i, 8),
          ease: "power1.in",
        })
        .to(d, { opacity: 0, duration: 0.5 }, "-=0.6");
    });
  }, [], ref);

  return (
    <div ref={ref} className={`fk-confetti ${className ?? ""}`} aria-hidden="true">
      {Array.from({ length: COUNT }, (_, i) => {
        const size = 0.5 + rand(i, 9) * 1.6;
        const ring = rand(i, 10) > 0.72;
        const color = COLORS[i % COLORS.length];
        return (
          <span
            key={i}
            className={`fk-confetti-d ${ring ? "is-ring" : ""}`}
            style={{
              width: `${size}rem`,
              height: `${size}rem`,
              ["--c" as string]: color,
            }}
          />
        );
      })}
    </div>
  );
}
