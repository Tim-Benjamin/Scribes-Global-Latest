import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import { slugify } from "../../lib/slug";
import { useToast } from "../../lib/useToast";
import { publicUrl, removePublicFile, uploadPublicFile } from "../../lib/storage";
import PageHeader from "../../components/PageHeader";
import FormField from "../../components/FormField";
import ImageUploader from "../../components/ImageUploader";
import ConfirmDialog from "../../components/ConfirmDialog";
import { getYouTubeId, getYouTubeThumbnail } from "../../../../lib/supabase/youtube";
import type { Database } from "../../../../lib/supabase/database.types";
import { adminErrorMessage } from "../../lib/errors";

type ActiveStatus = Database["public"]["Enums"]["active_status"];
type MediaRow = Database["public"]["Tables"]["ministry_media"]["Row"];
type Theme = "purple" | "cyan" | "magenta";

const BUCKET = "ministry-media" as const;

type FormState = {
  name: string;
  slug: string;
  slugTouched: boolean;
  shortName: string;
  discipline: string;
  tagline: string;
  description: string;
  story: string;
  image: string | null;
  heroVideo: string | null;
  theme: Theme;
  foundedOn: string;
  sortOrder: string;
  status: ActiveStatus;
};

const EMPTY: FormState = {
  name: "",
  slug: "",
  slugTouched: false,
  shortName: "",
  discipline: "",
  tagline: "",
  description: "",
  story: "",
  image: null,
  heroVideo: null,
  theme: "purple",
  foundedOn: "",
  sortOrder: "0",
  status: "active",
};

const THEMES: { value: Theme; label: string; swatch: string }[] = [
  { value: "purple", label: "Purple", swatch: "#4e0d85" },
  { value: "cyan", label: "Cyan", swatch: "#1ebcf9" },
  { value: "magenta", label: "Magenta", swatch: "#c538bf" },
];

const isOurFile = (url: string) => !/^https?:\/\//i.test(url) && !url.startsWith("/");

