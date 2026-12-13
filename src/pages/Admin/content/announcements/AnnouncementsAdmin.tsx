import { useCallback, useEffect, useMemo, useState } from "react";
import PageHeader from "../../components/PageHeader";
import ConfirmDialog from "../../components/ConfirmDialog";
import ImageUploader from "../../components/ImageUploader";
import { adminErrorMessage } from "../../lib/errors";
import { useToast } from "../../lib/useToast";
import NoticeCard from "../../../../components/notices/NoticeCard";
import "../../../../components/notices/notices.css";
import {
  ANNOUNCEMENT_BACKGROUNDS,
  ANNOUNCEMENT_LABELS,
  MAX_LIVE_NOTICES,
  announcementStatus,
  deleteAnnouncement,
  getAnnouncementPickers,
  listAnnouncements,
  reorderAnnouncements,
  saveAnnouncement,
  toNotice,
  type AnnouncementBackground,
  type AnnouncementInsert,
  type AnnouncementKind,
  type AnnouncementLabel,
  type AnnouncementRow,
  type AnnouncementStatus,
  type ChapterLite,
  type EventLite,
} from "../../../../lib/supabase/queries/announcements";
import { storageUrl } from "../../../../lib/supabase/storage";

const KINDS: { value: AnnouncementKind; label: string; hint: string }[] = [
  { value: "image_text", label: "Photo + words", hint: "A photo on top with a title, a short line and buttons. Best for events." },
  { value: "text", label: "Words only", hint: "A coloured card with big words. Best for chapter registration and quick heads-ups." },
  { value: "image", label: "Flyer only", hint: "Your finished flyer fills the card, with up to two buttons on top." },
];
const BG_LABEL: Record<AnnouncementBackground, string> = { purple: "Purple", magenta: "Magenta", cyan: "Cyan", ink: "Ink" };
const STATUS: Record<AnnouncementStatus, { label: string; tone: string }> = {
  live: { label: "Live", tone: "good" },
  scheduled: { label: "Scheduled", tone: "pending" },
  ended: { label: "Ended", tone: "neutral" },
  draft: { label: "Draft", tone: "neutral" },
};

type Form = {
  kind: AnnouncementKind;
  label: AnnouncementLabel;
  title: string;
  body: string;
  meta: string;
  image_path: string | null;
  image_alt: string;
  background: AnnouncementBackground;
  event_id: number | null;
  chapter_scope: "" | "all" | "selected";
  chapter_ids: number[];
  primary_label: string;
  primary_url: string;
  secondary_label: string;
  secondary_url: string;
  starts_at: string;
  ends_at: string;
};

/** <input type="datetime-local"> wants local time without a zone. */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

function emptyForm(): Form {
  return {
    kind: "image_text",
    label: "event",
    title: "",
    body: "",
    meta: "",
    image_path: null,
    image_alt: "",
    background: "purple",
    event_id: null,
    chapter_scope: "",
    chapter_ids: [],
    primary_label: "",
    primary_url: "",
    secondary_label: "",
    secondary_url: "",
    starts_at: toLocalInput(new Date().toISOString()),
    ends_at: "",
  };
}

function formFrom(row: AnnouncementRow): Form {
  return {
    kind: (row.kind as AnnouncementKind) ?? "image_text",
    label: (row.label as AnnouncementLabel) ?? "heads_up",
    title: row.title ?? "",
    body: row.body ?? "",
    meta: row.meta ?? "",
    image_path: row.image_path,
    image_alt: row.image_alt ?? "",
    background: (row.background as AnnouncementBackground) ?? "purple",
    event_id: row.event_id,
    chapter_scope: (row.chapter_scope as Form["chapter_scope"]) ?? "",
    chapter_ids: row.chapter_ids ?? [],
    primary_label: row.primary_label ?? "",
    primary_url: row.primary_url ?? "",
    secondary_label: row.secondary_label ?? "",
    secondary_url: row.secondary_url ?? "",
    starts_at: toLocalInput(row.starts_at),
    ends_at: toLocalInput(row.ends_at),
  };
}

