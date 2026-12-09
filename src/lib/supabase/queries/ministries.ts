import { supabase } from "../client";
import type { Database } from "../database.types";
import { storageUrl } from "../storage";

/* =========================================================
   TYPES
========================================================= */

export type MinistryRow = Database["public"]["Tables"]["ministries"]["Row"];
export type MinistryInsert = Database["public"]["Tables"]["ministries"]["Insert"];
export type MinistryUpdate = Database["public"]["Tables"]["ministries"]["Update"];
export type MinistryMediaRow = Database["public"]["Tables"]["ministry_media"]["Row"];
export type MinistryMediaKind = "image" | "video" | "youtube";
export type MinistryTheme = "purple" | "cyan" | "magenta";

export type MinistryWithMedia = MinistryRow & {
  ministry_media: MinistryMediaRow[];
};

export const MINISTRY_BUCKET = "ministry-media" as const;

/** Public URL for a ministry cover/video/gallery value (storage path or absolute URL). */
export function ministryAssetUrl(path?: string | null) {
  if (!path) return null;
  // Site-relative legacy assets (e.g. /images/scribes-worship.jpg) are served by the app.
  if (path.startsWith("/")) return path;
  return storageUrl(MINISTRY_BUCKET, path);
}

export function ministryPath(ministry: Pick<MinistryRow, "slug">) {
  return `/ministries/${ministry.slug}`;
}

/** Splits the long-form story into paragraphs (blank line = new paragraph). */
export function storyParagraphs(story?: string | null) {
  return (story ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/* =========================================================
   PUBLIC READS (RLS hides inactive ministries from visitors)
========================================================= */

export async function getActiveMinistries() {
  return supabase
    .from("ministries")
    .select("*")
    .eq("status", "active")
    .order("sort_order", { ascending: true })
    .order("ministry_name", { ascending: true });
}

export async function getMinistryBySlug(slug: string) {
  return supabase
    .from("ministries")
    .select("*, ministry_media(*)")
    .eq("slug", slug)
    .order("sort_order", { referencedTable: "ministry_media", ascending: true })
    .maybeSingle<MinistryWithMedia>();
}

/* =========================================================
   ADMIN (administrator / super_admin — enforced by RLS)
========================================================= */

export async function adminListMinistries() {
  return supabase
    .from("ministries")
    .select("*, ministry_media(count)")
    .order("sort_order", { ascending: true })
    .order("ministry_name", { ascending: true });
}

export async function adminGetMinistry(id: number) {
  return supabase
    .from("ministries")
    .select("*, ministry_media(*)")
    .eq("id", id)
    .order("sort_order", { referencedTable: "ministry_media", ascending: true })
    .maybeSingle<MinistryWithMedia>();
}

/**
 * `slug` is filled by the set_slug trigger on insert, so it may be left
 * empty for new ministries; the typed Insert still requires the key.
 */
export async function adminCreateMinistry(values: Omit<MinistryInsert, "slug"> & { slug?: string }) {
  return supabase
    .from("ministries")
    .insert({ ...values, slug: values.slug?.trim() || "" })
    .select("*")
    .single();
}

export async function adminUpdateMinistry(id: number, values: MinistryUpdate) {
  return supabase
    .from("ministries")
    .update(values)
    .eq("id", id)
    .select("*")
    .single();
}

export async function adminDeleteMinistry(id: number) {
  return supabase.from("ministries").delete().eq("id", id);
}

export async function adminAddMinistryMedia(values: {
  ministry_id: number;
  kind: MinistryMediaKind;
  url: string;
  caption?: string | null;
  sort_order?: number;
}) {
  return supabase.from("ministry_media").insert(values).select("*").single();
}

export async function adminUpdateMinistryMedia(
  id: number,
  values: Partial<Pick<MinistryMediaRow, "caption" | "sort_order" | "url">>,
) {
  return supabase.from("ministry_media").update(values).eq("id", id);
}

export async function adminDeleteMinistryMedia(item: Pick<MinistryMediaRow, "id" | "url" | "kind">) {
  const result = await supabase.from("ministry_media").delete().eq("id", item.id);
  // Best-effort cleanup of the uploaded file (absolute URLs / YouTube links aren't ours).
  if (!result.error && item.kind !== "youtube" && !/^https?:\/\//i.test(item.url) && !item.url.startsWith("/")) {
    await supabase.storage.from(MINISTRY_BUCKET).remove([item.url]);
  }
  return result;
}

/** Uploads a file into ministry-media/<slug>/… and returns its storage path. */
export async function adminUploadMinistryFile(slug: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const path = `${slug || "ministry"}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(MINISTRY_BUCKET)
    .upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type || undefined });
  if (error) throw error;
  return path;
}
