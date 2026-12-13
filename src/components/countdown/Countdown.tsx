import { useNow } from "./useNow";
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
 * One digit slot. The countdown only ever moves down by a second, so the
 * digit it showed a second ago is known without storing anything: when it
 * differs, the old digit rolls up and out while the new one rolls in.
 */
function Digit({ value, prev }: { value: string; prev: string }) {
  const changed = value !== prev;
  return (
    <span className="cd-digit" aria-hidden="true">
      {changed ? <span key={`o${value}`} className="cd-d cd-d--out">{prev}</span> : null}
      <span key={value} className={`cd-d${changed ? " cd-d--in" : ""}`}>{value}</span>
    </span>
  );
}

function Unit({ value, prev, width, word }: { value: number; prev: number; width: number; word: string }) {
  const v = pad(value, width);
  const p = pad(prev, width);
  return (
    <span className="cd-unit">
      <span className="cd-num nums">
        {v.split("").map((ch, i) => (
          <Digit key={i} value={ch} prev={p[i] ?? ch} />
        ))}
      </span>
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
        <span className="cd-colon" aria-hidden="true">:</span>
        <Unit value={cur.h} prev={prev.h} width={2} word="Hrs" />
        <span className="cd-colon" aria-hidden="true">:</span>
        <Unit value={cur.m} prev={prev.m} width={2} word="Min" />
        <span className="cd-colon" aria-hidden="true">:</span>
        <Unit value={cur.s} prev={prev.s} width={2} word="Sec" />
      </span>
    </div>
  );
}
