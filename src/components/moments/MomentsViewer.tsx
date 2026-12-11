import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { MomentGroup } from "../../lib/supabase/queries/moments";
import { MOMENTS } from "../../content/moments";

const IMAGE_MS = 5000;
const textMs = (body: string) => Math.min(12000, Math.max(5000, body.length * 60));

function timeAgo(iso: string, now = Date.now()) {
  const mins = Math.max(1, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

type Props = {
  groups: MomentGroup[];
  startIndex: number;
  onClose: () => void;
  onSeen: (itemId: number) => void;
  /** Where to start inside a group: the first item not seen yet. */
  firstUnseen: (g: MomentGroup) => number;
};

/**
 * Full-screen status viewer, modelled on WhatsApp / Instagram stories:
 * progress bars, tap right/left for next/previous, press and hold to pause,
 * swipe sideways between groups, swipe down (or Esc) to close.
 */
export default function MomentsViewer({ groups, startIndex, onClose, onSeen, firstUnseen }: Props) {
  const [g, setG] = useState(startIndex);
  const [i, setI] = useState(() => firstUnseen(groups[startIndex]));
  const [progress, setProgress] = useState(0);
  const [held, setHeld] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoMs, setVideoMs] = useState<number | null>(null);

  const group = groups[g];
  const item = group?.items[i];
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const press = useRef<{ x: number; y: number; t: number } | null>(null);
  const holdTimer = useRef<number | null>(null);
  const elapsed = useRef(0);

  const paused = held;
  const duration = item?.kind === "video" ? videoMs : item?.kind === "text" ? textMs(item.body ?? "") : IMAGE_MS;

  const next = useCallback(() => {
    if (!group) return;
    if (i < group.items.length - 1) setI(i + 1);
    else if (g < groups.length - 1) {
      setG(g + 1);
      setI(firstUnseen(groups[g + 1]));
    } else onClose();
  }, [g, i, group, groups, onClose, firstUnseen]);

  const prev = useCallback(() => {
    if (i > 0) setI(i - 1);
    else if (g > 0) {
      setG(g - 1);
      setI(groups[g - 1].items.length - 1);
    } else setI(0);
  }, [g, i, groups]);

  const jumpGroup = useCallback((dir: 1 | -1) => {
    const n = g + dir;
    if (n < 0) return;
    if (n >= groups.length) return onClose();
    setG(n);
    setI(firstUnseen(groups[n]));
  }, [g, groups, onClose, firstUnseen]);

  // New item: reset the clock and mark it seen.
  useEffect(() => {
    elapsed.current = 0;
    queueMicrotask(() => {
      setProgress(0);
      setVideoMs(null);
    });
    if (item) onSeen(item.id);
  }, [item, onSeen]);

  // Images and text run on a timer; videos follow their own playback.
  useEffect(() => {
    if (!item || item.kind === "video" || !duration || paused) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - last;
      last = now;
      const p = Math.min(1, elapsed.current / duration);
      setProgress(p);
      if (p >= 1) next();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [item, duration, paused, next]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (paused) v.pause();
    else void v.play().catch(() => undefined);
  }, [paused, item]);

  // Keyboard, scroll lock, focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") {
        e.preventDefault();
        setHeld((h) => !h);
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, [next, prev, onClose]);

  if (!group || !item) return null;

  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("button, a")) return;
    press.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    holdTimer.current = window.setTimeout(() => setHeld(true), 180);
  }

  function onPointerUp(e: React.PointerEvent) {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    const p = press.current;
    press.current = null;
    const wasHeld = held;
    setHeld(false);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)) return onClose();
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return jumpGroup(dx < 0 ? 1 : -1);
    if (wasHeld || performance.now() - p.t > 250) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev();
    else next();
  }

  return createPortal(
    <div className="mv" role="dialog" aria-modal="true" aria-label={`${MOMENTS.title}: ${group.title}`}>
      <div className="mv-backdrop" onClick={onClose} />
      {g > 0 ? (
        <button type="button" className="mv-side mv-side--prev" onClick={() => jumpGroup(-1)} aria-label={MOMENTS.prevGroup}>‹</button>
      ) : null}

      <div
        className={`mv-card${held ? " is-held" : ""}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setHeld(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="mv-bars" aria-hidden="true">
          {group.items.map((it, n) => (
            <span key={it.id} className="mv-bar">
              <span style={{ transform: `scaleX(${n < i ? 1 : n > i ? 0 : progress})` }} />
            </span>
          ))}
        </div>

        <header className="mv-head">
          <span className={`mv-avatar mv-bg--${group.coverBackground}`}>
            {group.cover ? <img src={group.cover} alt="" /> : <span>{group.title.slice(0, 1)}</span>}
          </span>
          <span className="mv-who">
            <strong>{group.title}</strong>
            <span>{timeAgo(item.createdAt)}</span>
          </span>
          {item.kind === "video" ? (
            <button type="button" className="mv-icon" onClick={() => setMuted((m) => !m)} aria-label={muted ? MOMENTS.unmute : MOMENTS.mute}>
              {muted ? "🔇" : "🔊"}
            </button>
          ) : null}
          <button type="button" className="mv-icon" onClick={() => setHeld((h) => !h)} aria-label={held ? MOMENTS.play : MOMENTS.pause}>
            {held ? "▶" : "❚❚"}
          </button>
          <button ref={closeRef} type="button" className="mv-icon" onClick={onClose} aria-label={MOMENTS.close}>✕</button>
        </header>

        <div className="mv-stage" key={item.id}>
          {item.kind === "image" ? <img className="mv-media" src={item.src ?? ""} alt={item.caption ?? group.title} draggable={false} /> : null}
          {item.kind === "video" ? (
            <video
              ref={videoRef}
              className="mv-media"
              src={item.src ?? ""}
              autoPlay
              playsInline
              muted={muted}
              onLoadedMetadata={(e) => setVideoMs(e.currentTarget.duration * 1000)}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration) setProgress(v.currentTime / v.duration);
              }}
              onEnded={next}
            />
          ) : null}
          {item.kind === "text" ? (
            <div className={`mv-text mv-bg--${item.background}`}>
              <p>{item.body}</p>
            </div>
          ) : null}
        </div>

        {item.caption && item.kind !== "text" ? <p className="mv-caption">{item.caption}</p> : null}
        <p className="sr-only" aria-live="polite">
          {`${group.title}, ${i + 1} of ${group.items.length}${item.kind === "text" ? `: ${item.body}` : item.caption ? `: ${item.caption}` : ""}`}
        </p>
      </div>

      {g < groups.length - 1 ? (
        <button type="button" className="mv-side mv-side--next" onClick={() => jumpGroup(1)} aria-label={MOMENTS.nextGroup}>›</button>
      ) : null}
    </div>,
    document.body,
  );
}
