import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import QueueTable, { type QueueColumn } from "../components/QueueTable";
import StatusBadge from "../components/StatusBadge";

type CommentRow = {
  id: number;
  post_id: number;
  post_title: string | null;
  guest_name: string | null;
  guest_email: string | null;
  content: string;
  status: string;
  created_at: string;
};

export default function CommentsQueue() {
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      const { data: comments, error: commentsErr } = await supabase
        .from("blog_comments")
        .select("id, post_id, guest_name, guest_email, content, status, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true });

      if (cancelled) return;
      if (commentsErr) {
        setError(commentsErr.message);
        setLoading(false);
        return;
      }

      const postIds = Array.from(new Set((comments ?? []).map((c) => c.post_id)));
      let titleById = new Map<number, string>();
      if (postIds.length > 0) {
        const { data: posts } = await supabase.from("blog_posts").select("id, title").in("id", postIds);
        if (cancelled) return;
        titleById = new Map((posts ?? []).map((p) => [p.id, p.title]));
      }

      setRows(
        (comments ?? []).map((c) => ({
          ...c,
          status: c.status ?? "pending",
          post_title: titleById.get(c.post_id) ?? null,
        })),
      );
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function setStatus(id: number, status: "approved" | "rejected") {
    setBusyId(id);
    const { error: updErr } = await supabase.from("blog_comments").update({ status }).eq("id", id);
    setBusyId(null);
    if (updErr) {
      setError(updErr.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  const columns: QueueColumn<CommentRow>[] = [
    {
      key: "post",
      label: "Post",
      render: (r) => r.post_title ?? `#${r.post_id}`,
    },
    {
      key: "author",
      label: "From",
      render: (r) => (
        <div>
          <div>{r.guest_name ?? "Member"}</div>
          {r.guest_email && <div className="admin-table__muted">{r.guest_email}</div>}
        </div>
      ),
    },
    {
      key: "content",
      label: "Comment",
      render: (r) => <p className="admin-table__clamp">{r.content}</p>,
    },
    {
      key: "created_at",
      label: "Submitted",
      render: (r) => new Date(r.created_at).toLocaleString(),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <QueueTable
      title="Comments"
      description="New comments wait here until approved — only approved comments show on the blog."
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No comments waiting for review."
      renderActions={(r) => (
        <div className="admin-row-actions">
          <button
            type="button"
            className="admin-button admin-button--good"
            disabled={busyId === r.id}
            onClick={() => setStatus(r.id, "approved")}
          >
            Approve
          </button>
          <button
            type="button"
            className="admin-button admin-button--bad"
            disabled={busyId === r.id}
            onClick={() => setStatus(r.id, "rejected")}
          >
            Reject
          </button>
        </div>
      )}
    />
  );
}
