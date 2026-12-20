import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useLocation } from "react-router-dom";
import { onPageReady } from "../../fx/ready";
import { getLiveNotices, type Notice } from "../../lib/supabase/queries/announcements";
import NoticeCard from "./NoticeCard";
import "./notices.css";

/** "closed" for the rest of this visit once the visitor closes the deck. */
const VISIT_KEY = "sg-notices";
/** Set once the visitor has paged through the deck: the swipe hint stops. */
const SWIPED_KEY = "sg-notices-swiped";

type Mode = "waiting" | "open" | "closing" | "closed";
type Leaving = { notice: Notice; dir: 1 | -1; key: number };

function swipedBefore() {
  try {
    return sessionStorage.getItem(SWIPED_KEY) === "1";
  } catch {
    return false;
  }
}

function closedThisVisit() {
  try {
    return sessionStorage.getItem(VISIT_KEY) === "closed";
  } catch {
    return false;
  }
}

const SHEET_COLOURS: Record<string, string> = {
  purple: "#4e0d85",
  magenta: "#c538bf",
  cyan: "#1ebcf9",
  ink: "#160c22",
};

/**
 * The notice deck: on a fresh visit it rises into the bottom-right corner
 * (a bottom sheet on phones) a moment after the page appears. Closing it
 * folds it into a small "Notices" pill that stays on every page.
 */
export default function NoticeDeck() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [mode, setMode] = useState<Mode>("waiting");
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const [entered, setEntered] = useState(false);
  const [swiped, setSwiped] = useState(swipedBefore);
  const cardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number; dx: number; dy: number } | null>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const hidden = location.pathname.startsWith("/admin");

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopReady: (() => void) | undefined;
    getLiveNotices().then(({ notices: list }) => {
      if (cancelled || list.length === 0) return;
      setNotices(list);
      if (closedThisVisit()) {
        setMode("closed");
        return;
      }
      stopReady = onPageReady(() => {
        timer = setTimeout(() => {
          if (!cancelled) setMode("open");
        }, 1100);
      });
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopReady?.();
    };
  }, []);

  const count = notices.length;
  const current = notices[index % Math.max(count, 1)];

  const markSwiped = useCallback(() => {
    setSwiped(true);
    try {
      sessionStorage.setItem(SWIPED_KEY, "1");
    } catch {
      /* private mode */
    }
  }, []);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (count < 2) return;
      markSwiped();
      setLeaving({ notice: notices[index], dir, key: Date.now() });
      setIndex((i) => (i + dir + count) % count);
    },
    [count, index, notices, markSwiped],
  );

  const close = useCallback(() => {
    try {
      sessionStorage.setItem(VISIT_KEY, "closed");
    } catch {
      /* private mode: the deck simply reopens next page load */
    }
    setMode((m) => (m === "open" ? "closing" : m));
  }, []);

  const reopen = () => {
    setEntered(true);
    setMode("open");
  };

  // Esc closes; arrow keys page through while focus is inside the deck.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  /* -------- swipe: sideways to change, down to close (phones) -------- */
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a,button")) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, dy: 0 };
    if (count > 1) markSwiped();
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = cardRef.current;
    if (!d || d.id !== e.pointerId || !el) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    if (Math.abs(d.dx) < 6 && Math.abs(d.dy) < 6) return;
    if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
    const down = Math.max(0, d.dy);
    const sideways = Math.abs(d.dx) > Math.abs(d.dy);
    el.style.transition = "none";
    el.style.transform = sideways
      ? `translateX(${d.dx}px) rotate(${d.dx / 24}deg)`
      : `translateY(${down}px)`;
  };
  const onPointerUp = () => {
    const d = drag.current;
    const el = cardRef.current;
    drag.current = null;
    if (!d || !el) return;
    el.style.transition = "";
    el.style.transform = "";
    if (Math.abs(d.dx) > Math.abs(d.dy)) {
      if (d.dx < -60) go(1);
      else if (d.dx > 60) go(-1);
    } else if (d.dy > 90) {
      close();
    }
  };

  if (hidden || count === 0 || mode === "waiting" || !current) return null;

  if (mode === "closed") {
    return (
      <button
        ref={pillRef}
        type="button"
        className="nd-pill"
        onClick={reopen}
        aria-label={`Open notices (${count})`}
      >
        <span className="nd-pill-dots" aria-hidden="true">
          {notices.slice(0, 3).map((n) => (
            <span key={n.id} style={{ background: n.kind === "text" ? SHEET_COLOURS[n.background] : undefined }}>
              {n.kind !== "text" && n.image ? <img src={n.image} alt="" /> : null}
            </span>
          ))}
        </span>
        <span>Notices</span>
        <span className="nd-pill-count nums">{count}</span>
      </button>
    );
  }

  const hinting = count > 1 && !swiped;
  const behind = [1, 2].filter((k) => k < count).map((k) => notices[(index + k) % count]);

  return (
    <>
      <div className={`nd-scrim${mode === "closing" ? " is-out" : ""}`} onClick={close} aria-hidden="true" />
      <section
        className={`nd${mode === "closing" ? " is-closing" : ""}${entered ? " is-reopened" : ""}${hinting ? " is-hinting" : ""}`}
        aria-label="Notices"
        aria-roledescription="carousel"
        onKeyDown={onKeyDown}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && mode === "closing") {
            setMode("closed");
            setEntered(false);
            requestAnimationFrame(() => pillRef.current?.focus({ preventScroll: true }));
          }
        }}
      >
        <span className="nd-handle" aria-hidden="true" />
        <div className="nd-stack">
          {behind.map((n, k) => (
            <span
              key={`${n.id}-${k}`}
              className={`nd-sheet nd-sheet--${k + 1}`}
              style={{ background: n.kind === "text" ? SHEET_COLOURS[n.background] : "#2c0650" }}
              aria-hidden="true"
            />
          ))}

          <div
            ref={cardRef}
            className="nd-front"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div key={current.id} className={`nd-slot${leaving ? (leaving.dir === 1 ? " is-in-next" : " is-in-prev") : ""}`}
              role="group"
              aria-roledescription="notice"
              aria-label={`${index + 1} of ${count}`}
            >
              <NoticeCard notice={current} onNavigate={close} />
            </div>
          </div>

          {leaving ? (
            <div
              key={leaving.key}
              className={`nd-leaving ${leaving.dir === 1 ? "is-out-next" : "is-out-prev"}`}
              aria-hidden="true"
              onAnimationEnd={() => setLeaving(null)}
            >
              <NoticeCard notice={leaving.notice} />
            </div>
          ) : null}

          {hinting ? (
            <span className="nd-hint" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16">
                <path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Swipe · {count} notices
            </span>
          ) : null}

          <button type="button" className="nd-close" onClick={close} aria-label="Close notices">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {count > 1 ? (
          <div className="nd-nav">
            <button type="button" className="nd-arrow" onClick={() => go(-1)} aria-label="Previous notice">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <div className="nd-dots">
              {notices.map((n, i) => (
                <button
                  key={n.id}
                  type="button"
                  className={`nd-dot${i === index ? " is-on" : ""}`}
                  aria-label={`Notice ${i + 1}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => {
                    if (i === index) return;
                    setLeaving({ notice: notices[index], dir: i > index ? 1 : -1, key: Date.now() });
                    setIndex(i);
                    markSwiped();
                  }}
                />
              ))}
              <span className="nd-count nums">{index + 1} of {count}</span>
            </div>
            <button type="button" className="nd-arrow" onClick={() => go(1)} aria-label="Next notice">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}
