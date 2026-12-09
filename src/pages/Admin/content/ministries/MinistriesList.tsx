import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import PageHeader from "../../components/PageHeader";
import ContentTable, { type ContentColumn } from "../../components/ContentTable";
import StatusBadge from "../../components/StatusBadge";
import type { Database } from "../../../../lib/supabase/database.types";

type MinistryRow = Pick<
  Database["public"]["Tables"]["ministries"]["Row"],
  "id" | "ministry_name" | "slug" | "discipline" | "status" | "sort_order"
> & { ministry_media: { count: number }[] };

export default function MinistriesList() {
  const [rows, setRows] = useState<MinistryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data, error: err } = await supabase
        .from("ministries")
        .select("id, ministry_name, slug, discipline, status, sort_order, ministry_media(count)")
        .order("sort_order")
        .order("ministry_name");
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setRows([]);
      } else {
        setRows((data ?? []) as MinistryRow[]);
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const columns: ContentColumn<MinistryRow>[] = [
    { key: "name", label: "Ministry", render: (r) => r.ministry_name },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "discipline", label: "Discipline", render: (r) => r.discipline ?? "—" },
    { key: "media", label: "Gallery items", render: (r) => r.ministry_media?.[0]?.count ?? 0 },
    { key: "order", label: "Order", render: (r) => r.sort_order },
    {
      key: "page",
      label: "Page",
      render: (r) => (
        <a href={`/ministries/${r.slug}`} target="_blank" rel="noreferrer" className="admin-link">
          /ministries/{r.slug}
        </a>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Ministries"
        description="Each ministry has its own page on the site. Add text, a cover image or video, and a gallery."
        actions={
          <Link to="/admin/ministries/new" className="admin-button admin-button--primary admin-button--inline">
            New ministry
          </Link>
        }
      />
      <ContentTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        emptyMessage="No ministries yet."
        editHref={(r) => `/admin/ministries/${r.id}`}
      />
    </div>
  );
}
