import { useNow } from "./useNow";
import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/800.css";
import "./countdown.css";

type Size = "sm" | "md" | "lg";

type CountdownProps = {
  start: string;
  end?: string | null;
  size?: Size;
  /** Words shown before the clock, e.g. "Starts in". */
  label?: string;
  className?: string;
};

type Parts = { d: number; h: number; m: number; s: number };

function parts(ms: number): Parts {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/**
 * One split-flap card. The countdown only ever moves down by a second, so the
 * number it showed a second ago is known without storing anything: when it
 * differs, the top flap folds down from the old number to the new one.
 */
function FlipCard({ value, prev }: { value: string; prev: string }) {
  const changed = value !== prev;
  return (
    <span className="cd-card" data-w={value} aria-hidden="true">
      <span className="cd-half cd-top"><span>{value}</span></span>
      <span className="cd-half cd-bot"><span>{changed ? prev : value}</span></span>
      {changed ? (
        <>
          <span key={`t${value}`} className="cd-half cd-top cd-flap-top"><span>{prev}</span></span>
          <span key={`b${value}`} className="cd-half cd-bot cd-flap-bot"><span>{value}</span></span>
        </>
      ) : null}
      <span className="cd-hinge" />
    </span>
  );
}

function Unit({ value, prev, width, word }: { value: number; prev: number; width: number; word: string }) {
  return (
    <span className="cd-unit">
      <FlipCard value={pad(value, width)} prev={pad(prev, width)} />
      <span className="cd-word">{word}</span>
    </span>
  );
}

/**
 * Live countdown to an event. Shows "Happening now" while it runs and
 * nothing at all once it's over.
 */
export default function Countdown({ start, end, size = "md", label = "Starts in", className }: CountdownProps) {
  const now = useNow();
  const startMs = new Date(start).getTime();
  const endMs = end ? new Date(end).getTime() : startMs + 3 * 3600 * 1000;
  if (Number.isNaN(startMs)) return null;

  if (now >= startMs) {
    if (now > endMs) return null;
    return (
      <p className={`cd cd--${size} cd--live ${className ?? ""}`}>
        <span className="cd-pulse" aria-hidden="true" />
        Happening now
      </p>
    );
  }

  const ms = startMs - now;
  const cur = parts(ms);
  const prev = parts(ms + 1000);
  const dWidth = Math.max(2, String(cur.d).length);
  const spoken = `${label} ${cur.d} days, ${cur.h} hours and ${cur.m} minutes`;
  const dayWord = cur.d === 1 ? "Day" : "Days";

  return (
    <div className={`cd cd--${size} ${className ?? ""}`} role="timer" aria-label={spoken}>
      {label ? <span className="cd-label">{label}</span> : null}
      <span className="cd-units">
        <Unit value={cur.d} prev={prev.d} width={dWidth} word={dayWord} />
        <Unit value={cur.h} prev={prev.h} width={2} word="Hours" />
        <Unit value={cur.m} prev={prev.m} width={2} word="Mins" />
        <Unit value={cur.s} prev={prev.s} width={2} word="Secs" />
      </span>
    </div>
  );
}
