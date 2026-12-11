import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../../../lib/supabase/client";
import { storageUrl } from "../../../../lib/supabase/storage";
import {
  MOMENT_BACKGROUNDS,
  type MomentBackground,
  type MomentGroupRow,
  type MomentItemRow,
} from "../../../../lib/supabase/queries/moments";
import PageHeader from "../../components/PageHeader";
import ConfirmDialog from "../../components/ConfirmDialog";
import { uploadPublicFile, removePublicFile } from "../../lib/storage";
import { adminErrorMessage } from "../../lib/errors";
import { useToast } from "../../lib/useToast";

type Group = MomentGroupRow & { moment_items: MomentItemRow[] };

const DAY = 86_400_000;
const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7];
const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_VIDEO = 50 * 1024 * 1024;
const BG_LABEL: Record<MomentBackground, string> = { purple: "Purple", magenta: "Magenta", cyan: "Cyan", ink: "Ink" };

const daysOf = (g: MomentGroupRow) =>
  Math.min(7, Math.max(1, Math.round((new Date(g.expires_at).getTime() - new Date(g.created_at).getTime()) / DAY)));

function statusOf(g: MomentGroupRow, now: number) {
  if (g.pinned) return { tone: "good", label: "Pinned" };
  const left = new Date(g.expires_at).getTime() - now;
  if (left <= 0) return { tone: "neutral", label: "Expired" };
  const hours = Math.ceil(left / 3_600_000);
  return { tone: "pending", label: hours >= 48 ? `Live · ${Math.ceil(hours / 24)} days left` : `Live · ${hours}h left` };
}

const sortItems = (items: MomentItemRow[]) => items.slice().sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

