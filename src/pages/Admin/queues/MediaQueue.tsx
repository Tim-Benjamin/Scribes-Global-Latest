import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import PageHeader from "../components/PageHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import { adminErrorMessage } from "../lib/errors";
import { useToast } from "../lib/useToast";

type Status = "pending" | "approved" | "rejected";

type MediaRow = {
  id: number;
  title: string;
  description: string | null;
  media_type: "image" | "video" | "audio" | "written";
  file_path: string | null;
  submitter_name: string | null;
  submitter_email: string | null;
  status: Status;
  rejection_reason: string | null;
  featured: boolean | null;
  display_order: number | null;
  created_at: string;
};

const PRIVATE = "media-submissions";
const PUBLIC = "general-media";

const TABS: { key: Status; label: string; empty: string }[] = [
  { key: "pending", label: "Waiting", empty: "Nothing waiting. New work from the Media page lands here." },
  { key: "approved", label: "Published", empty: "Nothing published yet. Approve a piece from Waiting to show it on the Media page." },
  { key: "rejected", label: "Declined", empty: "No declined submissions." },
];

const TYPE_LABEL: Record<MediaRow["media_type"], string> = {
  written: "Written",
  image: "Image",
  video: "Video",
  audio: "Audio",
};

const fmtDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Move a file between buckets (download → upload → remove). */
async function moveFile(path: string, from: string, to: string) {
  const { data, error: downloadErr } = await supabase.storage.from(from).download(path);
  if (downloadErr) throw downloadErr;
  const { error: uploadErr } = await supabase.storage.from(to).upload(path, data, { upsert: true, contentType: data.type || undefined });
  if (uploadErr) throw uploadErr;
  const { error: removeErr } = await supabase.storage.from(from).remove([path]);
  if (removeErr) throw removeErr;
}

/** Preview of the piece itself: image, player, PDF link or the written text. */
function Preview({ row }: { row: MediaRow }) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // Published files are public; everything else needs a short-lived signed link.
  const publicUrl =
    row.status === "approved" && row.file_path ? supabase.storage.from(PUBLIC).getPublicUrl(row.file_path).data.publicUrl : null;
  const url = publicUrl ?? signedUrl;

  useEffect(() => {
    let cancelled = false;
    if (!row.file_path || row.status === "approved") return undefined;
    supabase.storage
      .from(PRIVATE)
      .createSignedUrl(row.file_path, 3600)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) setFailed(true);
        else setSignedUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [row.file_path, row.status]);

  const isPdf = row.file_path?.toLowerCase().endsWith(".pdf");

  if (!row.file_path) {
    const text = row.description ?? "";
    return (
      <div className={`admin-sub__text${expanded ? " is-open" : ""}`}>
        <p>{text}</p>
        {text.length > 400 ? (
          <button type="button" className="admin-sub__more" onClick={() => setExpanded((e) => !e)}>
            {expanded ? "Show less" : "Read the whole piece"}
          </button>
        ) : null}
      </div>
    );
  }
  if (failed) return <div className="admin-sub__missing">Couldn't load the file. It may have been moved or deleted.</div>;
  if (!url) return <div className="admin-sub__missing">Loading preview…</div>;
  if (isPdf) {
    return (
      <a className="admin-sub__pdf" href={url} target="_blank" rel="noreferrer">
        Open the PDF
      </a>
    );
  }
  if (row.media_type === "image") return <img className="admin-sub__media" src={url} alt={row.title} loading="lazy" />;
  if (row.media_type === "video") return <video className="admin-sub__media" src={url} controls preload="metadata" />;
  if (row.media_type === "audio") return <audio className="admin-sub__audio" src={url} controls preload="metadata" />;
  return null;
}

