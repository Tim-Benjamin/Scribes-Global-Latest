import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";

export type AttentionCounts = {
  comments: number | null;
  media: number | null;
  prayer: number | null;
  chapterJoin: number | null;
  volunteer: number | null;
  invitations: number | null;
};

const EMPTY: AttentionCounts = { comments: null, media: null, prayer: null, chapterJoin: null, volunteer: null, invitations: null };

/**
 * How many items wait in each review queue. Shared by the sidebar badges and
 * the dashboard. Admin-only queues are skipped for editors. Refreshes every
 * two minutes while the admin is open.
 */
export function useAttentionCounts(isAdmin: boolean) {
  const [counts, setCounts] = useState<AttentionCounts>(EMPTY);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
      const [comments, media] = await Promise.all([
        count(supabase.from("blog_comments").select("id", { count: "exact", head: true }).eq("status", "pending")),
        count(supabase.from("media_content").select("id", { count: "exact", head: true }).eq("status", "pending")),
      ]);
      if (cancelled) return;
      setCounts((prev) => ({ ...prev, comments, media }));
      if (!isAdmin) return;

      const [prayer, chapterJoin, volunteer, invitations] = await Promise.all([
        count(supabase.from("prayer_requests").select("id", { count: "exact", head: true }).eq("status", "pending")),
        count(supabase.from("chapter_join_requests").select("id", { count: "exact", head: true }).eq("status", "pending")),
        count(supabase.from("volunteer_applications").select("id", { count: "exact", head: true }).in("status", ["pending", "reviewing"])),
        count(supabase.from("booking_invitations").select("id", { count: "exact", head: true }).in("status", ["pending", "contacted"])),
      ]);
      if (cancelled) return;
      setCounts((prev) => ({ ...prev, prayer, chapterJoin, volunteer, invitations }));
    }

    void load();
    const timer = window.setInterval(() => void load(), 120_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isAdmin]);

  return counts;
}
