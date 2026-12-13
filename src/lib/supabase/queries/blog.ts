import { supabase } from "../client";

/* =========================================================
   TYPES

   blog_posts_public is a view over blog_posts that already
   filters to status = 'published' server-side, so every read
   here is safe for anonymous visitors.
========================================================= */

export type PublicBlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  featured_image: string | null;
  gallery: unknown;
  category: string | null;
  tags: string | null;
  published_at: string | null;
  reading_time: number | null;
  author_name: string | null;
  author_photo: string | null;
  views: number | null;
  likes: number | null;
  /** Likes from visitors only (without the admin boost). */
  realLikes?: number;
};

/* =========================================================
   READS
========================================================= */

type Counts = { views: number | null; likes: number | null; id: number | null };

/** Admin boosts per post (added on top of the real counts). */
export async function getBlogBoosts(ids: number[]) {
  const map = new Map<number, { views: number; likes: number }>();
  if (ids.length === 0) return map;
  const { data } = await supabase.from("blog_post_boosts").select("post_id, views, likes").in("post_id", ids);
  for (const b of data ?? []) map.set(b.post_id, { views: b.views, likes: b.likes });
  return map;
}

/** Shown counts = real + boost. The real ones stay in `realLikes` for the like button. */
async function withBoosts<T extends Counts>(rows: T[]): Promise<(T & { realLikes: number })[]> {
  const boosts = await getBlogBoosts(rows.map((r) => r.id).filter((v): v is number => v != null));
  return rows.map((r) => {
    const b = r.id != null ? boosts.get(r.id) : undefined;
    return {
      ...r,
      realLikes: r.likes ?? 0,
      views: (r.views ?? 0) + (b?.views ?? 0),
      likes: (r.likes ?? 0) + (b?.likes ?? 0),
    };
  });
}

export async function getPublicBlogPosts() {
  const { data, error } = await supabase
    .from("blog_posts_public")
    .select(
      "id, title, slug, excerpt, featured_image, category, published_at, reading_time, author_name, views, likes"
    )
    .order("published_at", { ascending: false });
  return { data: data ? await withBoosts(data) : null, error };
}

export async function getBlogPostBySlug(slug: string) {
  const { data, error } = await supabase.from("blog_posts_public").select("*").eq("slug", slug).maybeSingle();
  if (!data) return { data: null, error };
  const [merged] = await withBoosts([data as PublicBlogPost]);
  return { data: merged, error };
}

/* =========================================================
   VIEWS + LIKES
========================================================= */

const VIEWED_KEY = "sg-posts-viewed";
const LIKED_KEY = "sg-posts-liked";
const DEVICE_KEY = "sg_device_id";

function readIds(key: string): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.filter((n): n is number => typeof n === "number") : [];
  } catch {
    return [];
  }
}
function writeIds(key: string, ids: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids.slice(-500)));
  } catch {
    /* storage full / private mode */
  }
}

/**
 * Counts one read per story per visit (a visit ends when the tab is closed).
 * Returns true when this was a new view.
 */
export function recordPostView(postId: number) {
  let seen: number[];
  try {
    seen = JSON.parse(sessionStorage.getItem(VIEWED_KEY) ?? "[]");
  } catch {
    seen = [];
  }
  if (seen.includes(postId)) return false;
  try {
    sessionStorage.setItem(VIEWED_KEY, JSON.stringify([...seen, postId].slice(-200)));
  } catch {
    /* private mode */
  }
  void supabase.rpc("record_post_view", { p_post_id: postId }).then(({ error }) => {
    if (error && import.meta.env.DEV) console.warn("record_post_view failed:", error.message);
  });
  return true;
}

export function hasLikedPost(postId: number) {
  return readIds(LIKED_KEY).includes(postId);
}

export function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID().replaceAll("-", "");
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID().replaceAll("-", "");
  }
}

export type LikeResult =
  | { ok: true; liked: boolean; likes: number }
  | { ok: false; code: string; message: string };

const LIKE_ERRORS: Record<string, string> = {
  sign_in_required: "Sign in to like stories.",
  likes_disabled: "Likes are turned off right now.",
  not_found: "This story isn't available any more.",
  bad_device: "Couldn't save your like. Refresh the page and try again.",
};

/** Likes or unlikes a post from this device (one like per device). */
export async function setPostLike(postId: number, like: boolean): Promise<LikeResult> {
  const { data, error } = await supabase.rpc("set_post_like", {
    p_post_id: postId,
    p_device_id: deviceId(),
    p_like: like,
  });
  if (error) {
    const code = Object.keys(LIKE_ERRORS).find((k) => error.message?.includes(k)) ?? "server_error";
    if (import.meta.env.DEV) console.warn("set_post_like failed:", error.message);
    return { ok: false, code, message: LIKE_ERRORS[code] ?? "Couldn't save your like. Check your connection and try again." };
  }
  const res = (data ?? {}) as { liked?: boolean; likes?: number };
  const liked = Boolean(res.liked);
  const ids = readIds(LIKED_KEY).filter((id) => id !== postId);
  writeIds(LIKED_KEY, liked ? [...ids, postId] : ids);
  return { ok: true, liked, likes: Number(res.likes ?? 0) };
}

export type FeatureMode = "anonymous" | "members_only" | "hidden";
export type SiteModes = { likes_mode: FeatureMode; comments_mode: FeatureMode };

let modesPromise: Promise<SiteModes> | null = null;

/** Whether likes and comments are open to everyone, members only, or off. */
export function getSiteModes(): Promise<SiteModes> {
  modesPromise ??= Promise.resolve(supabase.rpc("get_site_settings")).then(({ data }) => {
    const d = (data ?? {}) as Partial<SiteModes>;
    return { likes_mode: d.likes_mode ?? "anonymous", comments_mode: d.comments_mode ?? "anonymous" };
  });
  return modesPromise;
}

/** 'anonymous' | 'members_only' | 'hidden' for likes. */
export async function getLikesMode(): Promise<string> {
  return (await getSiteModes()).likes_mode;
}

/* =========================================================
   COMMENTS
========================================================= */

export type BlogComment = {
  id: number;
  parent_id: number | null;
  author_name: string;
  content: string;
  created_at: string;
};

/** Approved comments only (new ones wait for an admin). */
export async function getPostComments(postId: number) {
  const { data, error } = await supabase
    .from("blog_comments_public")
    .select("id, parent_id, author_name, content, created_at")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  const comments = (data ?? [])
    .filter((c) => c.id != null && c.content)
    .map((c) => ({
      id: c.id as number,
      parent_id: c.parent_id,
      author_name: c.author_name?.trim() || "A reader",
      content: c.content as string,
      created_at: c.created_at ?? "",
    }));
  return { comments, error };
}

export function formatCommentDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} d ago`;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function formatCount(n: number | null | undefined) {
  const v = Math.max(0, n ?? 0);
  if (v < 1000) return String(v);
  if (v < 1_000_000) return `${(v / 1000).toFixed(v < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

export function formatBlogDate(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}