export default function MediaQueue() {
  const showToast = useToast();
  const [tab, setTab] = useState<Status>("pending");
  const [rows, setRows] = useState<MediaRow[]>([]);
  const [counts, setCounts] = useState<Record<Status, number | null>>({ pending: null, approved: null, rejected: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [declining, setDeclining] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState<MediaRow | null>(null);

  const load = useCallback(async (status: Status) => {
    setLoading(true);
    setError(null);
    const query = supabase
      .from("media_content")
      .select("id, title, description, media_type, file_path, submitter_name, submitter_email, status, rejection_reason, featured, display_order, created_at")
      .eq("status", status);
    const { data, error: err } =
      status === "approved"
        ? await query.order("featured", { ascending: false }).order("display_order", { ascending: true }).order("created_at", { ascending: false })
        : await query.order("created_at", { ascending: status === "pending" });
    if (err) setError(adminErrorMessage(err, "Couldn't load submissions."));
    else setRows((data ?? []) as MediaRow[]);
    setLoading(false);

    const tally = await Promise.all(
      TABS.map((t) => supabase.from("media_content").select("id", { count: "exact", head: true }).eq("status", t.key)),
    );
    setCounts({ pending: tally[0].count ?? 0, approved: tally[1].count ?? 0, rejected: tally[2].count ?? 0 });
  }, []);

  useEffect(() => {
    let active = true;
    // Deferred so the state updates happen in a callback, not during the effect.
    queueMicrotask(() => {
      if (active) void load(tab);
    });
    return () => {
      active = false;
    };
  }, [tab, load]);

  async function run(row: MediaRow, work: () => Promise<void>, done: string) {
    setBusyId(row.id);
    try {
      await work();
      showToast(done, "good");
      await load(tab);
    } catch (e) {
      showToast(adminErrorMessage(e, "That didn't work. Try again."), "bad");
    } finally {
      setBusyId(null);
    }
  }

  // Approve: copy the file from the private bucket into the public one, then publish.
  const approve = (row: MediaRow) =>
    run(row, async () => {
      if (row.file_path) await moveFile(row.file_path, PRIVATE, PUBLIC);
      const { error: err } = await supabase.from("media_content").update({ status: "approved", rejection_reason: null }).eq("id", row.id);
      if (err) throw err;
    }, `“${row.title}” is now on the Media page.`);

  const decline = (row: MediaRow) =>
    run(row, async () => {
      const { error: err } = await supabase
        .from("media_content")
        .update({ status: "rejected", rejection_reason: reason.trim() || null, featured: false })
        .eq("id", row.id);
      if (err) throw err;
      setDeclining(null);
      setReason("");
    }, `Declined “${row.title}”.`);

  // Unpublish: take it off the site and put the file back in the private bucket.
  const unpublish = (row: MediaRow) =>
    run(row, async () => {
      if (row.file_path) await moveFile(row.file_path, PUBLIC, PRIVATE);
      const { error: err } = await supabase.from("media_content").update({ status: "pending", featured: false }).eq("id", row.id);
      if (err) throw err;
    }, `“${row.title}” is back in Waiting.`);

  const reconsider = (row: MediaRow) =>
    run(row, async () => {
      const { error: err } = await supabase.from("media_content").update({ status: "pending", rejection_reason: null }).eq("id", row.id);
      if (err) throw err;
    }, `“${row.title}” is back in Waiting.`);

  const setFeatured = (row: MediaRow, featured: boolean) =>
    run(row, async () => {
      const { error: err } = await supabase.from("media_content").update({ featured }).eq("id", row.id);
      if (err) throw err;
    }, featured ? `“${row.title}” is featured.` : `“${row.title}” is no longer featured.`);

  const setOrder = (row: MediaRow, value: string) => {
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n) || n === (row.display_order ?? 0)) return;
    void run(row, async () => {
      const { error: err } = await supabase.from("media_content").update({ display_order: n }).eq("id", row.id);
      if (err) throw err;
    }, "Order saved.");
  };

  async function confirmDelete() {
    const row = deleting;
    if (!row) return;
    await run(row, async () => {
      if (row.file_path) await supabase.storage.from(row.status === "approved" ? PUBLIC : PRIVATE).remove([row.file_path]);
      const { error: err } = await supabase.from("media_content").delete().eq("id", row.id);
      if (err) throw err;
    }, `Deleted “${row.title}”.`);
    setDeleting(null);
  }

  const activeTab = TABS.find((t) => t.key === tab)!;

  return (
    <div className="admin-queue">
      <PageHeader
        title="Creative work"
        description="Everything sent in through “Share your creative work” on the Media page. Nothing is public until you approve it."
      />

      <div className="admin-toolbar">
        <div className="admin-pill-group" role="tablist" aria-label="Submission status">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`admin-pill${tab === t.key ? " admin-pill--active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              {counts[t.key] !== null ? <span className="admin-pill__n">{counts[t.key]}</span> : null}
            </button>
          ))}
        </div>
        {tab === "approved" ? <p className="admin-table__muted">Featured pieces show first, then by order (lowest first).</p> : null}
      </div>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <div className="admin-skeleton-rows">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="admin-skeleton-row" style={{ height: "8rem" }} />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="admin-empty">{activeTab.empty}</div>
      ) : (
        <ul className="admin-subs">
          {rows.map((row) => {
            const busy = busyId === row.id;
            return (
              <li key={row.id} className={`admin-sub admin-sub--${row.media_type}`}>
                <div className="admin-sub__preview">
                  <Preview row={row} />
                </div>

                <div className="admin-sub__body">
                  <div className="admin-sub__top">
                    <span className="admin-badge admin-badge--neutral">{TYPE_LABEL[row.media_type]}</span>
                    {row.featured ? <span className="admin-badge admin-badge--good">Featured</span> : null}
                    <span className="admin-table__muted">{fmtDate.format(new Date(row.created_at))}</span>
                  </div>
                  <h2 className="admin-sub__title">{row.title}</h2>
                  <p className="admin-sub__by">
                    by <strong>{row.submitter_name || "Anonymous"}</strong>
                    {row.submitter_email ? (
                      <>
                        {" "}· <a className="admin-link" href={`mailto:${row.submitter_email}?subject=${encodeURIComponent(`Your submission: ${row.title}`)}`}>{row.submitter_email}</a>
                      </>
                    ) : null}
                  </p>
                  {row.file_path && row.description ? <p className="admin-sub__desc">{row.description}</p> : null}
                  {row.status === "rejected" && row.rejection_reason ? (
                    <p className="admin-sub__reason">Reason: {row.rejection_reason}</p>
                  ) : null}

                  <div className="admin-sub__actions">
                    {row.status === "pending" ? (
                      declining === row.id ? (
                        <div className="admin-sub__decline">
                          <input
                            className="admin-input"
                            placeholder="Reason (optional, only you see this)"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            autoFocus
                          />
                          <button type="button" className="admin-button admin-button--bad" disabled={busy} onClick={() => decline(row)}>Decline</button>
                          <button type="button" className="admin-button admin-button--ghost" disabled={busy} onClick={() => { setDeclining(null); setReason(""); }}>Cancel</button>
                        </div>
                      ) : (
                        <>
                          <button type="button" className="admin-button admin-button--good" disabled={busy} onClick={() => approve(row)}>
                            {busy ? "Publishing…" : "Approve and publish"}
                          </button>
                          <button type="button" className="admin-button admin-button--ghost" disabled={busy} onClick={() => setDeclining(row.id)}>Decline…</button>
                        </>
                      )
                    ) : null}

                    {row.status === "approved" ? (
                      <>
                        <label className="admin-checkbox">
                          <input type="checkbox" checked={!!row.featured} disabled={busy} onChange={(e) => setFeatured(row, e.target.checked)} />
                          Featured
                        </label>
                        <label className="admin-sub__order">
                          Order
                          <input
                            className="admin-input admin-input--small"
                            type="number"
                            defaultValue={row.display_order ?? 0}
                            disabled={busy}
                            onBlur={(e) => setOrder(row, e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                          />
                        </label>
                        <button type="button" className="admin-button admin-button--ghost" disabled={busy} onClick={() => unpublish(row)}>Unpublish</button>
                      </>
                    ) : null}

                    {row.status === "rejected" ? (
                      <button type="button" className="admin-button admin-button--ghost" disabled={busy} onClick={() => reconsider(row)}>Move back to Waiting</button>
                    ) : null}

                    {row.status !== "pending" ? (
                      <button type="button" className="admin-button admin-button--bad" disabled={busy} onClick={() => setDeleting(row)}>Delete</button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete “${deleting?.title ?? ""}”?`}
        description="This removes the submission and its file for good. This can't be undone."
        confirmLabel="Delete"
        busy={deleting !== null && busyId === deleting.id}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
