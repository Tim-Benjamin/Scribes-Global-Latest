import { useCallback, useState } from "react";
import { useMoments } from "../../hooks/useMoments";
import type { MomentGroup } from "../../lib/supabase/queries/moments";
import { MOMENTS } from "../../content/moments";
import MomentsViewer from "./MomentsViewer";
import { Section } from "../../fx";
import "./moments.css";

function Ring({ group, seen, onOpen, size = "md" }: { group: MomentGroup; seen: boolean; onOpen: () => void; size?: "md" | "lg" }) {
  return (
    <button
      type="button"
      className={`mr-ring mr-ring--${size}${seen ? " is-seen" : ""}`}
      onClick={onOpen}
      aria-label={`${group.title}${seen ? "" : ` — ${MOMENTS.newLabel}`}`}
    >
      <span className="mr-ring-outer">
        <span className={`mr-ring-inner mv-bg--${group.coverBackground}`}>
          {group.cover ? <img src={group.cover} alt="" loading="lazy" /> : <span className="mr-ring-letter">{group.title.slice(0, 1)}</span>}
        </span>
      </span>
      <span className="mr-ring-title">{group.title}</span>
    </button>
  );
}

/** Shared open/close + "start at the first unseen item" logic. */
function useViewer() {
  const m = useMoments();
  // The order is frozen while the viewer is open: groups re-sort (unseen
  // first) as they're watched, which must not move the one being watched.
  const [session, setSession] = useState<{ groups: MomentGroup[]; start: number } | null>(null);
  const setOpen = useCallback((n: number | null) => setSession(n === null ? null : { groups: m.groups, start: n }), [m.groups]);
  const firstUnseen = useCallback(
    (g: MomentGroup) => {
      const n = g.items.findIndex((it) => !m.seen.has(it.id));
      return n === -1 ? 0 : n;
    },
    [m.seen],
  );
  const close = useCallback(() => setSession(null), []);
  const viewer =
    session && session.groups[session.start] ? (
      <MomentsViewer groups={session.groups} startIndex={session.start} onClose={close} onSeen={m.markSeen} firstUnseen={firstUnseen} />
    ) : null;
  return { ...m, setOpen, viewer };
}

/**
 * The row of status circles on the Media page. Hidden when nothing is live.
 */
export function MomentsRow() {
  const { groups, isGroupSeen, setOpen, viewer } = useViewer();
  if (groups.length === 0) return null;
  return (
    <Section theme="paper" flush className="mr" ariaLabelledby="mr-title">
      <div className="wrap mr-inner">
        <h2 id="mr-title" className="mr-title">{MOMENTS.title}</h2>
        <ul className="mr-list">
          {groups.map((group, n) => (
            <li key={group.id}>
              <Ring group={group} seen={isGroupSeen(group)} onOpen={() => setOpen(n)} />
            </li>
          ))}
        </ul>
      </div>
      {viewer}
    </Section>
  );
}

const RECENT_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Home page entry point: one glowing circle, shown only when something was
 * posted in the last three days. Opens the same viewer.
 */
export function MomentsBubble() {
  const { groups, isGroupSeen, setOpen, viewer } = useViewer();
  const [now] = useState(() => Date.now());
  const recent = groups.filter((g) => now - new Date(g.createdAt).getTime() < RECENT_MS);
  if (recent.length === 0) return null;
  const first = groups.indexOf(recent[0]);
  const unseen = recent.some((g) => !isGroupSeen(g));
  return (
    <>
      <button type="button" className={`mr-bubble${unseen ? "" : " is-seen"}`} onClick={() => setOpen(first)}>
        <span className="mr-ring-outer">
          <span className={`mr-ring-inner mv-bg--${recent[0].coverBackground}`}>
            {recent[0].cover ? <img src={recent[0].cover} alt="" /> : <span className="mr-ring-letter">{recent[0].title.slice(0, 1)}</span>}
          </span>
        </span>
        <span className="mr-bubble-text">
          <strong>{MOMENTS.title}</strong>
          <span>{unseen ? MOMENTS.bubbleNew : MOMENTS.bubbleSeen}</span>
        </span>
      </button>
      {viewer}
    </>
  );
}
