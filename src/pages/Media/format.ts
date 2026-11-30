import { storageUrl } from "../../lib/supabase/storage";
import type { MediaContent } from "../../lib/supabase/queries/media";

/* Helpers carried over unchanged from the previous Media page. */

export function getMediaFile(item: MediaContent) {
  return storageUrl("general-media", item.file_path);
}

export function getMediaThumbnail(item: MediaContent) {
  return storageUrl("general-media", item.thumbnail_path);
}

export function formatNumber(value: number | null) {
  const number = value ?? 0;
  if (number >= 1_000_000) return `${(number / 1_000_000).toFixed(1)}M`;
  if (number >= 1_000) return `${(number / 1_000).toFixed(1)}K`;
  return String(number);
}
