import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import PageHeader from "../../components/PageHeader";
import ContentTable, { type ContentColumn } from "../../components/ContentTable";
import type { Database } from "../../../../lib/supabase/database.types";

type ChapterRow = Pick<
  Database["public"]["Tables"]["chapters"]["Row"],
  "id" | "name" | "slug" | "location" | "status" | "is_campus"
>;

const STATUS_FILTERS = ["all", "active", "pending", "inactive"] as const;

function statusTone(status: ChapterRow["status"]): "good" | "pending" | "neutral" {
  if (status === "active") return "good";
  if (status === "pending") return "pending";
  return "neutral";
}

export default function ChaptersList() {
  const [rows, setRows] = useState<ChapterRow[]>([]);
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
        .from("chapters")
        .select("id, name, slug, location, status, is_campus")
        .order("name");
      if (status !== "all") query = query.eq("status", status);
      if (search.trim()) query = query.ilike("name", `%${search.trim().replace(/[%_]/g, "\\$&")}%`);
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

  const columns: ContentColumn<ChapterRow>[] = [
    { key: "name", label: "Name", render: (r) => r.name },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span className={`admin-badge admin-badge--${statusTone(r.status)}`}>{r.status ?? "pending"}</span>
      ),
    },
    { key: "location", label: "Location", render: (r) => r.location },
    {
      key: "is_campus",
      label: "Type",
      render: (r) => (
        <span className={`admin-badge ${r.is_campus ? "admin-badge--good" : "admin-badge--neutral"}`}>
          {r.is_campus ? "Campus" : "International"}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Chapters"
        description="Administrators manage chapter listings and their leaders."
        actions={
          <Link to="/admin/chapters/new" className="admin-button admin-button--primary admin-button--inline">
            New chapter
          </Link>
        }
      />
      <div className="admin-toolbar">
        <input
          className="admin-input admin-toolbar__search"
          placeholder="Search by name…"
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
        emptyMessage="No chapters match these filters yet."
        editHref={(r) => `/admin/chapters/${r.id}`}
      />
    </div>
  );
}
