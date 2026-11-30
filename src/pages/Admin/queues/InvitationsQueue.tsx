import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import QueueTable, { type QueueColumn } from "../components/QueueTable";
import StatusBadge from "../components/StatusBadge";

type InvitationRow = {
  id: number;
  name: string;
  email: string;
  phone: string;
  organization: string | null;
  event_type: string;
  event_date: string;
  event_time: string | null;
  venue: string;
  budget_range: string | null;
  additional_details: string | null;
  status: string;
  created_at: string;
};

// booking_invitations is a pipeline, not a single approve/reject — this
// queue only shows the ones still needing attention (not yet confirmed/
// declined/cancelled); use the full admin table later for the complete
// history if you need it.
const OPEN_STATUSES = ["pending", "contacted"];

export default function InvitationsQueue() {
  const [rows, setRows] = useState<InvitationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("booking_invitations")
        .select(
          "id, name, email, phone, organization, event_type, event_date, event_time, venue, budget_range, additional_details, status, created_at",
        )
        .in("status", OPEN_STATUSES)
        .order("event_date", { ascending: true });
      if (cancelled) return;
      if (err) {
        setError(err.message);
      } else {
        setRows(data ?? []);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function setStatus(id: number, status: "contacted" | "confirmed" | "declined" | "cancelled") {
    setBusyId(id);
    const { error: err } = await supabase.from("booking_invitations").update({ status }).eq("id", id);
    setBusyId(null);
    if (err) {
      setError(err.message);
      return;
    }
    if (OPEN_STATUSES.includes(status)) {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } else {
      setRows((prev) => prev.filter((r) => r.id !== id));
    }
  }

  const columns: QueueColumn<InvitationRow>[] = [
    {
      key: "requester",
      label: "Requested by",
      render: (r) => (
        <div>
          <div>{r.name}</div>
          <div className="admin-table__muted">
            {r.email} · {r.phone}
          </div>
          {r.organization && <div className="admin-table__muted">{r.organization}</div>}
        </div>
      ),
    },
    {
      key: "event",
      label: "Event",
      render: (r) => (
        <div>
          <div>{r.event_type}</div>
          <div className="admin-table__muted">
            {r.event_date}
            {r.event_time ? ` · ${r.event_time}` : ""} · {r.venue}
          </div>
        </div>
      ),
    },
    {
      key: "budget",
      label: "Budget",
      render: (r) => r.budget_range ?? <span className="admin-table__muted">—</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <QueueTable
      title="Invitation requests"
      description="Requests to book Scribes Global for an event. Work them through contacted → confirmed/declined."
      columns={columns}
      rows={rows}
      loading={loading}
      error={error}
      emptyMessage="No open invitation requests."
      renderActions={(r) => (
        <div className="admin-row-actions">
          {r.status === "pending" && (
            <button
              type="button"
              className="admin-button admin-button--ghost"
              disabled={busyId === r.id}
              onClick={() => setStatus(r.id, "contacted")}
            >
              Mark contacted
            </button>
          )}
          <button
            type="button"
            className="admin-button admin-button--good"
            disabled={busyId === r.id}
            onClick={() => setStatus(r.id, "confirmed")}
          >
            Confirm
          </button>
          <button
            type="button"
            className="admin-button admin-button--bad"
            disabled={busyId === r.id}
            onClick={() => setStatus(r.id, "declined")}
          >
            Decline
          </button>
        </div>
      )}
    />
  );
}
