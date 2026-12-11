// Shared rules for public creative-work submissions ("Share your creative
// work" on the Media page). Used by media-upload-url and media-submit so the
// two can never disagree about what's allowed.

export const MEDIA_TYPES = ["image", "video", "audio", "written"] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

/**
 * Largest file a visitor can send. 50 MB is Supabase's default per-file
 * upload limit on the Free plan; on Pro you can raise the project's limit
 * (Storage → Settings) and this number, and the bucket's file_size_limit
 * in the migration, together.
 */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export const ALLOWED_MIME: Record<MediaType, string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/heic"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  audio: ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm"],
  written: ["application/pdf"],
};

/** Private bucket that holds submissions until an admin approves them. */
export const SUBMISSIONS_BUCKET = "media-submissions";

/** Every direct upload lands under uploads/<uuid>/<safe-name>. */
export const UPLOAD_PATH_RE = /^uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9._-]{1,120}$/;

export function safeFileName(name: unknown): string {
  const raw = typeof name === "string" && name.trim() ? name.trim() : "upload";
  const cleaned = raw.replace(/[^A-Za-z0-9._-]/g, "_").replace(/_+/g, "_");
  return cleaned.slice(-120) || "upload";
}
