import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import QueueTable, { type QueueColumn } from "../components/QueueTable";
import StatusBadge from "../components/StatusBadge";

type MediaRow = {
  id: number;
  title: string;
  description: string | null;
  media_type: string;
  file_path: string | null;
  submitter_name: string | null;
  submitter_email: string | null;
  status: string;
  created_at: string;
};

export default function MediaQueue() {
  const [rows, setRows] = useState<MediaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reasonDraft, setReasonDraft] = useState<Record<number, string>>({});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("media_content")
        .select("id, title, description, media_type, file_path, submitter_name, submitter_email, status, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true });
      if (cancelled) return;
      if (err) {
        setError(err.message);
      } else {
        setRows((data ?? []).map((r) => ({ ...r, status: r.status ?? "pending" })));
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Submissions land in the PRIVATE media-submissions bucket (see migration
  // 001 — no public policy exists on it at all). Approving one moves the
  // file into the PUBLIC general-media bucket first, so the public site can
  // actually render it by URL, then flips the row to 'approved'.
  async function approve(row: MediaRow) {
    setBusyId(row.id);
    try {
      if (row.file_path) {
        const { data: fileData, error: downloadErr } = await supabase.storage
          .from("media-submissions")
          .download(row.file_path);
        if (downloadErr) throw downloadErr;

        const { error: uploadErr } = await supabase.storage
          .from("general-media")
          .upload(row.file_path, fileData, { upsert: false });
        if (uploadErr) throw uploadErr;

        const { error: removeErr } = await supabase.storage
          .from("media-submissions")
          .remove([row.file_path]);
        if (removeErr) throw removeErr;
      }

      const { error: updErr } = await supabase
        .from("media_content")
        .update({ status: "approved", rejection_reason: null })
        .eq("id", row.id);
      if (updErr) throw updErr;

      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't approve this submission.");
    } finally {
      setBusyId(null);
    }
  }

  async function reject(id: number) {
    setBusyId(id);
    const { error: err } = await supabase
      .from("media_content")
      .update({ status: "rejected", rejection_reason: reasonDraft[id]?.trim() || null })
      .eq("id", id);
    setBusyId(null);
    if (err) {
      setError(err.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  const columns: QueueColumn<MediaRow>[] = [
    {
      key: "title",
      label: "Title",
      render: (r) => (
        <div>
          <div>{r.title}</div>
          <div className="admin-table__muted">{r.media_type}</div>
        </div>
      ),
    },
    {
      key: "submitter",
      label: "Submitted by",
      render: (r) => (
        <div>
          <div>{r.submitter_name ?? "Anonymous"}</div>
          {r.submitter_email && <div className="admin-table__muted">{r.submitter_email}</div>}
        </div>
      ),
    },
    {
      key: "file",
      label: "File",
      render: (r) =>
        r.file_path ? (
          <code className="admin-table__code">{r.file_path}</code>
        ) : (
          <span className="admin-table__muted">text only</span>
        ),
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
      title="Media submissions"
      description="Community photo/video/audio/written submissions. Files live in the private media-submissions bucket until approved."
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No media submissions waiting for review."
      renderActions={(r) => (
        <div className="admin-row-actions admin-row-actions--column">
          <input
            type="text"
            className="admin-input admin-input--small"
            placeholder="Rejection reason (optional)"
            value={reasonDraft[r.id] ?? ""}
            onChange={(e) => setReasonDraft((prev) => ({ ...prev, [r.id]: e.target.value }))}
          />
          <div className="admin-row-actions">
            <button
              type="button"
              className="admin-button admin-button--good"
              disabled={busyId === r.id}
              onClick={() => approve(r)}
            >
              Approve
            </button>
            <button
              type="button"
              className="admin-button admin-button--bad"
              disabled={busyId === r.id}
              onClick={() => reject(r.id)}
            >
              Reject
            </button>
          </div>
        </div>
      )}
    />
  );
}
