import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import { useAdminAuth } from "../lib/useAdminAuth";
import QueueTable, { type QueueColumn } from "../components/QueueTable";
import StatusBadge from "../components/StatusBadge";

type JoinRequestRow = {
  id: number;
  chapter_id: number;
  chapter_name: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  message: string | null;
  status: string;
  created_at: string;
};

export default function ChapterJoinQueue() {
  const { profile } = useAdminAuth();
  const [rows, setRows] = useState<JoinRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      const { data: requests, error: reqErr } = await supabase
        .from("chapter_join_requests")
        .select("id, chapter_id, first_name, last_name, email, phone, message, status, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true });

      if (cancelled) return;
      if (reqErr) {
        setError(reqErr.message);
        setLoading(false);
        return;
      }

      const chapterIds = Array.from(new Set((requests ?? []).map((r) => r.chapter_id)));
      let nameById = new Map<number, string>();
      if (chapterIds.length > 0) {
        const { data: chapters } = await supabase.from("chapters").select("id, name").in("id", chapterIds);
        if (cancelled) return;
        nameById = new Map((chapters ?? []).map((c) => [c.id, c.name]));
      }

      setRows(
        (requests ?? []).map((r) => ({
          ...r,
          status: r.status ?? "pending",
          chapter_name: nameById.get(r.chapter_id) ?? null,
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
    const { error: err } = await supabase
      .from("chapter_join_requests")
      .update({ status, reviewed_at: new Date().toISOString(), reviewed_by: profile?.id ?? null })
      .eq("id", id);
    setBusyId(null);
    if (err) {
      setError(err.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  const columns: QueueColumn<JoinRequestRow>[] = [
    { key: "chapter", label: "Chapter", render: (r) => r.chapter_name ?? `#${r.chapter_id}` },
    {
      key: "person",
      label: "Applicant",
      render: (r) => (
        <div>
          <div>
            {r.first_name} {r.last_name}
          </div>
          <div className="admin-table__muted">{r.email}{r.phone ? ` · ${r.phone}` : ""}</div>
        </div>
      ),
    },
    {
      key: "message",
      label: "Message",
      render: (r) => (r.message ? <p className="admin-table__clamp">{r.message}</p> : <span className="admin-table__muted">—</span>),
    },
    { key: "created_at", label: "Submitted", render: (r) => new Date(r.created_at).toLocaleString() },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <QueueTable
      title="Chapter join requests"
      description="Approving here doesn't change membership automatically — follow up with the chapter leader to add them."
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No chapter join requests waiting for review."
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
