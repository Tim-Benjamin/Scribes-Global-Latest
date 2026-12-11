import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import { useAdminAuth } from "../../lib/useAdminAuth";
import { useToast } from "../../lib/useToast";
import { getYouTubeId, getYouTubeThumbnail } from "../../../../lib/supabase/youtube";
import PageHeader from "../../components/PageHeader";
import FormField from "../../components/FormField";
import ConfirmDialog from "../../components/ConfirmDialog";
import type { Database } from "../../../../lib/supabase/database.types";
import { adminErrorMessage } from "../../lib/errors";

type VideoStatus = Database["public"]["Enums"]["active_status"];

type FormState = {
  title: string;
  youtubeUrl: string;
  description: string;
  rowTitle: string;
  sortOrder: string;
  videoDate: string;
  status: VideoStatus;
};

const EMPTY: FormState = {
  title: "",
  youtubeUrl: "",
  description: "",
  rowTitle: "",
  sortOrder: "0",
  videoDate: "",
  status: "active",
};

export default function VideoForm() {
  const { id } = useParams();
  const isNew = id === "new" || !id;
  const navigate = useNavigate();
  const { profile } = useAdminAuth();
  const showToast = useToast();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("homepage_videos")
        .select("title, youtube_url, description, row_title, sort_order, video_date, status")
        .eq("id", Number(id))
        .maybeSingle();
      if (cancelled) return;
      if (err || !data) {
        setError(err?.message ?? "This video could not be found.");
        setLoading(false);
        return;
      }
      setForm({
        title: data.title,
        youtubeUrl: data.youtube_url,
        description: data.description ?? "",
        rowTitle: data.row_title ?? "",
        sortOrder: data.sort_order != null ? String(data.sort_order) : "0",
        videoDate: data.video_date ?? "",
        status: data.status ?? "active",
      });
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;

    if (!getYouTubeId(form.youtubeUrl)) {
      setError("Enter a valid YouTube URL or video ID.");
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      title: form.title.trim(),
      youtube_url: form.youtubeUrl.trim(),
      description: form.description.trim() || null,
      row_title: form.rowTitle.trim() || null,
      sort_order: form.sortOrder.trim() ? Number(form.sortOrder) : 0,
      video_date: form.videoDate || null,
      status: form.status,
    };

    try {
      if (isNew) {
        const { data, error: err } = await supabase
          .from("homepage_videos")
          .insert({ ...payload, created_by: profile.id })
          .select("id")
          .single();
        if (err) throw err;
        showToast("Video added.", "good");
        navigate(`/admin/videos/${data.id}`, { replace: true });
      } else {
        const { error: err } = await supabase.from("homepage_videos").update(payload).eq("id", Number(id));
        if (err) throw err;
        showToast("Video saved.", "good");
      }
    } catch (e) {
      setError(adminErrorMessage(e, "Could not save this video."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    const { error: err } = await supabase.from("homepage_videos").delete().eq("id", Number(id));
    setDeleting(false);
    if (err) {
      showToast(err.message, "bad");
      return;
    }
    showToast("Video deleted.", "neutral");
    navigate("/admin/videos");
  }

  if (loading) return <div className="admin-loading">Loading…</div>;

  const thumbnail = getYouTubeThumbnail(form.youtubeUrl);

  return (
    <div>
      <PageHeader
        title={isNew ? "New video" : form.title || "Edit video"}
        description={isNew ? "Add a video to a homepage video row." : "Homepage video"}
        actions={
          !isNew && (
            <button
              type="button"
              className="admin-button admin-button--ghost"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          )
        }
      />

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <form className="admin-content-form" onSubmit={handleSubmit}>
        <div className="admin-content-form__main">
          <FormField label="Title" required>
            <input
              className="admin-input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
          </FormField>

          <FormField label="YouTube URL" required hint="Any YouTube link (watch, youtu.be, shorts) or a bare video ID.">
            <input
              className="admin-input"
              value={form.youtubeUrl}
              onChange={(e) => setForm((f) => ({ ...f, youtubeUrl: e.target.value }))}
              placeholder="https://www.youtube.com/watch?v=…"
              required
            />
          </FormField>

          {thumbnail && (
            <div className="admin-video-preview">
              <img src={thumbnail} alt="" />
            </div>
          )}

          <FormField label="Description">
            <textarea
              className="admin-textarea"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </FormField>
        </div>

        <aside className="admin-content-form__side">
          <div className="admin-publish-panel">
            <h2>Placement</h2>

            <FormField label="Status">
              <select
                className="admin-input"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as VideoStatus }))}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </FormField>

            <FormField label="Row" hint="Videos sharing a row title are grouped together on the homepage.">
              <input
                className="admin-input"
                value={form.rowTitle}
                onChange={(e) => setForm((f) => ({ ...f, rowTitle: e.target.value }))}
                placeholder="e.g. Worship Highlights"
              />
            </FormField>

            <FormField label="Order in row">
              <input
                className="admin-input"
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
              />
            </FormField>

            <FormField label="Video date">
              <input
                className="admin-input"
                type="date"
                value={form.videoDate}
                onChange={(e) => setForm((f) => ({ ...f, videoDate: e.target.value }))}
              />
            </FormField>
          </div>

          <button type="submit" className="admin-button admin-button--primary" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Add video" : "Save changes"}
          </button>
        </aside>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this video?"
        description="This removes it from the homepage. This can't be undone."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
