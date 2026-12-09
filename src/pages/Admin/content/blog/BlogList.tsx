import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import PageHeader from "../../components/PageHeader";
import ContentTable, { type ContentColumn } from "../../components/ContentTable";
import type { Database } from "../../../../lib/supabase/database.types";

type BlogRow = Pick<
  Database["public"]["Tables"]["blog_posts"]["Row"],
  "id" | "title" | "slug" | "status" | "category" | "featured" | "views" | "updated_at"
>;

const STATUS_FILTERS = ["all", "draft", "published", "archived"] as const;

function statusTone(status: BlogRow["status"]): "good" | "pending" | "neutral" {
  if (status === "published") return "good";
  if (status === "draft") return "pending";
  return "neutral";
}

export default function BlogList() {
  const [rows, setRows] = useState<BlogRow[]>([]);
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
        .from("blog_posts")
        .select("id, title, slug, status, category, featured, views, updated_at")
        .order("updated_at", { ascending: false });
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

  const columns: ContentColumn<BlogRow>[] = [
    { key: "title", label: "Title", render: (r) => r.title },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span className={`admin-badge admin-badge--${statusTone(r.status)}`}>{r.status ?? "draft"}</span>
      ),
    },
    {
      key: "category",
      label: "Category",
      render: (r) => r.category ?? <span className="admin-table__muted">—</span>,
    },
    { key: "featured", label: "Featured", render: (r) => (r.featured ? "Yes" : "—") },
    { key: "views", label: "Views", render: (r) => r.views },
    { key: "updated_at", label: "Updated", render: (r) => new Date(r.updated_at).toLocaleDateString() },
  ];

  return (
    <div>
      <PageHeader
        title="Blog posts"
        description="Write, edit and publish posts to the public blog."
        actions={
          <Link to="/admin/blog/new" className="admin-button admin-button--primary admin-button--inline">
            New post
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
        emptyMessage="No posts match these filters yet."
        editHref={(r) => `/admin/blog/${r.id}`}
      />
    </div>
  );
}
