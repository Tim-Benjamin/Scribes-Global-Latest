import type { SignatureEvent } from "../../content/events";
import { getEventDisplayStatus, type EventItem } from "../supabase/queries/events";

/** Lower-case letters and digits only, so "T.R.U.T.H 2027" → "truth2027". */
function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Does this listed event belong to the signature event? (title match) */
export function matchesSignature(event: Pick<EventItem, "title">, signature: SignatureEvent) {
  const title = normalize(event.title ?? "");
  return signature.match.some((word) => {
    const w = normalize(word);
    return w.length > 0 && title.includes(w);
  });
}

/** Upcoming/ongoing dates for a signature event, soonest first. */
export function upcomingFor(signature: SignatureEvent, events: EventItem[], now = new Date()) {
  return events
    .filter((e) => matchesSignature(e, signature))
    .filter((e) => {
      const status = getEventDisplayStatus(e, now);
      return status === "upcoming" || status === "ongoing";
    })
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
}

/**
 * Days until this signature event next happens, from its usual months
 * (and a real listed date when there is one). Used to pick "Next up".
 */
export function daysUntil(signature: SignatureEvent, events: EventItem[], now = new Date()) {
  const listed = upcomingFor(signature, events, now)[0];
  if (listed) return Math.max(0, (new Date(listed.start_date).getTime() - now.getTime()) / 86_400_000);

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let best = Number.POSITIVE_INFINITY;
  for (const month of signature.months) {
    for (const year of [now.getFullYear(), now.getFullYear() + 1]) {
      // Without a fixed day, count the whole month as "this month".
      const start = new Date(year, month - 1, signature.day ?? 1);
      const end = signature.day ? start : new Date(year, month, 0);
      if (end >= today) {
        best = Math.min(best, Math.max(0, (start.getTime() - today.getTime()) / 86_400_000));
        break;
      }
    }
  }
  return best;
}

/** Index of the signature event that comes next. */
export function nextUpIndex(signatures: SignatureEvent[], events: EventItem[], now = new Date()) {
  let bestIndex = 0;
  let best = Number.POSITIVE_INFINITY;
  signatures.forEach((s, i) => {
    const d = daysUntil(s, events, now);
    if (d < best) {
      best = d;
      bestIndex = i;
    }
  });
  return bestIndex;
}
