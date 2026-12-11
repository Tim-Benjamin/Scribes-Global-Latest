/**
 * Browser copy of the submission rules in supabase/functions/_shared/media.ts.
 * The server re-checks everything; these give visitors instant feedback.
 * Keep the two in sync.
 */
export const SUBMISSION_TYPES = ["written", "image", "video", "audio"] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const MAX_WRITTEN_CHARS = 20000;

export const ALLOWED_MIME: Record<SubmissionType, string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/heic"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  audio: ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm"],
  written: ["application/pdf"],
};

/** For the file picker's accept="" attribute. */
export const ACCEPT: Record<SubmissionType, string> = {
  image: "image/jpeg,image/png,image/webp,image/avif,image/gif,image/heic",
  video: "video/mp4,video/webm,video/quicktime,.mov",
  audio: "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/ogg,audio/webm,.mp3,.m4a,.wav",
  written: "application/pdf",
};

/** Some browsers report .m4a/.mov/.heic oddly or not at all; fix up from the extension. */
export function fileMime(file: File): string {
  if (file.type) return file.type === "audio/x-m4a" || file.type === "audio/m4a" ? "audio/mp4" : file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  const byExt: Record<string, string> = {
    mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", aac: "audio/aac",
    mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic", avif: "image/avif",
    pdf: "application/pdf",
  };
  return (ext && byExt[ext]) || "application/octet-stream";
}

export function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/** Returns a message if the file can't be sent, otherwise null. */
export function checkFile(type: SubmissionType, file: File): string | null {
  if (!ALLOWED_MIME[type].includes(fileMime(file))) {
    return type === "written"
      ? "For written work you can attach a PDF, or paste your piece in the box."
      : `That file type isn't supported for ${type}. Try ${ALLOWED_MIME[type].map((m) => m.split("/")[1].replace("x-", "").replace("quicktime", "mov")).join(", ")}.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_UPLOAD_BYTES)} — try a shorter or compressed version.`;
  }
  return null;
}