export default function MinistryForm() {
  const { id } = useParams();
  const isNew = id === "new" || !id;
  const navigate = useNavigate();
  const showToast = useToast();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [media, setMedia] = useState<MediaRow[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    async function load() {
      const { data, error: err } = await supabase
        .from("ministries")
        .select("*, ministry_media(*)")
        .eq("id", Number(id))
        .order("sort_order", { referencedTable: "ministry_media" })
        .maybeSingle();
      if (cancelled) return;
      if (err || !data) {
        setError(err?.message ?? "This ministry could not be found.");
        setLoading(false);
        return;
      }
      setForm({
        name: data.ministry_name,
        slug: data.slug,
        slugTouched: true,
        shortName: data.short_name ?? "",
        discipline: data.discipline ?? "",
        tagline: data.tagline ?? "",
        description: data.description ?? "",
        story: data.story ?? "",
        image: data.image,
        heroVideo: data.hero_video_url,
        theme: (["purple", "cyan", "magenta"].includes(data.theme) ? data.theme : "purple") as Theme,
        foundedOn: data.founded_on ?? "",
        sortOrder: String(data.sort_order ?? 0),
        status: data.status,
      });
      setMedia((data.ministry_media as MediaRow[]) ?? []);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  function updateName(name: string) {
    setForm((f) => ({ ...f, name, slug: f.slugTouched ? f.slug : slugify(name) }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      ministry_name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      short_name: form.shortName.trim() || null,
      discipline: form.discipline.trim() || null,
      tagline: form.tagline.trim() || null,
      description: form.description.trim() || null,
      story: form.story.trim() || null,
      image: form.image,
      hero_video_url: form.heroVideo,
      theme: form.theme,
      founded_on: form.foundedOn || null,
      sort_order: Number(form.sortOrder) || 0,
      status: form.status,
    };

    try {
      if (isNew) {
        const { data, error: err } = await supabase.from("ministries").insert(payload).select("id").single();
        if (err) throw err;
        showToast("Ministry created. You can now add gallery items.", "good");
        navigate(`/admin/ministries/${data.id}`, { replace: true });
      } else {
        const { error: err } = await supabase.from("ministries").update(payload).eq("id", Number(id));
        if (err) throw err;
        showToast("Ministry saved.", "good");
      }
    } catch (e) {
      const message = adminErrorMessage(e, "Could not save this ministry.");
      setError(message.includes("ministries_slug_key") ? "Another ministry already uses this slug." : message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    const files = media.filter((m) => m.kind !== "youtube" && isOurFile(m.url)).map((m) => m.url);
    const { error: err } = await supabase.from("ministries").delete().eq("id", Number(id));
    setDeleting(false);
    if (err) {
      showToast(err.message, "bad");
      return;
    }
    if (files.length) await supabase.storage.from(BUCKET).remove(files);
    showToast("Ministry deleted.", "neutral");
    navigate("/admin/ministries");
  }

  if (loading) return <div className="admin-loading">Loading…</div>;

  return (
    <div>
      <PageHeader
        title={isNew ? "New ministry" : form.name || "Edit ministry"}
        description={isNew ? "Add a ministry. It gets its own page on the site." : `/ministries/${form.slug}`}
        actions={
          !isNew && (
            <>
              <a
                href={`/ministries/${form.slug}`}
                target="_blank"
                rel="noreferrer"
                className="admin-button admin-button--ghost admin-button--inline"
              >
                View page
              </a>
              <button type="button" className="admin-button admin-button--ghost" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            </>
          )
        }
      />

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <form className="admin-content-form" onSubmit={handleSubmit}>
        <div className="admin-content-form__main">
          <FormField label="Name" required hint='The full name, e.g. "Scribes Poetry". Each word gets its own line in the page title.'>
            <input className="admin-input" value={form.name} onChange={(e) => updateName(e.target.value)} required />
          </FormField>

          <FormField label="Slug" hint="Used in the page address. Changing it breaks links people already shared.">
            <input
              className="admin-input"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value), slugTouched: true }))}
            />
          </FormField>

          <div className="admin-field-row">
            <FormField label="Short name" hint='e.g. "Poetry"'>
              <input
                className="admin-input"
                value={form.shortName}
                onChange={(e) => setForm((f) => ({ ...f, shortName: e.target.value }))}
              />
            </FormField>
            <FormField label="Discipline" hint='e.g. "Spoken Word / Poetry"'>
              <input
                className="admin-input"
                value={form.discipline}
                onChange={(e) => setForm((f) => ({ ...f, discipline: e.target.value }))}
              />
            </FormField>
          </div>

          <FormField label="Tagline" hint="One line under the title on the ministry page.">
            <input
              className="admin-input"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            />
          </FormField>

          <FormField label="Summary" hint="Two or three sentences. Also used on the About and Ministries pages.">
            <textarea
              className="admin-textarea"
              rows={4}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </FormField>

          <FormField label="Full story" hint="Shown on the ministry page. Leave a blank line between paragraphs.">
            <textarea
              className="admin-textarea admin-textarea--large"
              rows={12}
              value={form.story}
              onChange={(e) => setForm((f) => ({ ...f, story: e.target.value }))}
            />
          </FormField>

          <FormField label="Cover image" hint="Fills the top of the ministry page and its card elsewhere on the site.">
            <ImageUploader
              bucket={BUCKET}
              folder={form.slug || "ministry"}
              value={form.image}
              onChange={(path) => setForm((f) => ({ ...f, image: path }))}
            />
          </FormField>

          <FormField label="Hero video (optional)" hint="A short, silent loop that plays behind the title. The cover image shows while it loads.">
            <ImageUploader
              kind="video"
              bucket={BUCKET}
              folder={`${form.slug || "ministry"}/video`}
              value={form.heroVideo}
              onChange={(path) => setForm((f) => ({ ...f, heroVideo: path }))}
            />
          </FormField>

          <div className="admin-form-field">
            <span className="admin-form-field__label">Gallery</span>
            {isNew ? (
              <p className="admin-form-field__hint">Create the ministry first, then add photos, videos and YouTube links here.</p>
            ) : (
              <MinistryMediaManager ministryId={Number(id)} folder={form.slug || "ministry"} media={media} onChange={setMedia} />
            )}
          </div>
        </div>

        <aside className="admin-content-form__side">
          <div className="admin-publish-panel">
            <h2>Visibility</h2>
            <FormField label="Status">
              <select
                className="admin-input"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ActiveStatus }))}
              >
                <option value="active">Active (visible on the site)</option>
                <option value="inactive">Inactive (hidden)</option>
              </select>
            </FormField>

            <FormField label="Display order" hint="Lower numbers appear first.">
              <input
                className="admin-input"
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
              />
            </FormField>

            <hr className="admin-publish-panel__divider" />
            <h2>Look</h2>

            <div className="admin-form-field">
              <span className="admin-form-field__label">Colour</span>
              <div className="admin-pill-group">
                {THEMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    className={"admin-pill admin-swatch-pill" + (form.theme === t.value ? " admin-pill--active" : "")}
                    onClick={() => setForm((f) => ({ ...f, theme: t.value }))}
                  >
                    <span className="admin-swatch" style={{ background: t.swatch }} aria-hidden="true" />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <FormField label="Founded">
              <input
                className="admin-input"
                type="date"
                value={form.foundedOn}
                onChange={(e) => setForm((f) => ({ ...f, foundedOn: e.target.value }))}
              />
            </FormField>
          </div>

          <button type="submit" className="admin-button admin-button--primary" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Create ministry" : "Save changes"}
          </button>
        </aside>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this ministry?"
        description="This permanently removes the ministry, its page and its whole gallery, including uploaded files."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

/**
 * Gallery items are saved immediately (no "Save changes" needed): upload
 * photos or videos, paste YouTube links, caption, reorder, remove.
 */
function MinistryMediaManager({
  ministryId,
  folder,
  media,
  onChange,
}: {
  ministryId: number;
  folder: string;
  media: MediaRow[];
  onChange: (rows: MediaRow[]) => void;
}) {
  const showToast = useToast();
  const imagesRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [youtube, setYoutube] = useState("");

  const nextOrder = useCallback(
    () => (media.length ? Math.max(...media.map((m) => m.sort_order)) + 1 : 0),
    [media],
  );

  async function insertItems(items: { kind: MediaRow["kind"]; url: string; caption?: string | null }[]) {
    const start = nextOrder();
    const { data, error } = await supabase
      .from("ministry_media")
      .insert(items.map((it, i) => ({ ministry_id: ministryId, kind: it.kind, url: it.url, caption: it.caption ?? null, sort_order: start + i })))
      .select("*");
    if (error) throw error;
    onChange([...media, ...(data ?? [])]);
  }

  async function uploadFiles(files: FileList, kind: "image" | "video") {
    setBusy(kind === "image" ? "Uploading photos…" : "Uploading video…");
    try {
      const paths: string[] = [];
      for (const file of Array.from(files)) {
        paths.push(await uploadPublicFile(BUCKET, `${folder}/gallery`, file));
      }
      await insertItems(paths.map((url) => ({ kind, url })));
      showToast(kind === "image" ? "Photos added." : "Video added.", "good");
    } catch (e) {
      showToast(adminErrorMessage(e, "Upload failed."), "bad");
    } finally {
      setBusy(null);
    }
  }

  // Not a <form>: this sits inside the ministry form, and forms can't nest.
  async function addYouTube() {
    if (!getYouTubeId(youtube)) {
      showToast("That doesn't look like a YouTube link.", "bad");
      return;
    }
    setBusy("Adding video…");
    try {
      await insertItems([{ kind: "youtube", url: youtube.trim() }]);
      setYoutube("");
      showToast("YouTube video added.", "good");
    } catch (err) {
      showToast(adminErrorMessage(err, "Could not add the video."), "bad");
    } finally {
      setBusy(null);
    }
  }

  async function saveCaption(item: MediaRow, caption: string) {
    const value = caption.trim() || null;
    if (value === item.caption) return;
    const { error } = await supabase.from("ministry_media").update({ caption: value }).eq("id", item.id);
    if (error) {
      showToast(error.message, "bad");
      return;
    }
    onChange(media.map((m) => (m.id === item.id ? { ...m, caption: value } : m)));
  }

  async function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= media.length) return;
    const next = [...media];
    [next[index], next[target]] = [next[target], next[index]];
    const renumbered = next.map((m, i) => ({ ...m, sort_order: i }));
    onChange(renumbered);
    const changed = renumbered.filter((m, i) => m.sort_order !== media[i]?.sort_order || m.id !== media[i]?.id);
    const results = await Promise.all(
      changed.map((m) => supabase.from("ministry_media").update({ sort_order: m.sort_order }).eq("id", m.id)),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) showToast(failed.error.message, "bad");
  }

  async function remove(item: MediaRow) {
    const { error } = await supabase.from("ministry_media").delete().eq("id", item.id);
    if (error) {
      showToast(error.message, "bad");
      return;
    }
    if (item.kind !== "youtube" && isOurFile(item.url)) await removePublicFile(BUCKET, item.url);
    onChange(media.filter((m) => m.id !== item.id));
  }

  return (
    <div className="admin-mm">
      {media.length ? (
        <ul className="admin-mm__list">
          {media.map((item, i) => (
            <li key={item.id} className="admin-mm__item">
              <div className="admin-mm__thumb">
                {item.kind === "image" && <img src={publicUrl(BUCKET, item.url)} alt="" />}
                {item.kind === "video" && <video src={publicUrl(BUCKET, item.url)} muted preload="metadata" />}
                {item.kind === "youtube" && <img src={getYouTubeThumbnail(item.url) ?? ""} alt="" />}
                <span className="admin-mm__kind">{item.kind === "youtube" ? "YouTube" : item.kind}</span>
              </div>
              <input
                className="admin-input admin-mm__caption"
                placeholder="Caption (optional)"
                defaultValue={item.caption ?? ""}
                onBlur={(e) => saveCaption(item, e.target.value)}
              />
              <div className="admin-mm__actions">
                <button type="button" className="admin-button admin-button--ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                <button type="button" className="admin-button admin-button--ghost" onClick={() => move(i, 1)} disabled={i === media.length - 1} aria-label="Move down">↓</button>
                <button type="button" className="admin-button admin-button--ghost" onClick={() => remove(item)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-form-field__hint">No gallery items yet.</p>
      )}

      <div className="admin-mm__add">
        <button type="button" className="admin-button admin-button--ghost admin-button--inline" disabled={!!busy} onClick={() => imagesRef.current?.click()}>
          + Photos
        </button>
        <button type="button" className="admin-button admin-button--ghost admin-button--inline" disabled={!!busy} onClick={() => videoRef.current?.click()}>
          + Video file
        </button>
        {busy && <span className="admin-form-field__hint">{busy}</span>}
      </div>

      <div className="admin-mm__yt">
        <input
          className="admin-input"
          placeholder="Paste a YouTube link…"
          value={youtube}
          onChange={(e) => setYoutube(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void addYouTube();
            }
          }}
        />
        <button type="button" className="admin-button admin-button--primary admin-button--inline" disabled={!!busy || !youtube.trim()} onClick={() => void addYouTube()}>
          Add
        </button>
      </div>

      <input
        ref={imagesRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) uploadFiles(e.target.files, "image");
          e.target.value = "";
        }}
      />
      <input
        ref={videoRef}
        type="file"
        accept="video/mp4,video/webm"
        hidden
        onChange={(e) => {
          if (e.target.files?.length) uploadFiles(e.target.files, "video");
          e.target.value = "";
        }}
      />
    </div>
  );
}
