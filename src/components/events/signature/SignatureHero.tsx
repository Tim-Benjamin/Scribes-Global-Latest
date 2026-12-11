import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CountUp, Section, gsap, onPageReady, prefersReducedMotion } from "../../../fx";
import { EVENTS_SIGNATURE as T, SIGNATURE_EVENTS } from "../../../content/events";
import type { EventItem } from "../../../lib/supabase/queries/events";
import { nextUpIndex, upcomingFor } from "../../../lib/events/signature";
import Backdrop from "../../media/Backdrop";
import { usePageMedia } from "../../../hooks/usePageMedia";
import { PAGE_MEDIA_KEYS } from "../../../lib/supabase/queries/pageMedia";
import DatesMorph from "./DatesMorph";
import "./signature.css";

type Props = {
  events: EventItem[];
  upcomingCount: number;
  totalCount: number;
  loading: boolean;
};

const SLIDE_SECONDS = 8;

/** Title split into words → characters, so it can build in letter by letter. */
function SplitTitle({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((word, w) => (
        <span className="evs-word" key={`${word}-${w}`}>
          {Array.from(word).map((ch, i) => (
            <span className="evs-char" key={i}>{ch}</span>
          ))}
        </span>
      ))}
    </>
  );
}

/**
 * Events hero — "A year with Scribes". The four signature gatherings play
 * as full-screen slides over generative backgrounds, with a Jan–Dec
 * timeline to jump between them and a "See upcoming dates" pill that
 * grows into a panel in place.
 */
