import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase/client";
import { useAdminAuth } from "./lib/useAdminAuth";

type Counts = {
  comments: number | null;
  media: number | null;
  prayer: number | null;
  chapterJoin: number | null;
  volunteer: number | null;
  invitations: number | null;
};

const TILES: {
  key: keyof Counts;
  label: string;
  to: string;
  role: "staff" | "admin";
}[] = [
  { key: "comments", label: "Comments awaiting review", to: "/admin/comments", role: "staff" },
  { key: "media", label: "Media submissions awaiting review", to: "/admin/media", role: "staff" },
  { key: "prayer", label: "Prayer requests awaiting review", to: "/admin/prayer-requests", role: "admin" },
  {
    key: "chapterJoin",
    label: "Chapter join requests pending",
    to: "/admin/chapter-join-requests",
    role: "admin",
  },
  {
    key: "volunteer",
    label: "Volunteer applications pending",
    to: "/admin/volunteer-applications",
    role: "admin",
  },
  { key: "invitations", label: "Open invitation requests", to: "/admin/invitations", role: "admin" },
];

export default function AdminHome() {
  const { profile, isAdmin } = useAdminAuth();
  const [counts, setCounts] = useState<Counts>({
    comments: null,
    media: null,
    prayer: null,
    chapterJoin: null,
    volunteer: null,
    invitations: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function countOf(table: "blog_comments" | "media_content", status: "pending") {
      const { count } = await supabase
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq("status", status);
      return count ?? 0;
    }

    async function load() {
      const [comments, media] = await Promise.all([
        countOf("blog_comments", "pending"),
        countOf("media_content", "pending"),
      ]);
      if (cancelled) return;
      setCounts((prev) => ({ ...prev, comments, media }));

      if (!isAdmin) return;

      const [{ count: prayer }, { count: chapterJoin }, { count: volunteer }, { count: invitations }] =
        await Promise.all([
          supabase.from("prayer_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
          supabase
            .from("chapter_join_requests")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
          supabase
            .from("volunteer_applications")
            .select("id", { count: "exact", head: true })
            .in("status", ["pending", "reviewing"]),
          supabase
            .from("booking_invitations")
            .select("id", { count: "exact", head: true })
            .in("status", ["pending", "contacted"]),
        ]);
      if (cancelled) return;
      setCounts((prev) => ({
        ...prev,
        prayer: prayer ?? 0,
        chapterJoin: chapterJoin ?? 0,
        volunteer: volunteer ?? 0,
        invitations: invitations ?? 0,
      }));
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  return (
    <div className="admin-home">
      <header className="admin-home__header">
        <h1>Welcome back{profile?.first_name ? `, ${profile.first_name}` : ""}</h1>
        <p>Here's what needs attention.</p>
      </header>

      <div className="admin-tiles">
        {TILES.filter((t) => t.role !== "admin" || isAdmin).map((tile) => (
          <Link key={tile.key} to={tile.to} className="admin-tile">
            <span className="admin-tile__count">{counts[tile.key] ?? "…"}</span>
            <span className="admin-tile__label">{tile.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
