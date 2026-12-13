import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import PageHeader from "../../components/PageHeader";
import ContentTable, { type ContentColumn } from "../../components/ContentTable";
import type { Database } from "../../../../lib/supabase/database.types";

type EventRow = Pick<
  Database["public"]["Tables"]["events"]["Row"],
  "id" | "title" | "slug" | "status" | "event_type" | "start_date" | "location" | "registration_count" | "featured"
>;

const STATUS_FILTERS = ["all", "upcoming", "ongoing", "past", "cancelled"] as const;

function statusTone(status: EventRow["status"]): "good" | "pending" | "bad" | "neutral" {
  if (status === "upcoming" || status === "ongoing") return "good";
  if (status === "cancelled") return "bad";
  return "neutral";
}

export default function EventsList() {
  const [rows, setRows] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("all");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      let query = supabase
        .from("events")
        .select("id, title, slug, status, event_type, start_date, location, registration_count, featured")
        .order("start_date", { ascending: false });
      if (status !== "all") query = query.eq("status", status);
      if (search.trim()) query = query.ilike("title", `%${search.trim().replace(/[%_]/g, "\\$&")}%`);
      const { data, error: err } = await query;
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setRows([]);
      } else {
        setRows(data ?? []);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [search, status]);

  const columns: ContentColumn<EventRow>[] = [
    { key: "title", label: "Title", render: (r) => r.title },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span className={`admin-badge admin-badge--${statusTone(r.status)}`}>{r.status ?? "upcoming"}</span>
      ),
    },
    { key: "event_type", label: "Format", render: (r) => r.event_type ?? "—" },
    { key: "start_date", label: "Starts", render: (r) => new Date(r.start_date).toLocaleDateString() },
    {
      key: "location",
      label: "Location",
      render: (r) => r.location ?? <span className="admin-table__muted">—</span>,
    },
    { key: "registration_count", label: "Registered", render: (r) => r.registration_count },
  ];

  return (
    <div>
      <PageHeader
        title="Events"
        description="Create and manage events, RSVPs and registration."
        actions={
          <Link to="/admin/events/new" className="admin-button admin-button--primary admin-button--inline">
            New event
          </Link>
        }
      />
      <div className="admin-toolbar">
        <input
          className="admin-input admin-toolbar__search"
          placeholder="Search by title…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="admin-pill-group">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              className={"admin-pill" + (status === s ? " admin-pill--active" : "")}
              onClick={() => setStatus(s)}
            >
              {s === "all" ? "All" : s}
            </button>
          ))}
        </div>
      </div>
      <ContentTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        emptyMessage="No events match these filters yet."
        editHref={(r) => `/admin/events/${r.id}`}
        renderActions={(r) => (
          <Link className="admin-button admin-button--ghost" to={`/admin/registrations?event=${r.id}`}>
            Sign-ups
          </Link>
        )}
      />
    </div>
  );
}
