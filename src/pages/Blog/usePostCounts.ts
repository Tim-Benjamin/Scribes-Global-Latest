import { useEffect, useState } from "react";
import {
  getLikesMode,
  hasLikedPost,
  recordPostView,
  setPostLike,
  type PublicBlogPost,
} from "../../lib/supabase/queries/blog";

type Counts = { views: number; likes: number; liked: boolean };

/**
 * Views and likes for one story. A read is counted once per device; a like
 * is one per device and can be taken back. Counts include any admin boost.
 */
export function usePostCounts(post: PublicBlogPost | null) {
  const postId = post?.id ?? null;
  const boostLikes = post ? Math.max(0, (post.likes ?? 0) - (post.realLikes ?? post.likes ?? 0)) : 0;
  const fresh = (): Counts & { id: number | null } => ({
    id: postId,
    views: post?.views ?? 0,
    likes: post?.likes ?? 0,
    liked: postId != null && hasLikedPost(postId),
  });
  const [state, setState] = useState(fresh);
  // A different story loaded: start again from its counts.
  if (state.id !== postId) setState(fresh());
  const counts = state.id === postId ? state : fresh();

  const [mode, setMode] = useState("anonymous");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pop, setPop] = useState(0);

  useEffect(() => {
    if (postId == null) return undefined;
    let active = true;
    if (recordPostView(postId)) {
      queueMicrotask(() => {
        if (active) setState((c) => (c.id === postId ? { ...c, views: c.views + 1 } : c));
      });
    }
    getLikesMode().then((m) => {
      if (active) setMode(m);
    });
    return () => {
      active = false;
    };
  }, [postId]);

  async function toggle() {
    if (busy || postId == null) return;
    const next = !counts.liked;
    setBusy(true);
    setMessage(null);
    if (next) setPop((n) => n + 1);
    setState((c) => ({ ...c, liked: next, likes: Math.max(0, c.likes + (next ? 1 : -1)) }));
    const res = await setPostLike(postId, next);
    setBusy(false);
    if (res.ok) {
      setState((c) => ({ ...c, liked: res.liked, likes: res.likes + boostLikes }));
    } else {
      setState((c) => ({ ...c, liked: !next, likes: Math.max(0, c.likes + (next ? -1 : 1)) }));
      setMessage(res.code === "sign_in_required" ? "Signing in to like stories is coming soon." : res.message);
    }
  }

  return { views: counts.views, likes: counts.likes, liked: counts.liked, mode, busy, message, pop, toggle };
}

export type PostCountsApi = ReturnType<typeof usePostCounts>;
