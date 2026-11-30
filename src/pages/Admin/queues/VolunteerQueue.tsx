import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import QueueTable, { type QueueColumn } from "../components/QueueTable";
import StatusBadge from "../components/StatusBadge";

type ApplicationRow = {
  id: number;
  opportunity_id: number | null;
  opportunity_title: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  availability: string;
  skills: string;
  motivation: string;
  chapter: string | null;
  status: string;
  created_at: string;
};

export default function VolunteerQueue() {
  const [rows, setRows] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      const { data: apps, error: appsErr } = await supabase
        .from("volunteer_applications")
        .select(
          "id, opportunity_id, first_name, last_name, email, phone, availability, skills, motivation, chapter, status, created_at",
        )
        .in("status", ["pending", "reviewing"])
        .order("created_at", { ascending: true });

      if (cancelled) return;
      if (appsErr) {
        setError(appsErr.message);
        setLoading(false);
        return;
      }

      const oppIds = Array.from(
        new Set((apps ?? []).map((a) => a.opportunity_id).filter((id): id is number => id !== null)),
      );
      let titleById = new Map<number, string>();
      if (oppIds.length > 0) {
        const { data: opps } = await supabase.from("volunteer_opportunities").select("id, title").in("id", oppIds);
        if (cancelled) return;
        titleById = new Map((opps ?? []).map((o) => [o.id, o.title]));
      }

      setRows(
        (apps ?? []).map((a) => ({
          ...a,
          opportunity_title: a.opportunity_id ? titleById.get(a.opportunity_id) ?? null : null,
        })),
      );
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function setStatus(id: number, status: "reviewing" | "approved" | "rejected") {
    setBusyId(id);
    const { error: err } = await supabase.from("volunteer_applications").update({ status }).eq("id", id);
    setBusyId(null);
    if (err) {
      setError(err.message);
      return;
    }
    if (status === "reviewing") {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } else {
      setRows((prev) => prev.filter((r) => r.id !== id));
    }
  }

  const columns: QueueColumn<ApplicationRow>[] = [
    {
      key: "applicant",
      label: "Applicant",
      render: (r) => (
        <div>
          <div>
            {r.first_name} {r.last_name}
          </div>
          <div className="admin-table__muted">
            {r.email} · {r.phone}
          </div>
        </div>
      ),
    },
    {
      key: "opportunity",
      label: "Opportunity",
      render: (r) => r.opportunity_title ?? <span className="admin-table__muted">General application</span>,
    },
    {
      key: "details",
      label: "Skills / availability",
      render: (r) => (
        <div>
          <p className="admin-table__clamp">{r.skills}</p>
          <div className="admin-table__muted">{r.availability}</div>
        </div>
      ),
    },
    { key: "created_at", label: "Submitted", render: (r) => new Date(r.created_at).toLocaleString() },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <QueueTable
      title="Volunteer applications"
      description="Approving doesn't create a volunteer roster entry automatically — this is the review step for the application itself."
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No volunteer applications waiting for review."
      renderActions={(r) => (
        <div className="admin-row-actions">
          {r.status === "pending" && (
            <button
              type="button"
              className="admin-button admin-button--ghost"
              disabled={busyId === r.id}
              onClick={() => setStatus(r.id, "reviewing")}
            >
              Mark reviewing
            </button>
          )}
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
