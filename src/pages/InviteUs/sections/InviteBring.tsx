import { useEffect, useRef, useState } from "react";
import { gsap, isTouchDevice, prefersReducedMotion, Reveal, Section, Split } from "../../../fx";
import { INVITE_FORM, PERFORMANCE_TYPES } from "../../../content/invite-us";
import { HOME_IMAGES } from "../../../content/home";

const IMAGES = [HOME_IMAGES.poetry, HOME_IMAGES.gathering, HOME_IMAGES.mission, HOME_IMAGES.vision];

interface InviteBringProps {
  selected: string;
  onPick: (value: string) => void;
}

/**
 * The performance types as an editorial index. Hovering floats a photo
 * after the pointer; choosing a row pre-fills the form's "Performance
 * type" field and glides down to the form.
 */
export default function InviteBring({ selected, onPick }: InviteBringProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const float = floatRef.current;
    if (!float || isTouchDevice() || prefersReducedMotion()) return undefined;
    const xTo = gsap.quickTo(float, "x", { duration: 0.7, ease: "power3.out" });
    const yTo = gsap.quickTo(float, "y", { duration: 0.7, ease: "power3.out" });
    const rTo = gsap.quickTo(float, "rotate", { duration: 0.9, ease: "power3.out" });
    let lastX = 0;
    const move = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      rTo(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.5));
      lastX = e.clientX;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useEffect(() => {
    const float = floatRef.current;
    if (!float || prefersReducedMotion()) return;
    gsap.to(float, {
      scale: active === null ? 0 : 1,
      opacity: active === null ? 0 : 1,
      duration: 0.6,
      ease: active === null ? "power3.in" : "back.out(1.6)",
      overwrite: "auto",
    });
  }, [active]);

  return (
    <Section theme="paper" className="iu-bring" ariaLabelledby="iu-bring-title">
      <div className="wrap">
        <header className="iu-bring-head">
          <Reveal><p className="kicker">{INVITE_FORM.labels.performanceType}</p></Reveal>
          <Split as="h2" id="iu-bring-title" text={INVITE_FORM.groups.experience} className="t-display" by="chars" stagger={0.02} />
        </header>

        <div ref={rootRef} className="iu-bring-list" onPointerLeave={() => setActive(null)}>
          <ul>
            {PERFORMANCE_TYPES.map((item, i) => {
              const on = selected === item;
              return (
                <li key={item}>
                  <button
                    type="button"
                    className={`iu-bring-row ${active !== null && active !== i ? "is-dim" : ""} ${on ? "is-picked" : ""}`}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    onClick={() => onPick(item)}
                    aria-pressed={on}
                    data-cursor="Choose"
                  >
                    <span className="iu-bring-thumb" aria-hidden="true">
                      <img src={IMAGES[i % IMAGES.length]} alt="" loading="lazy" />
                    </span>
                    <span className="iu-bring-title">
                      <span className="iu-bring-roll" data-text={item}>{item}</span>
                    </span>
                    <span className="iu-bring-tick" aria-hidden="true">
                      <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div ref={floatRef} className="iu-bring-float" aria-hidden="true">
            {PERFORMANCE_TYPES.map((item, i) => (
              <div key={item} className={`iu-bring-float-img ${active === i ? "is-on" : ""}`}>
                <img src={IMAGES[i % IMAGES.length]} alt="" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
