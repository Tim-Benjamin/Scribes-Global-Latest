import { supabase } from "../client";
import type { Database } from "../database.types";
import { storageUrl } from "../storage";

export type AnnouncementRow = Database["public"]["Tables"]["announcements"]["Row"];
export type AnnouncementInsert = Database["public"]["Tables"]["announcements"]["Insert"];

export type AnnouncementKind = "image_text" | "text" | "image";
export type AnnouncementLabel = "event" | "chapters" | "heads_up";
export type AnnouncementBackground = "purple" | "magenta" | "cyan" | "ink";
export type AnnouncementStatus = "live" | "scheduled" | "ended" | "draft";

export const ANNOUNCEMENT_BACKGROUNDS: AnnouncementBackground[] = ["purple", "magenta", "cyan", "ink"];
export const ANNOUNCEMENT_LABELS: Record<AnnouncementLabel, string> = {
  event: "Event",
  chapters: "Chapters",
  heads_up: "Heads up",
};
/** The most notices the deck shows at once. */
export const MAX_LIVE_NOTICES = 5;

export type NoticeLink = { label: string; href: string };
export type NoticeChip = { label: string; href: string };

/** A notice ready to draw: links resolved, image turned into a URL. */
export type Notice = {
  id: number;
  kind: AnnouncementKind;
  label: AnnouncementLabel;
  title: string | null;
  body: string | null;
  meta: string | null;
  image: string | null;
  imageAlt: string;
  background: AnnouncementBackground;
  chips: NoticeChip[];
  links: NoticeLink[];
  /** Set when the notice is tied to an upcoming event: drives the countdown. */
  countdown: { start: string; end: string | null } | null;
};

type EventLite = { id: number; slug: string; title: string; start_date: string; end_date: string | null; location: string | null };
type ChapterLite = { id: number; name: string; slug: string };

export function announcementStatus(a: Pick<AnnouncementRow, "published" | "starts_at" | "ends_at">, now = Date.now()): AnnouncementStatus {
  if (!a.published) return "draft";
  if (new Date(a.starts_at).getTime() > now) return "scheduled";
  if (a.ends_at && new Date(a.ends_at).getTime() <= now) return "ended";
  return "live";
}

const asKind = (v: string): AnnouncementKind => (v === "text" || v === "image" ? v : "image_text");
const asLabel = (v: string): AnnouncementLabel => (v === "event" || v === "chapters" ? v : "heads_up");
const asBackground = (v: string): AnnouncementBackground =>
  ANNOUNCEMENT_BACKGROUNDS.includes(v as AnnouncementBackground) ? (v as AnnouncementBackground) : "purple";

/** Internal links stay in the app; everything else is passed through. */
export function normaliseHref(url: string) {
  const u = url.trim();
  if (!u) return u;
  if (/^(https?:|mailto:|tel:)/i.test(u) || u.startsWith("/")) return u;
  if (/^[\w-]+(\.[\w-]+)+/.test(u)) return `https://${u}`;
  return `/${u}`;
}

