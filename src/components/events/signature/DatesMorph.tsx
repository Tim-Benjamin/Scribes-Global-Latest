import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { gsap, prefersReducedMotion } from "../../../fx";
import { EVENTS_SIGNATURE as T, type SignatureEvent } from "../../../content/events";
import type { EventItem } from "../../../lib/supabase/queries/events";

type Props = {
  signature: SignatureEvent;
  dates: EventItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const fmtDay = new Intl.DateTimeFormat("en-GB", { day: "2-digit" });
const fmtMonth = new Intl.DateTimeFormat("en-GB", { month: "short" });
const fmtFull = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

/**
 * "See upcoming dates": the pill grows out of itself into a panel with
 * the dates, and shrinks back into the pill when closed. No page change.
 */
export default function DatesMorph({ signature, dates, open, onOpenChange }: Props) {
  const morphRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closedSize = useRef<{ w: number; h: number } | null>(null);
  const wasOpen = useRef(open);

  // Grow: measure the pill, render the panel, animate from pill size to panel size.
  useLayoutEffect(() => {
    const el = morphRef.current;
    if (!el || open === wasOpen.current) return;
    wasOpen.current = open;
    if (!open) return;
    const reduced = prefersReducedMotion();
    const panel = el.querySelector<HTMLElement>(".evs-dates-panel");
    const from = closedSize.current;
    if (!reduced && from) {
      const to = { w: el.offsetWidth, h: el.offsetHeight };
      gsap.fromTo(
        el,
        { width: from.w, height: from.h, borderRadius: 999 },
        { width: to.w, height: to.h, borderRadius: 24, duration: 0.7, ease: "expo.out", clearProps: "width,height,borderRadius" },
      );
      if (panel) gsap.fromTo(panel.children, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.05, delay: 0.18 });
    }
    closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  function handleOpen() {
    const el = morphRef.current;
    if (el) closedSize.current = { w: el.offsetWidth, h: el.offsetHeight };
    onOpenChange(true);
  }

  // Shrink: animate down to the remembered pill size, then swap back to the pill.
  function handleClose() {
    const el = morphRef.current;
    const to = closedSize.current;
    const finish = () => {
      onOpenChange(false);
      requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
    };
    if (!el || !to || prefersReducedMotion()) return finish();
    const panel = el.querySelector<HTMLElement>(".evs-dates-panel");
    if (panel) gsap.to(panel, { opacity: 0, duration: 0.18 });
    gsap.fromTo(
      el,
      { width: el.offsetWidth, height: el.offsetHeight, borderRadius: 24 },
      {
        width: to.w,
        height: to.h,
        borderRadius: 999,
        duration: 0.5,
        ease: "expo.inOut",
        onComplete: () => {
          gsap.set(el, { clearProps: "width,height,borderRadius" });
          if (panel) gsap.set(panel, { clearProps: "opacity" });
          finish();
        },
      },
    );
  }

  return (
    <div className="evs-dates">
      <div
        ref={morphRef}
        className={`evs-dates-morph evs-dates-morph--${signature.accent}${open ? " is-open" : ""}`}
        onKeyDown={(e) => {
          if (open && e.key === "Escape") {
            e.stopPropagation();
            handleClose();
          }
        }}
      >
        {!open ? (
          <button ref={triggerRef} type="button" className="evs-dates-trigger" aria-expanded="false" onClick={handleOpen}>
            <span className="evs-dates-plus" aria-hidden="true">+</span>
            {T.datesButton}
          </button>
        ) : (
          <div className="evs-dates-panel" role="dialog" aria-modal="false" aria-label={`${signature.title} — ${T.datesTitle}`}>
            <div className="evs-dates-head">
              <div>
                <p className="evs-dates-kicker">{T.datesTitle}</p>
                <p className="evs-dates-rhythm">{signature.rhythm}</p>
              </div>
              <button ref={closeRef} type="button" className="evs-dates-close" onClick={handleClose} aria-label={T.close}>
                <span aria-hidden="true">×</span>
              </button>
            </div>

            {dates.length === 0 ? (
              <p className="evs-dates-empty">{T.datesEmpty}</p>
            ) : (
              <ul className="evs-dates-list">
                {dates.slice(0, 4).map((event) => {
                  const start = new Date(event.start_date);
                  return (
                    <li key={event.id}>
                      <span className="evs-dates-cal" aria-hidden="true">
                        <strong>{fmtDay.format(start)}</strong>
                        {fmtMonth.format(start)}
                      </span>
                      <span className="evs-dates-info">
                        <span className="evs-dates-title">{event.title}</span>
                        <span className="evs-dates-meta">
                          {fmtFull.format(start)}
                          {event.location ? ` · ${event.location}` : ""}
                        </span>
                      </span>
                      <Link className="evs-dates-link" to={`/events/${event.slug}`}>
                        {T.datesMore} <span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
