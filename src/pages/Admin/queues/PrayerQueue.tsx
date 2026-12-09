import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import QueueTable, { type QueueColumn } from "../components/QueueTable";
import StatusBadge from "../components/StatusBadge";

type PrayerRow = {
  id: number;
  title: string;
  description: string;
  category: string | null;
  is_anonymous: boolean | null;
  status: string;
  created_at: string;
};

export default function PrayerQueue() {
  const [rows, setRows] = useState<PrayerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("prayer_requests")
        .select("id, title, description, category, is_anonymous, status, created_at")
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

  async function setStatus(id: number, status: "approved" | "archived") {
    setBusyId(id);
    const { error: err } = await supabase
      .from("prayer_requests")
      .update(
        status === "archived"
          ? { status, archived_at: new Date().toISOString() }
          : { status },
      )
      .eq("id", id);
    setBusyId(null);
    if (err) {
      setError(err.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  const columns: QueueColumn<PrayerRow>[] = [
    {
      key: "title",
      label: "Title",
      render: (r) => (
        <div>
          <div>{r.title}</div>
          <div className="admin-table__muted">
            {r.category ?? "personal"} {r.is_anonymous ? "· anonymous" : ""}
          </div>
        </div>
      ),
    },
    {
      key: "description",
      label: "Request",
      render: (r) => <p className="admin-table__clamp">{r.description}</p>,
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
      title="Prayer requests"
      description="Requests only appear on the public prayer wall once approved."
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No prayer requests waiting for review."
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
            onClick={() => setStatus(r.id, "archived")}
          >
            Archive
          </button>
        </div>
      )}
    />
  );
}