export function toNotice(row: AnnouncementRow, events: Map<number, EventLite>, chapters: ChapterLite[]): Notice | null {
  const kind = asKind(row.kind);
  const event = row.event_id ? events.get(row.event_id) ?? null : null;
  const image = storageUrl("general-media", row.image_path);
  if (kind !== "text" && !image) return null;
  if (kind !== "image" && !row.title?.trim()) return null;

  const links: NoticeLink[] = [];
  if (row.primary_label?.trim() && row.primary_url?.trim()) {
    links.push({ label: row.primary_label.trim(), href: normaliseHref(row.primary_url) });
  } else if (event) {
    links.push({ label: "See event", href: `/events/${event.slug}` });
  } else if (row.chapter_scope) {
    links.push({ label: "Find your chapter", href: "/chapters" });
  }
  if (row.secondary_label?.trim() && row.secondary_url?.trim()) {
    links.push({ label: row.secondary_label.trim(), href: normaliseHref(row.secondary_url) });
  }

  let chips: NoticeChip[] = [];
  if (row.chapter_scope === "all") {
    chips = [{ label: "All chapters", href: "/chapters" }];
  } else if (row.chapter_scope === "selected") {
    const wanted = new Set(row.chapter_ids ?? []);
    chips = chapters.filter((c) => wanted.has(c.id)).map((c) => ({ label: c.name, href: `/chapters/${c.slug}` }));
  }

  const upcoming = event && new Date(event.end_date ?? event.start_date).getTime() > Date.now();

  return {
    id: row.id,
    kind,
    label: asLabel(row.label),
    title: row.title?.trim() || null,
    body: row.body?.trim() || null,
    meta: row.meta?.trim() || null,
    image,
    imageAlt: row.image_alt?.trim() || row.title?.trim() || "Announcement",
    background: asBackground(row.background),
    chips,
    links: links.slice(0, 2),
    countdown: upcoming && event ? { start: event.start_date, end: event.end_date } : null,
  };
}

async function lookups(rows: AnnouncementRow[]) {
  const eventIds = [...new Set(rows.map((r) => r.event_id).filter((v): v is number => v != null))];
  const needChapters = rows.some((r) => r.chapter_scope === "selected" && (r.chapter_ids?.length ?? 0) > 0);
  const [ev, ch] = await Promise.all([
    eventIds.length
      ? supabase.from("events").select("id, slug, title, start_date, end_date, location").in("id", eventIds)
      : Promise.resolve({ data: [] as EventLite[] }),
    needChapters
      ? supabase.from("chapters").select("id, name, slug").eq("status", "active").order("name")
      : Promise.resolve({ data: [] as ChapterLite[] }),
  ]);
  const events = new Map<number, EventLite>(((ev.data ?? []) as EventLite[]).map((e) => [e.id, e]));
  return { events, chapters: (ch.data ?? []) as ChapterLite[] };
}

/** What visitors see: RLS already returns only live notices. */
export async function getLiveNotices() {
  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(MAX_LIVE_NOTICES * 2);
  const rows = ((data ?? []) as AnnouncementRow[]).filter((r) => announcementStatus(r) === "live");
  if (rows.length === 0) return { notices: [] as Notice[], error };
  const { events, chapters } = await lookups(rows);
  const notices = rows
    .map((r) => toNotice(r, events, chapters))
    .filter((n): n is Notice => n !== null)
    .slice(0, MAX_LIVE_NOTICES);
  return { notices, error };
}

/* ------------------------------------------------------------------ admin */

export async function listAnnouncements() {
  return supabase
    .from("announcements")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
}

export async function saveAnnouncement(id: number | null, values: AnnouncementInsert) {
  const payload = { ...values, updated_at: new Date().toISOString() };
  return id
    ? supabase.from("announcements").update(payload).eq("id", id).select("*").single()
    : supabase.from("announcements").insert(payload).select("*").single();
}

export async function deleteAnnouncement(id: number) {
  return supabase.from("announcements").delete().eq("id", id);
}

export async function reorderAnnouncements(ids: number[]) {
  const results = await Promise.all(
    ids.map((id, i) => supabase.from("announcements").update({ sort_order: i }).eq("id", id)),
  );
  return { error: results.find((r) => r.error)?.error ?? null };
}

/** Events and chapters for the admin pickers. */
export async function getAnnouncementPickers() {
  const [ev, ch] = await Promise.all([
    supabase
      .from("events")
      .select("id, slug, title, start_date, end_date, location")
      .is("archived_at", null)
      .order("start_date", { ascending: false })
      .limit(100),
    supabase.from("chapters").select("id, name, slug").eq("status", "active").order("name"),
  ]);
  return {
    events: (ev.data ?? []) as EventLite[],
    chapters: (ch.data ?? []) as ChapterLite[],
    error: ev.error ?? ch.error ?? null,
  };
}

export type { EventLite, ChapterLite };
