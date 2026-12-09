import { supabase } from "../../../lib/supabase/client";

export type PublicBucket = "blog-media" | "event-media" | "chapter-media" | "general-media" | "ministry-media";

/** Uploads one file into a public bucket under a folder, returning its storage path. */
export async function uploadPublicFile(bucket: PublicBucket, folder: string, file: File): Promise<string> {
  const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")) : "";
  const path = `${folder}/${crypto.randomUUID()}${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || "application/octet-stream",
  });
  if (error) throw error;
  return path;
}

export function publicUrl(bucket: PublicBucket, path: string): string {
  // Absolute URLs and site-relative assets (e.g. /images/…) are already usable.
  if (/^https?:\/\//i.test(path) || path.startsWith("/")) return path;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function removePublicFile(bucket: PublicBucket, path: string): Promise<void> {
  await supabase.storage.from(bucket).remove([path]);
}