export default function SignatureHero({ events, upcomingCount, totalCount, loading }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const wipeRef = useRef<HTMLDivElement>(null);
  const shownIndex = useRef<number | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const nextUp = useMemo(() => nextUpIndex(SIGNATURE_EVENTS, events), [events]);
  const [index, setIndex] = useState(() => nextUpIndex(SIGNATURE_EVENTS, []));
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [datesOpen, setDatesOpen] = useState(false);
  const [reduced] = useState(() => prefersReducedMotion());

  const active = SIGNATURE_EVENTS[index];
  const { backdrops } = usePageMedia(SIGNATURE_EVENTS.map((e) => PAGE_MEDIA_KEYS.eventHero(e.id)));
  const dates = useMemo(() => upcomingFor(active, events), [active, events]);
  const paused = !playing || hovered || datesOpen || reduced;

  const go = useCallback((next: number) => {
    setDatesOpen(false);
    setIndex((next + SIGNATURE_EVENTS.length) % SIGNATURE_EVENTS.length);
  }, []);
  const step = useCallback((dir: 1 | -1) => {
    setDatesOpen(false);
    setIndex((i) => (i + dir + SIGNATURE_EVENTS.length) % SIGNATURE_EVENTS.length);
  }, []);

  // Slide change: play the transition (the background cross-fades in CSS).
  useEffect(() => {
    const content = contentRef.current;
    if (!content || reduced) return undefined;

    const chars = content.querySelectorAll<HTMLElement>(".evs-char");
    const fades = content.querySelectorAll<HTMLElement>(".evs-in");
    const tl = gsap.timeline();

    // First paint (or a dev-mode re-run of it): play the intro, no wipe.
    const isChange = shownIndex.current !== null && shownIndex.current !== index;
    shownIndex.current = index;
    if (!isChange) {
      gsap.set(chars, { yPercent: 115, rotate: 6 });
      gsap.set(fades, { opacity: 0, y: 22 });
      const stop = onPageReady(() => {
        tl.to(chars, { yPercent: 0, rotate: 0, duration: 1.1, stagger: 0.035, ease: "sg.out" }, 0)
          .to(fades, { opacity: 1, y: 0, duration: 0.8, stagger: 0.07, ease: "sg.out" }, 0.25);
      });
      return () => {
        stop();
        tl.kill();
      };
    }

    // A coloured sheet turns across like a page, then the new title rises.
    const wipe = wipeRef.current;
    if (wipe) {
      tl.fromTo(
        wipe,
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 0.45, ease: "sg.inOut" },
        0,
      ).to(wipe, { clipPath: "inset(0 0 0 100%)", duration: 0.55, ease: "sg.inOut" }, 0.45);
    }
    tl.fromTo(chars, { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 0.95, stagger: 0.03, ease: "sg.out" }, 0.4)
      .fromTo(fades, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: "sg.out" }, 0.55);
    return () => {
      tl.kill();
    };
  }, [index, reduced]);

  // Arrow keys move between events while the hero has focus.
  function onKeyDown(e: React.KeyboardEvent) {
    if (datesOpen) return;
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  }

  // Swipe on touch screens.
  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType === "mouse") return;
    touchStart.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp(e: React.PointerEvent) {
    const s = touchStart.current;
    touchStart.current = null;
    if (!s || datesOpen) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) step(dx < 0 ? 1 : -1);
  }

  // Timeline markers: one per (event, month), centred on the month. Events
  // sharing a month (March: Exhale + T.R.U.T.H) sit side by side a fixed
  // distance apart so both stay tappable on narrow screens.
  const markers = SIGNATURE_EVENTS.flatMap((sig, i) => sig.months.map((m) => ({ i, m, sig })))
    .sort((a, b) => a.m - b.m || (a.sig.day ?? 15) - (b.sig.day ?? 15))
    .map((mk, _, all) => {
      const same = all.filter((o) => o.m === mk.m);
      const slot = same.indexOf(mk);
      return { ...mk, pos: (mk.m - 0.5) / 12, shift: slot - (same.length - 1) / 2 };
    });
  const now = new Date();
  const todayPos = (now.getMonth() + (now.getDate() - 1) / 31) / 12;

  return (
    <Section
      ref={sectionRef}
      theme="night"
      flush
      className={`evs evs--${active.accent}`}
      ariaLabelledby="evs-heading"
    >
      <div className="evs-bg" aria-hidden="true">
        {SIGNATURE_EVENTS.map((e, i) => {
          const media = backdrops[PAGE_MEDIA_KEYS.eventHero(e.id)];
          return media ? (
            <Backdrop key={e.id} media={media} active={i === index} />
          ) : (
            <div key={e.id} className={`evs-fallback evs-fallback--${e.accent}${i === index ? " is-active" : ""}`} />
          );
        })}
      </div>
      <div className="evs-veil" aria-hidden="true" />
      <div ref={wipeRef} className={`evs-wipe evs-wipe--${active.accent}`} aria-hidden="true" />

      <div className="evs-top wrap">
        <h1 id="evs-heading" className="evs-heading">
          <span className="evs-heading-dot" aria-hidden="true" />
          Events <span className="evs-heading-sep" aria-hidden="true">/</span> <span className="evs-heading-soft">{T.kicker}</span>
        </h1>
        <p className="evs-stats">
          <span><strong className="nums">{loading ? "··" : <CountUp value={upcomingCount} duration={1.2} />}</strong> {T.statUpcoming}</span>
          <span><strong className="nums">{loading ? "··" : <CountUp value={totalCount} duration={1.4} />}</strong> {T.statTotal}</span>
        </p>
      </div>

      <div
        className="evs-stage wrap"
        role="group"
        aria-roledescription="carousel"
        aria-label={T.kicker}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        <div
          ref={contentRef}
          key={active.id}
          className="evs-content"
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${SIGNATURE_EVENTS.length}: ${active.title}`}
        >
          <p className="evs-label evs-in">
            {index === nextUp ? <span className="evs-next">{T.nextUp}</span> : null}
            <span>{active.label}</span>
            <span aria-hidden="true">·</span>
            <span>{active.timing}</span>
          </p>
          <h2 className={`evs-title${active.title.length > 12 ? " evs-title--long" : ""}`} aria-label={active.title}>
            <span aria-hidden="true"><SplitTitle text={active.title} /></span>
          </h2>
          <p className="evs-desc evs-in">{active.description}</p>
          <ul className="evs-tags evs-in" aria-label="Tags">
            {active.tags.map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
          <div className="evs-in">
            <DatesMorph signature={active} dates={dates} open={datesOpen} onOpenChange={setDatesOpen} />
          </div>
        </div>
      </div>

      <div className="evs-bottom wrap">
        <div className="evs-controls">
          <button type="button" className="evs-ctl" onClick={() => step(-1)} aria-label={T.prev}>
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            className="evs-ctl evs-ctl--play"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? T.pause : T.play}
            aria-pressed={!playing}
            disabled={reduced}
          >
            <span aria-hidden="true">{playing && !reduced ? "❚❚" : "▶"}</span>
          </button>
          <button type="button" className="evs-ctl" onClick={() => step(1)} aria-label={T.next}>
            <span aria-hidden="true">→</span>
          </button>
          <span className="evs-count nums" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}<span>/{String(SIGNATURE_EVENTS.length).padStart(2, "0")}</span>
          </span>
        </div>

        <div className="evs-year">
          <ol className="evs-months" aria-hidden="true">
            {T.months.map((m, i) => (
              <li key={m} className={active.months.includes(i + 1) ? "is-on" : undefined}>{m}</li>
            ))}
          </ol>
          <div className="evs-track">
            <span className="evs-today" style={{ left: `${todayPos * 100}%` }} title="Today" />
            {markers.map(({ i, m, pos, shift, sig }) => (
              <button
                key={`${sig.id}-${m}`}
                type="button"
                className={`evs-marker evs-marker--${sig.accent}${i === index ? " is-active" : ""}${i === nextUp ? " is-next" : ""}`}
                style={{ left: `calc(${pos * 100}% + ${shift * 1.35}rem)` }}
                onClick={() => go(i)}
                aria-label={`${sig.title}, ${T.months[m - 1]}`}
                aria-current={i === index ? "true" : undefined}
              >
                <span className="evs-marker-name">{sig.title}</span>
              </button>
            ))}
          </div>
          <div className="evs-progress" aria-hidden="true">
            <span
              key={`${index}-${reduced}`}
              className="evs-progress-bar"
              style={{ animationDuration: `${SLIDE_SECONDS}s`, animationPlayState: paused ? "paused" : "running" }}
              onAnimationEnd={() => step(1)}
            />
          </div>
        </div>

        <a className="evs-explore" href="#ev-explorer">
          {T.explore} <span aria-hidden="true">↓</span>
        </a>
      </div>
    </Section>
  );
}