function toValues(f: Form, published: boolean): AnnouncementInsert {
  const t = (s: string) => s.trim() || null;
  return {
    kind: f.kind,
    label: f.label,
    title: t(f.title),
    body: f.kind === "image" ? null : t(f.body),
    meta: f.kind === "image" ? null : t(f.meta),
    image_path: f.kind === "text" ? null : f.image_path,
    image_alt: t(f.image_alt),
    background: f.background,
    event_id: f.event_id,
    chapter_scope: f.chapter_scope || null,
    chapter_ids: f.chapter_scope === "selected" ? f.chapter_ids : [],
    primary_label: t(f.primary_label),
    primary_url: t(f.primary_url),
    secondary_label: t(f.secondary_label),
    secondary_url: t(f.secondary_url),
    starts_at: fromLocalInput(f.starts_at) ?? new Date().toISOString(),
    ends_at: fromLocalInput(f.ends_at),
    published,
  };
}

function problems(f: Form): string | null {
  if (f.kind !== "text" && !f.image_path) return f.kind === "image" ? "Upload the flyer." : "Upload a photo.";
  if (f.kind !== "image" && !f.title.trim()) return "Add a title.";
  if (f.kind === "image" && !f.image_alt.trim()) return "Type what the flyer says, so people using screen readers get it too.";
  if (!!f.primary_label.trim() !== !!f.primary_url.trim()) return "The first button needs both its words and a link.";
  if (!!f.secondary_label.trim() !== !!f.secondary_url.trim()) return "The second button needs both its words and a link.";
  if (f.ends_at && f.starts_at && new Date(f.ends_at) <= new Date(f.starts_at)) return "“Stop showing” must be after “Start showing”.";
  if (f.chapter_scope === "selected" && f.chapter_ids.length === 0) return "Pick at least one chapter, or choose “All chapters”.";
  return null;
}

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default function AnnouncementsAdmin() {
  const showToast = useToast();
  const [rows, setRows] = useState<AnnouncementRow[]>([]);
  const [events, setEvents] = useState<EventLite[]>([]);
  const [chapters, setChapters] = useState<ChapterLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<AnnouncementRow | null>(null);

  const load = useCallback(async () => {
    const [list, pick] = await Promise.all([listAnnouncements(), getAnnouncementPickers()]);
    if (list.error) setError(adminErrorMessage(list.error, "Couldn't load notices."));
    else {
      setError(null);
      setRows((list.data ?? []) as AnnouncementRow[]);
    }
    setEvents(pick.events);
    setChapters(pick.chapters);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const liveCount = useMemo(() => rows.filter((r) => announcementStatus(r) === "live").length, [rows]);

  async function run(key: string, work: () => Promise<void>, done?: string) {
    setBusy(key);
    try {
      await work();
      if (done) showToast(done, "good");
      await load();
    } catch (e) {
      showToast(adminErrorMessage(e, "That didn't work. Try again."), "bad");
    } finally {
      setBusy(null);
    }
  }

  const move = (row: AnnouncementRow, dir: -1 | 1) =>
    run(`move-${row.id}`, async () => {
      const ids = rows.map((r) => r.id);
      const i = ids.indexOf(row.id);
      const j = i + dir;
      if (j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      const { error: err } = await reorderAnnouncements(ids);
      if (err) throw err;
    });

  const toggle = (row: AnnouncementRow) =>
    run(`pub-${row.id}`, async () => {
      const { error: err } = await saveAnnouncement(row.id, { published: !row.published });
      if (err) throw err;
    }, row.published ? "Taken down. It's a draft now." : "Published.");

  const remove = (row: AnnouncementRow) =>
    run("delete", async () => {
      const { error: err } = await deleteAnnouncement(row.id);
      if (err) throw err;
      setConfirm(null);
      if (editing === row.id) setEditing(null);
    }, "Deleted.");

  const editingRow = typeof editing === "number" ? rows.find((r) => r.id === editing) ?? null : null;

  return (
    <div>
      <PageHeader
        title="Notices"
        description={`Pop-up notices for events, chapter registration and quick heads-ups. On a fresh visit they rise into the corner of every page (a sheet from the bottom on phones). Up to ${MAX_LIVE_NOTICES} show at once, in the order below.`}
        actions={
          <button type="button" className="admin-button admin-button--primary admin-button--inline" onClick={() => setEditing("new")}>
            New notice
          </button>
        }
      />

      {error && <div className="admin-alert admin-alert--error">{error}</div>}
      {liveCount > MAX_LIVE_NOTICES ? (
        <div className="admin-alert">
          {liveCount} notices are live, but visitors only see the first {MAX_LIVE_NOTICES}. Move the important ones up, or end some.
        </div>
      ) : null}

      {editing !== null ? (
        <NoticeEditor
          key={editing}
          row={editingRow}
          events={events}
          chapters={chapters}
          nextSort={rows.length ? Math.max(...rows.map((r) => r.sort_order)) + 1 : 0}
          onClose={() => setEditing(null)}
          onSaved={async (msg) => {
            showToast(msg, "good");
            setEditing(null);
            await load();
          }}
        />
      ) : null}

      {loading ? (
        <div className="admin-skeleton-rows"><div className="admin-skeleton-row" style={{ height: "6rem" }} /></div>
      ) : rows.length === 0 && editing === null ? (
        <div className="admin-empty">No notices yet. Choose “New notice” to post the first one.</div>
      ) : (
        <ol className="admin-nt-list">
          {rows.map((row, i) => {
            const st = STATUS[announcementStatus(row)];
            const thumb = storageUrl("general-media", row.image_path);
            return (
              <li key={row.id} className={`admin-nt-row${editing === row.id ? " is-on" : ""}`}>
                <span className={`admin-nt-thumb${row.kind === "text" ? ` nd-bg--${row.background}` : ""}`}>
                  {thumb && row.kind !== "text" ? <img src={thumb} alt="" /> : <span>{(row.title ?? "N").slice(0, 1)}</span>}
                </span>
                <span className="admin-nt-main">
                  <strong>{row.title || row.image_alt || "Flyer"}</strong>
                  <span className="admin-table__muted">
                    {ANNOUNCEMENT_LABELS[(row.label as AnnouncementLabel) ?? "heads_up"]} · {KINDS.find((k) => k.value === row.kind)?.label}
                    {" · "}
                    {row.ends_at ? `${fmt(row.starts_at)} – ${fmt(row.ends_at)}` : `from ${fmt(row.starts_at)}`}
                  </span>
                </span>
                <span className={`admin-badge admin-badge--${st.tone}`}>{st.label}</span>
                <span className="admin-nt-actions">
                  <button type="button" className="admin-button admin-button--ghost" onClick={() => move(row, -1)} disabled={i === 0 || !!busy} aria-label="Move up">↑</button>
                  <button type="button" className="admin-button admin-button--ghost" onClick={() => move(row, 1)} disabled={i === rows.length - 1 || !!busy} aria-label="Move down">↓</button>
                  <button type="button" className="admin-button admin-button--ghost" onClick={() => setEditing(row.id)}>Edit</button>
                  <button type="button" className="admin-button admin-button--ghost" onClick={() => toggle(row)} disabled={!!busy}>
                    {row.published ? "Unpublish" : "Publish"}
                  </button>
                  <button type="button" className="admin-button admin-button--bad" onClick={() => setConfirm(row)} disabled={!!busy} aria-label="Delete">✕</button>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title="Delete this notice?"
        description="It disappears from the site straight away. This can't be undone."
        confirmLabel="Delete"
        busy={busy === "delete"}
        onConfirm={() => confirm && remove(confirm)}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ editor */

function NoticeEditor({ row, events, chapters, nextSort, onClose, onSaved }: {
  row: AnnouncementRow | null;
  events: EventLite[];
  chapters: ChapterLite[];
  nextSort: number;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const showToast = useToast();
  const [f, setF] = useState<Form>(() => (row ? formFrom(row) : emptyForm()));
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((cur) => ({ ...cur, [k]: v }));

  const eventMap = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const preview = useMemo(() => {
    const values = toValues(f, true);
    const fake = { ...values, id: row?.id ?? 0, created_at: "", updated_at: "", sort_order: 0 } as AnnouncementRow;
    return toNotice(fake, eventMap, chapters);
  }, [f, row, eventMap, chapters]);

  const pickEvent = (id: number | null) => {
    const ev = id ? eventMap.get(id) : null;
    setF((cur) => {
      const next = { ...cur, event_id: id };
      if (ev) {
        if (!cur.title.trim()) next.title = ev.title;
        if (!cur.meta.trim()) {
          const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(ev.start_date));
          next.meta = [when, ev.location].filter(Boolean).join(" · ");
        }
        if (!cur.ends_at) next.ends_at = toLocalInput(ev.end_date ?? ev.start_date);
      }
      return next;
    });
  };

  async function save(published: boolean) {
    const problem = problems(f);
    if (problem) return showToast(problem, "bad");
    setSaving(true);
    const values = toValues(f, published);
    if (!row) values.sort_order = nextSort;
    const { error } = await saveAnnouncement(row?.id ?? null, values);
    setSaving(false);
    if (error) return showToast(adminErrorMessage(error, "Couldn't save the notice."), "bad");
    const st = announcementStatus({ published, starts_at: values.starts_at ?? new Date().toISOString(), ends_at: values.ends_at ?? null });
    await onSaved(
      !published ? "Saved as a draft." : st === "scheduled" ? "Scheduled. It goes live at the start time." : "Published. Visitors see it on their next visit.",
    );
  }

  const toggleChapter = (id: number) =>
    set("chapter_ids", f.chapter_ids.includes(id) ? f.chapter_ids.filter((c) => c !== id) : [...f.chapter_ids, id]);

  return (
    <section className="admin-panel admin-nt-editor" aria-labelledby="nt-edit">
      <div className="admin-panel__head">
        <div>
          <h2 id="nt-edit">{row ? "Edit notice" : "New notice"}</h2>
          <p>The preview on the right is exactly how it looks on the site.</p>
        </div>
        <button type="button" className="admin-button admin-button--ghost" onClick={onClose}>Cancel</button>
      </div>

      <div className="admin-nt-grid">
        <div className="admin-nt-form">
          <fieldset className="admin-nt-set">
            <legend className="admin-form-field__label">Type</legend>
            <div className="admin-pill-group" role="radiogroup" aria-label="Type">
              {KINDS.map((k) => (
                <button key={k.value} type="button" role="radio" aria-checked={f.kind === k.value} className={`admin-pill${f.kind === k.value ? " admin-pill--active" : ""}`} onClick={() => set("kind", k.value)}>
                  {k.label}
                </button>
              ))}
            </div>
            <p className="admin-table__muted">{KINDS.find((k) => k.value === f.kind)?.hint}</p>
          </fieldset>

          <fieldset className="admin-nt-set">
            <legend className="admin-form-field__label">Tag</legend>
            <div className="admin-pill-group" role="radiogroup" aria-label="Tag">
              {(Object.keys(ANNOUNCEMENT_LABELS) as AnnouncementLabel[]).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={f.label === l} className={`admin-pill${f.label === l ? " admin-pill--active" : ""}`} onClick={() => set("label", l)}>
                  {ANNOUNCEMENT_LABELS[l]}
                </button>
              ))}
            </div>
          </fieldset>

          {f.kind !== "text" ? (
            <div className="admin-form-field">
              <span className="admin-form-field__label">{f.kind === "image" ? "Flyer" : "Photo"}</span>
              <ImageUploader bucket="general-media" folder="notices" value={f.image_path} onChange={(p) => set("image_path", p)} />
              <span className="admin-table__muted">{f.kind === "image" ? "Portrait (4:5) or square flyers fit best." : "A wide photo (16:9) fits best."}</span>
            </div>
          ) : null}

          {f.kind === "image" ? (
            <label className="admin-form-field">
              <span className="admin-form-field__label">What the flyer says</span>
              <textarea className="admin-input" rows={2} value={f.image_alt} onChange={(e) => set("image_alt", e.target.value)} placeholder="Exhale. 6 March, Accra. Music, testimonies and a talk on mental health." />
            </label>
          ) : null}

          {f.kind !== "image" ? (
            <>
              <label className="admin-form-field">
                <span className="admin-form-field__label">Title</span>
                <input className="admin-input" maxLength={120} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={f.label === "chapters" ? "Chapter registration is open" : "Rekindle 2027"} />
              </label>
              <label className="admin-form-field">
                <span className="admin-form-field__label">Short text <span className="admin-table__muted">(optional)</span></span>
                <textarea className="admin-input" rows={3} maxLength={280} value={f.body} onChange={(e) => set("body", e.target.value)} />
              </label>
              <label className="admin-form-field">
                <span className="admin-form-field__label">Small line <span className="admin-table__muted">(optional, e.g. date and place)</span></span>
                <input className="admin-input" maxLength={120} value={f.meta} onChange={(e) => set("meta", e.target.value)} placeholder="24 January · Accra" />
              </label>
            </>
          ) : null}

          {f.kind === "text" ? (
            <fieldset className="admin-nt-set">
              <legend className="admin-form-field__label">Colour</legend>
              <div className="admin-pill-group" role="radiogroup" aria-label="Colour">
                {ANNOUNCEMENT_BACKGROUNDS.map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={f.background === c} className={`admin-pill${f.background === c ? " admin-pill--active" : ""}`} onClick={() => set("background", c)}>
                    <span className={`admin-swatch nd-bg--${c}`} /> {BG_LABEL[c]}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <label className="admin-form-field">
            <span className="admin-form-field__label">Link to an event <span className="admin-table__muted">(optional: adds a live countdown and a “See event” button)</span></span>
            <select className="admin-input" value={f.event_id ?? ""} onChange={(e) => pickEvent(e.target.value ? Number(e.target.value) : null)}>
              <option value="">No event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} · {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(ev.start_date))}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="admin-nt-set">
            <legend className="admin-form-field__label">Chapters <span className="admin-table__muted">(optional: shows chapter buttons)</span></legend>
            <div className="admin-pill-group" role="radiogroup" aria-label="Chapters">
              {([["", "None"], ["all", "All chapters"], ["selected", "Some chapters"]] as const).map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={f.chapter_scope === v} className={`admin-pill${f.chapter_scope === v ? " admin-pill--active" : ""}`} onClick={() => set("chapter_scope", v)}>
                  {l}
                </button>
              ))}
            </div>
            {f.chapter_scope === "selected" ? (
              <div className="admin-nt-chapters">
                {chapters.length === 0 ? <span className="admin-table__muted">No active chapters found.</span> : null}
                {chapters.map((c) => (
                  <label key={c.id} className="admin-checkbox">
                    <input type="checkbox" checked={f.chapter_ids.includes(c.id)} onChange={() => toggleChapter(c.id)} />
                    {c.name}
                  </label>
                ))}
              </div>
            ) : null}
          </fieldset>

          <div className="admin-nt-buttons">
            <span className="admin-form-field__label">Buttons <span className="admin-table__muted">(optional; a link can be a page like /volunteer or a full web address)</span></span>
            <div className="admin-nt-pair">
              <input className="admin-input" maxLength={40} value={f.primary_label} onChange={(e) => set("primary_label", e.target.value)} placeholder="Register" aria-label="First button words" />
              <input className="admin-input" value={f.primary_url} onChange={(e) => set("primary_url", e.target.value)} placeholder="https://forms.gle/… or /events/rekindle" aria-label="First button link" />
            </div>
            <div className="admin-nt-pair">
              <input className="admin-input" maxLength={40} value={f.secondary_label} onChange={(e) => set("secondary_label", e.target.value)} placeholder="Details" aria-label="Second button words" />
              <input className="admin-input" value={f.secondary_url} onChange={(e) => set("secondary_url", e.target.value)} placeholder="/events" aria-label="Second button link" />
            </div>
          </div>

          <div className="admin-nt-pair">
            <label className="admin-form-field">
              <span className="admin-form-field__label">Start showing</span>
              <input className="admin-input" type="datetime-local" value={f.starts_at} onChange={(e) => set("starts_at", e.target.value)} />
            </label>
            <label className="admin-form-field">
              <span className="admin-form-field__label">Stop showing <span className="admin-table__muted">(optional)</span></span>
              <input className="admin-input" type="datetime-local" value={f.ends_at} onChange={(e) => set("ends_at", e.target.value)} />
            </label>
          </div>

          <div className="admin-nt-save">
            <button type="button" className="admin-button admin-button--primary admin-button--inline" onClick={() => save(true)} disabled={saving}>
              {saving ? "Saving…" : "Publish"}
            </button>
            <button type="button" className="admin-button admin-button--ghost" onClick={() => save(false)} disabled={saving}>
              Save as draft
            </button>
          </div>
        </div>

        <div className="admin-nt-preview" aria-label="Preview">
          <span className="admin-form-field__label">Preview</span>
          <div className="admin-nt-stage">
            {preview ? (
              <NoticeCard notice={preview} still />
            ) : (
              <p className="admin-table__muted">{f.kind === "text" ? "Add a title to see the preview." : "Upload a picture to see the preview."}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