export default function MomentsAdmin() {
  const showToast = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // new group form
  const [newTitle, setNewTitle] = useState("");
  const [newDays, setNewDays] = useState(1);
  const [newPinned, setNewPinned] = useState(false);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("moment_groups")
      .select("*, moment_items(*)")
      .order("created_at", { ascending: false });
    if (err) setError(adminErrorMessage(err, "Couldn't load Moments."));
    else {
      setError(null);
      setGroups((data ?? []) as Group[]);
    }
    setNow(Date.now());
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

  const group = useMemo(() => groups.find((g) => g.id === selected) ?? null, [groups, selected]);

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

  const createGroup = () =>
    run("create", async () => {
      const title = newTitle.trim();
      if (!title) throw new Error("Give the group a name, e.g. “Rekindle 2027”.");
      const { data, error: err } = await supabase
        .from("moment_groups")
        .insert({ title, pinned: newPinned, expires_at: new Date(Date.now() + newDays * DAY).toISOString() })
        .select("id")
        .single();
      if (err) throw err;
      setNewTitle("");
      setNewPinned(false);
      setNewDays(1);
      setSelected(data.id);
    }, "Group created. Now add photos, videos or text.");

  return (
    <div>
      <PageHeader
        title="Moments"
        description="Statuses like WhatsApp and Instagram. They show as circles at the top of the Media page (and a bubble on the Home page) and disappear after the time you choose, unless pinned."
        actions={
          <a className="admin-button admin-button--ghost admin-button--inline" href="/media" target="_blank" rel="noreferrer">
            View on the Media page
          </a>
        }
      />

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <section className="admin-panel" aria-labelledby="mo-new">
        <div className="admin-panel__head">
          <div>
            <h2 id="mo-new">New group</h2>
            <p>A group is one circle, like “Rekindle 2027” or “Behind the scenes”. You can add several photos, videos and texts to it.</p>
          </div>
        </div>
        <form
          className="admin-mo-new"
          onSubmit={(e) => {
            e.preventDefault();
            void createGroup();
          }}
        >
          <label className="admin-form-field">
            <span className="admin-form-field__label">Name</span>
            <input className="admin-input" maxLength={80} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Rekindle 2027" />
          </label>
          <label className="admin-form-field">
            <span className="admin-form-field__label">Disappears after</span>
            <select className="admin-input" value={newDays} onChange={(e) => setNewDays(Number(e.target.value))} disabled={newPinned}>
              {DAY_OPTIONS.map((d) => <option key={d} value={d}>{d === 1 ? "24 hours" : `${d} days`}</option>)}
            </select>
          </label>
          <label className="admin-checkbox admin-mo-pin">
            <input type="checkbox" checked={newPinned} onChange={(e) => setNewPinned(e.target.checked)} />
            Pin (never disappears)
          </label>
          <button type="submit" className="admin-button admin-button--primary admin-button--inline" disabled={busy === "create" || !newTitle.trim()}>
            Create group
          </button>
        </form>
      </section>

      {loading ? (
        <div className="admin-skeleton-rows"><div className="admin-skeleton-row" style={{ height: "6rem" }} /></div>
      ) : groups.length === 0 ? (
        <div className="admin-empty">No Moments yet. Create a group above to post your first one.</div>
      ) : (
        <ul className="admin-mo-groups">
          {groups.map((g) => {
            const st = statusOf(g, now);
            const items = sortItems(g.moment_items);
            const views = items.reduce((n, i) => n + i.view_count, 0);
            const cover = storageUrl("general-media", g.cover_path ?? items.find((i) => i.kind === "image")?.url ?? null);
            const firstText = items.find((i) => i.kind === "text");
            return (
              <li key={g.id}>
                <button type="button" className={`admin-mo-card${selected === g.id ? " is-on" : ""}`} onClick={() => setSelected(selected === g.id ? null : g.id)}>
                  <span className={`admin-mo-ring${st.label === "Expired" ? " is-off" : ""}`}>
                    <span className={`admin-mo-ring__in mv-bg--${firstText?.background ?? "purple"}`}>
                      {cover ? <img src={cover} alt="" /> : <span>{g.title.slice(0, 1)}</span>}
                    </span>
                  </span>
                  <span className="admin-mo-card__body">
                    <strong>{g.title}</strong>
                    <span className={`admin-badge admin-badge--${st.tone}`}>{st.label}</span>
                    <span className="admin-table__muted">{items.length} {items.length === 1 ? "item" : "items"} · {views} {views === 1 ? "view" : "views"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {group ? <GroupEditor key={group.id} group={group} now={now} busy={busy} run={run} onDeleted={() => setSelected(null)} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ editor */

function GroupEditor({ group, now, busy, run, onDeleted }: {
  group: Group;
  now: number;
  busy: string | null;
  run: (key: string, work: () => Promise<void>, done?: string) => Promise<void>;
  onDeleted: () => void;
}) {
  const showToast = useToast();
  const items = sortItems(group.moment_items);
  const [title, setTitle] = useState(group.title);
  const [days, setDays] = useState(daysOf(group));
  const [pinned, setPinned] = useState(group.pinned);
  const [text, setText] = useState("");
  const [bg, setBg] = useState<MomentBackground>("purple");
  const [uploading, setUploading] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const expired = !group.pinned && new Date(group.expires_at).getTime() <= now;
  const nextSort = items.length ? Math.max(...items.map((i) => i.sort_order)) + 1 : 0;

  const saveDetails = () =>
    run("details", async () => {
      const t = title.trim();
      if (!t) throw new Error("The group needs a name.");
      const { error } = await supabase
        .from("moment_groups")
        .update({ title: t, pinned, expires_at: new Date(new Date(group.created_at).getTime() + days * DAY).toISOString() })
        .eq("id", group.id);
      if (error) throw error;
    }, "Saved.");

  const repost = () =>
    run("details", async () => {
      const start = Date.now();
      const { error } = await supabase
        .from("moment_groups")
        .update({ created_at: new Date(start).toISOString(), expires_at: new Date(start + days * DAY).toISOString() })
        .eq("id", group.id);
      if (error) throw error;
    }, `Live again for ${days === 1 ? "24 hours" : `${days} days`}.`);

  async function addFiles(files: FileList) {
    const list = Array.from(files);
    const bad = list.find((f) => !(f.type.startsWith("image/") || /^video\/(mp4|webm|quicktime)$/.test(f.type)));
    if (bad) return showToast(`“${bad.name}” isn't a photo or an MP4/WebM video.`, "bad");
    const big = list.find((f) => f.size > (f.type.startsWith("video/") ? MAX_VIDEO : MAX_IMAGE));
    if (big) return showToast(`“${big.name}” is too large (photos up to 10 MB, videos up to 50 MB).`, "bad");
    await run("upload", async () => {
      for (let n = 0; n < list.length; n++) {
        const f = list[n];
        setUploading(`Uploading ${n + 1} of ${list.length}…`);
        const path = await uploadPublicFile("general-media", `moments/${group.id}`, f);
        const { error } = await supabase.from("moment_items").insert({
          group_id: group.id,
          kind: f.type.startsWith("video/") ? "video" : "image",
          url: path,
          sort_order: nextSort + n,
        });
        if (error) throw error;
      }
    }, list.length === 1 ? "Added." : `Added ${list.length} items.`);
    setUploading(null);
  }

  const addText = () =>
    run("text", async () => {
      const body = text.trim();
      if (!body) throw new Error("Write something first.");
      const { error } = await supabase.from("moment_items").insert({ group_id: group.id, kind: "text", body, background: bg, sort_order: nextSort });
      if (error) throw error;
      setText("");
    }, "Text status added.");

  const move = (item: MomentItemRow, dir: -1 | 1) =>
    run(`move-${item.id}`, async () => {
      const idx = items.findIndex((i) => i.id === item.id);
      const other = items[idx + dir];
      if (!other) return;
      const a = await supabase.from("moment_items").update({ sort_order: other.sort_order }).eq("id", item.id);
      const b = await supabase.from("moment_items").update({ sort_order: item.sort_order === other.sort_order ? item.sort_order + dir : item.sort_order }).eq("id", other.id);
      if (a.error || b.error) throw a.error ?? b.error;
    });

  const saveCaption = (item: MomentItemRow, caption: string) => {
    if ((item.caption ?? "") === caption.trim()) return;
    void run(`cap-${item.id}`, async () => {
      const { error } = await supabase.from("moment_items").update({ caption: caption.trim() || null }).eq("id", item.id);
      if (error) throw error;
    }, "Caption saved.");
  };

  const setCover = (item: MomentItemRow) =>
    run(`cover-${item.id}`, async () => {
      const { error } = await supabase.from("moment_groups").update({ cover_path: item.url }).eq("id", group.id);
      if (error) throw error;
    }, "Cover updated.");

  const removeItem = (item: MomentItemRow) =>
    run(`del-${item.id}`, async () => {
      const { error } = await supabase.from("moment_items").delete().eq("id", item.id);
      if (error) throw error;
      if (item.url) void removePublicFile("general-media", item.url);
      if (group.cover_path && group.cover_path === item.url) await supabase.from("moment_groups").update({ cover_path: null }).eq("id", group.id);
    }, "Removed.");

  const deleteGroup = () =>
    run("delete", async () => {
      const paths = items.map((i) => i.url).filter((u): u is string => !!u);
      const { error } = await supabase.from("moment_groups").delete().eq("id", group.id);
      if (error) throw error;
      if (paths.length) void supabase.storage.from("general-media").remove(paths);
      setConfirmDelete(false);
      onDeleted();
    }, `Deleted “${group.title}”.`);

  return (
    <section className="admin-panel admin-mo-editor" aria-labelledby="mo-edit">
      <div className="admin-panel__head">
        <div>
          <h2 id="mo-edit">{group.title}</h2>
          <p>{expired ? "This group has expired and visitors can't see it. Post it again to bring it back." : "Changes show on the site straight away."}</p>
        </div>
        <button type="button" className="admin-button admin-button--bad" onClick={() => setConfirmDelete(true)} disabled={!!busy}>Delete group</button>
      </div>

      <div className="admin-mo-details">
        <label className="admin-form-field">
          <span className="admin-form-field__label">Name</span>
          <input className="admin-input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="admin-form-field">
          <span className="admin-form-field__label">Disappears after (from posting)</span>
          <select className="admin-input" value={days} onChange={(e) => setDays(Number(e.target.value))} disabled={pinned}>
            {DAY_OPTIONS.map((d) => <option key={d} value={d}>{d === 1 ? "24 hours" : `${d} days`}</option>)}
          </select>
        </label>
        <label className="admin-checkbox admin-mo-pin">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
          Pin (never disappears)
        </label>
        <div className="admin-mo-details__actions">
          <button type="button" className="admin-button admin-button--primary admin-button--inline" onClick={saveDetails} disabled={busy === "details"}>Save</button>
          {expired ? <button type="button" className="admin-button admin-button--good" onClick={repost} disabled={busy === "details"}>Post again now</button> : null}
        </div>
      </div>

      <h3 className="admin-mo-h3">Items <span className="admin-table__muted">in the order they play</span></h3>
      {items.length === 0 ? <p className="admin-table__muted">Nothing in this group yet. Visitors won't see it until you add something.</p> : null}
      <ol className="admin-mo-items">
        {items.map((item, n) => {
          const src = storageUrl("general-media", item.url);
          const isCover = !!item.url && group.cover_path === item.url;
          return (
            <li key={item.id} className="admin-mo-item">
              <div className={`admin-mo-thumb${item.kind === "text" ? ` mv-bg--${item.background ?? "purple"}` : ""}`}>
                {item.kind === "image" && src ? <img src={src} alt="" loading="lazy" /> : null}
                {item.kind === "video" && src ? <video src={src} muted preload="metadata" /> : null}
                {item.kind === "text" ? <p>{item.body}</p> : null}
                <span className="admin-mo-thumb__n">{n + 1}</span>
                <span className="admin-mo-thumb__views" title="Views">👁 {item.view_count}</span>
              </div>
              {item.kind !== "text" ? (
                <input
                  className="admin-input admin-input--small"
                  placeholder="Caption (optional)"
                  defaultValue={item.caption ?? ""}
                  onBlur={(e) => saveCaption(item, e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                />
              ) : null}
              <div className="admin-mo-item__actions">
                <button type="button" className="admin-button admin-button--ghost" onClick={() => move(item, -1)} disabled={n === 0 || !!busy} aria-label="Move earlier">↑</button>
                <button type="button" className="admin-button admin-button--ghost" onClick={() => move(item, 1)} disabled={n === items.length - 1 || !!busy} aria-label="Move later">↓</button>
                {item.kind === "image" ? (
                  <button type="button" className="admin-button admin-button--ghost" onClick={() => setCover(item)} disabled={isCover || !!busy}>{isCover ? "Cover" : "Use as cover"}</button>
                ) : null}
                <button type="button" className="admin-button admin-button--bad" onClick={() => removeItem(item)} disabled={!!busy} aria-label="Remove">✕</button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="admin-mo-add">
        <div className="admin-mo-add__box">
          <h3 className="admin-mo-h3">Add photos or videos</h3>
          <p className="admin-table__muted">Choose several at once. Photos up to 10 MB, videos (MP4) up to 50 MB; short vertical videos look best.</p>
          <button type="button" className="admin-image-uploader__drop" onClick={() => fileRef.current?.click()} disabled={!!busy}>
            {uploading ?? "Choose photos or videos…"}
          </button>
          <input
            ref={fileRef}
            type="file"
            hidden
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
            onChange={(e) => {
              if (e.target.files?.length) void addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <div className="admin-mo-add__box">
          <h3 className="admin-mo-h3">Add a text status</h3>
          <div className={`admin-mo-textpreview mv-bg--${bg}`}>
            <textarea maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a status…" aria-label="Text status" />
          </div>
          <div className="admin-mo-textbar">
            <div className="admin-pill-group" role="radiogroup" aria-label="Background colour">
              {MOMENT_BACKGROUNDS.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={bg === c} className={`admin-pill${bg === c ? " admin-pill--active" : ""}`} onClick={() => setBg(c)}>
                  <span className={`admin-swatch mv-bg--${c}`} /> {BG_LABEL[c]}
                </button>
              ))}
            </div>
            <button type="button" className="admin-button admin-button--primary admin-button--inline" onClick={addText} disabled={!text.trim() || busy === "text"}>Add text</button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete “${group.title}”?`}
        description="This removes the group and everything in it, including uploaded photos and videos."
        confirmLabel="Delete group"
        busy={busy === "delete"}
        onConfirm={deleteGroup}
        onCancel={() => setConfirmDelete(false)}
      />
    </section>
  );
}
