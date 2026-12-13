import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import PageHeader from "../../components/PageHeader";
import ContentTable, { type ContentColumn } from "../../components/ContentTable";
import type { Database } from "../../../../lib/supabase/database.types";
import { adminErrorMessage } from "../../lib/errors";
import { useToast } from "../../lib/useToast";
import { useAdminAuth } from "../../lib/useAdminAuth";

type Boost = { views: number; likes: number };

type BlogRow = Pick<
  Database["public"]["Tables"]["blog_posts"]["Row"],
  "id" | "title" | "slug" | "status" | "category" | "featured" | "views" | "likes" | "updated_at"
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
  const [boosts, setBoosts] = useState<Map<number, Boost>>(new Map());
  const [boosting, setBoosting] = useState<BlogRow | null>(null);
  const [boostVersion, setBoostVersion] = useState(0);
  const { isAdmin } = useAdminAuth();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      let query = supabase
        .from("blog_posts")
        .select("id, title, slug, status, category, featured, views, likes, updated_at")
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

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("blog_post_boosts")
      .select("post_id, views, likes")
      .then(({ data }) => {
        if (cancelled) return;
        setBoosts(new Map((data ?? []).map((b) => [b.post_id, { views: b.views, likes: b.likes }])));
      });
    return () => {
      cancelled = true;
    };
  }, [boostVersion]);

  const withBoost = (real: number, extra: number | undefined) =>
    extra ? (
      <span title={`${real} from visitors + ${extra} boost`}>
        {real + extra} <span className="admin-table__muted">(+{extra})</span>
      </span>
    ) : (
      real
    );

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
    { key: "views", label: "Views", render: (r) => withBoost(r.views, boosts.get(r.id)?.views) },
    { key: "likes", label: "Likes", render: (r) => withBoost(r.likes, boosts.get(r.id)?.likes) },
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
        renderActions={isAdmin ? (r) => (
          <button type="button" className="admin-button admin-button--ghost" onClick={() => setBoosting(r)}>
            Boost
          </button>
        ) : undefined}
      />
      {boosting ? (
        <BoostDialog
          row={boosting}
          current={boosts.get(boosting.id) ?? { views: 0, likes: 0 }}
          onClose={() => setBoosting(null)}
          onSaved={() => {
            setBoosting(null);
            setBoostVersion((n) => n + 1);
          }}
        />
      ) : null}
    </div>
  );
}

function BoostDialog({ row, current, onClose, onSaved }: {
  row: BlogRow;
  current: Boost;
  onClose: () => void;
  onSaved: () => void;
}) {
  const showToast = useToast();
  const [views, setViews] = useState(String(current.views));
  const [likes, setLikes] = useState(String(current.likes));
  const [busy, setBusy] = useState(false);
  const n = (v: string) => Math.max(0, Math.min(10_000_000, Math.floor(Number(v) || 0)));

  async function save() {
    setBusy(true);
    const { error } = await supabase
      .from("blog_post_boosts")
      .upsert({ post_id: row.id, views: n(views), likes: n(likes), updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) return showToast(adminErrorMessage(error, "Couldn't save the boost."), "bad");
    showToast("Boost saved. The new counts show on the site now.", "good");
    onSaved();
  }

  return (
    <div className="admin-dialog-overlay" role="presentation" onClick={onClose}>
      <div className="admin-dialog admin-boost" role="dialog" aria-modal="true" aria-labelledby="boost-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="boost-title">Boost “{row.title}”</h2>
        <p>Add extra views and likes on top of the real ones. Visitors see the total. Set a number back to 0 to remove the boost.</p>
        <div className="admin-boost__grid">
          <label className="admin-form-field">
            <span className="admin-form-field__label">Extra views</span>
            <input className="admin-input" type="number" min={0} step={1} inputMode="numeric" value={views} onChange={(e) => setViews(e.target.value)} />
            <span className="admin-table__muted">{row.views} real → visitors see {row.views + n(views)}</span>
          </label>
          <label className="admin-form-field">
            <span className="admin-form-field__label">Extra likes</span>
            <input className="admin-input" type="number" min={0} step={1} inputMode="numeric" value={likes} onChange={(e) => setLikes(e.target.value)} />
            <span className="admin-table__muted">{row.likes} real → visitors see {row.likes + n(likes)}</span>
          </label>
        </div>
        <div className="admin-dialog__actions">
          <button type="button" className="admin-button admin-button--ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="admin-button admin-button--primary admin-button--inline" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save boost"}
          </button>
        </div>
      </div>
    </div>
  );
}
