import { supabase } from "../client";
import type { Database } from "../database.types";
import { storageUrl } from "../storage";
import { getYouTubeId } from "../youtube";

export type PageMediaRow = Database["public"]["Tables"]["page_media"]["Row"];
export type PageMediaKind = "image" | "video" | "youtube";

/** Where admin-chosen backgrounds live. */
export const PAGE_MEDIA_KEYS = {
  mediaHero: "media-hero",
  eventHero: (eventId: string) => `event-hero:${eventId}`,
} as const;

export async function getPageMedia(keys: string[]) {
  return supabase.from("page_media").select("*").in("key", keys);
}

/** Resolved, ready-to-render background. */
export type Backdrop = {
  kind: PageMediaKind;
  src: string;        // image/video URL, or YouTube video id
  poster: string | null;
  overlay: number;    // 0–90 (% darkness over the media)
};

export function toBackdrop(row: PageMediaRow | null | undefined): Backdrop | null {
  if (!row) return null;
  const overlay = Math.min(90, Math.max(0, row.overlay ?? 55));
  const poster = storageUrl("general-media", row.poster);
  if (row.kind === "youtube") {
    const id = getYouTubeId(row.url);
    return id ? { kind: "youtube", src: id, poster, overlay } : null;
  }
  const src = storageUrl("general-media", row.url);
  if (!src) return null;
  return { kind: row.kind === "video" ? "video" : "image", src, poster, overlay };
}
