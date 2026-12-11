import { supabase } from "../client";
import type { Database } from "../database.types";
import { storageUrl } from "../storage";

export type MomentGroupRow = Database["public"]["Tables"]["moment_groups"]["Row"];
export type MomentItemRow = Database["public"]["Tables"]["moment_items"]["Row"];
export type MomentBackground = "purple" | "magenta" | "cyan" | "ink";

export type MomentItem = {
  id: number;
  kind: "image" | "video" | "text";
  src: string | null;          // public URL for image/video
  body: string | null;         // text status
  background: MomentBackground;
  caption: string | null;
  createdAt: string;
};

export type MomentGroup = {
  id: number;
  title: string;
  cover: string | null;        // image URL for the ring
  coverBackground: MomentBackground;
  createdAt: string;
  pinned: boolean;
  items: MomentItem[];
};

export const MOMENT_BACKGROUNDS: MomentBackground[] = ["purple", "magenta", "cyan", "ink"];
const asBackground = (v: string | null): MomentBackground =>
  MOMENT_BACKGROUNDS.includes(v as MomentBackground) ? (v as MomentBackground) : "purple";

type Joined = MomentGroupRow & { moment_items: MomentItemRow[] | null };

export function toMomentGroup(row: Joined): MomentGroup | null {
  const items: MomentItem[] = (row.moment_items ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map((i) => ({
      id: i.id,
      kind: (i.kind === "video" || i.kind === "text" ? i.kind : "image") as MomentItem["kind"],
      src: storageUrl("general-media", i.url),
      body: i.body,
      background: asBackground(i.background),
      caption: i.caption,
      createdAt: i.created_at,
    }))
    .filter((i) => (i.kind === "text" ? !!i.body : !!i.src));
  if (items.length === 0) return null;
  const firstImage = items.find((i) => i.kind === "image");
  return {
    id: row.id,
    title: row.title,
    cover: storageUrl("general-media", row.cover_path) ?? firstImage?.src ?? null,
    coverBackground: items[0].background,
    createdAt: row.created_at,
    pinned: row.pinned,
    items,
  };
}

/** Live groups (RLS returns only pinned or unexpired ones). Newest first, pinned after. */
export async function getLiveMoments() {
  const { data, error } = await supabase
    .from("moment_groups")
    .select("*, moment_items(*)")
    .order("pinned", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  const groups = ((data ?? []) as Joined[]).map(toMomentGroup).filter((g): g is MomentGroup => g !== null);
  return { groups, error };
}

export async function recordMomentView(itemId: number) {
  return supabase.rpc("record_moment_view", { p_item_id: itemId });
}
