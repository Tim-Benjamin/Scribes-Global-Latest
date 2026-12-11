import { useCallback, useEffect, useRef, useState } from "react";
import { getLiveMoments, recordMomentView, type MomentGroup } from "../lib/supabase/queries/moments";

const SEEN_KEY = "sg-moments-seen";

function readSeen(): Set<number> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as number[]);
  } catch {
    return new Set();
  }
}

function writeSeen(seen: Set<number>) {
  try {
    // Keep the list small: only the most recent 500 item ids.
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-500)));
  } catch {
    /* private mode / storage full: seen state just won't persist */
  }
}

/**
 * Live Scribes Moments plus which items this device has already seen
 * (like WhatsApp, kept on the device). Seeing an item for the first time
 * also records one anonymous view.
 */
export function useMoments() {
  const [groups, setGroups] = useState<MomentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [seen, setSeen] = useState<Set<number>>(() => readSeen());
  const seenRef = useRef(seen);

  useEffect(() => {
    let cancelled = false;
    getLiveMoments().then(({ groups: g }) => {
      if (cancelled) return;
      setGroups(g);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const markSeen = useCallback((itemId: number) => {
    if (seenRef.current.has(itemId)) return;
    const next = new Set(seenRef.current);
    next.add(itemId);
    seenRef.current = next;
    writeSeen(next);
    void recordMomentView(itemId);
    setSeen(next);
  }, []);

  const isGroupSeen = useCallback((g: MomentGroup) => g.items.every((i) => seen.has(i.id)), [seen]);

  // Unseen groups first (like Instagram), keeping the original order inside each half.
  const ordered = [...groups].sort((a, b) => Number(isGroupSeen(a)) - Number(isGroupSeen(b)));

  return { groups: ordered, loading, seen, markSeen, isGroupSeen };
}
