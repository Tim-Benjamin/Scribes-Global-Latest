import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import { getYouTubeThumbnail } from "../../../../lib/supabase/youtube";
import PageHeader from "../../components/PageHeader";
import ContentTable, { type ContentColumn } from "../../components/ContentTable";
import type { Database } from "../../../../lib/supabase/database.types";

type VideoRow = Pick<
  Database["public"]["Tables"]["homepage_videos"]["Row"],
  "id" | "title" | "row_title" | "youtube_url" | "status" | "sort_order" | "video_date"
>;

export default function VideosList() {
  const [rows, setRows] = useState<VideoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("homepage_videos")
        .select("id, title, row_title, youtube_url, status, sort_order, video_date")
        .order("row_title")
        .order("sort_order");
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
  }, []);

  const columns: ContentColumn<VideoRow>[] = [
    {
      key: "title",
      label: "Title",
      render: (r) => {
        const thumb = getYouTubeThumbnail(r.youtube_url);
        return (
          <div className="admin-video-cell">
            {thumb ? (
              <img src={thumb} alt="" />
            ) : (
              <div className="admin-video-cell__placeholder" />
            )}
            <span>{r.title}</span>
          </div>
        );
      },
    },
    {
      key: "row_title",
      label: "Row",
      render: (r) => r.row_title ?? <span className="admin-table__muted">—</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span className={`admin-badge admin-badge--${r.status === "active" ? "good" : "neutral"}`}>
          {r.status ?? "active"}
        </span>
      ),
    },
    { key: "sort_order", label: "Order", render: (r) => r.sort_order ?? "—" },
    {
      key: "video_date",
      label: "Date",
      render: (r) => (r.video_date ? new Date(r.video_date).toLocaleDateString() : "—"),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Homepage videos"
        description="Manage the YouTube video rows shown on the homepage."
        actions={
          <Link to="/admin/videos/new" className="admin-button admin-button--primary admin-button--inline">
            New video
          </Link>
        }
      />

      <ContentTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        emptyMessage="No homepage videos yet."
        editHref={(r) => `/admin/videos/${r.id}`}
      />
    </div>
  );
}
