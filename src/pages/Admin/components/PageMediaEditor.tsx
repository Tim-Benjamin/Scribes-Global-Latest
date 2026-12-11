import { useEffect, useRef, useState } from "react";
import { supabase } from "../../../lib/supabase/client";
import { getYouTubeId } from "../../../lib/supabase/youtube";
import { toBackdrop, type PageMediaKind, type PageMediaRow } from "../../../lib/supabase/queries/pageMedia";
import Backdrop from "../../../components/media/Backdrop";
import { uploadPublicFile, removePublicFile } from "../lib/storage";
import { adminErrorMessage } from "../lib/errors";
import { useToast } from "../lib/useToast";

const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_VIDEO = 50 * 1024 * 1024;
const KINDS: { key: PageMediaKind; label: string }[] = [
  { key: "image", label: "Image" },
  { key: "video", label: "Upload a video" },
  { key: "youtube", label: "YouTube video" },
];

/**
 * Chooses the background for one place on the site (a page_media row):
 * an uploaded image, an uploaded video, or a YouTube video, plus how dark
 * the overlay is. Shows a live preview with sample text on top.
 */
export default function PageMediaEditor({ mediaKey, title, description, folder, previewTitle }: {
  mediaKey: string;
  title: string;
  description?: string;
  folder: string;
  previewTitle?: string;
}) {
  const showToast = useToast();
  const [row, setRow] = useState<PageMediaRow | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [kind, setKind] = useState<PageMediaKind>("image");
  const [youtube, setYoutube] = useState("");
  const [overlay, setOverlay] = useState(55);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("page_media")
      .select("*")
      .eq("key", mediaKey)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) showToast(adminErrorMessage(error, "Couldn't load this background."), "bad");
        setRow(data);
        if (data) {
          setKind(data.kind as PageMediaKind);
          setOverlay(data.overlay);
          if (data.kind === "youtube") setYoutube(data.url);
        }
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [mediaKey, showToast]);

  // What the preview shows: the unsaved choice if there is one, else what's live.
  const localUrl = useLocalUrl(file);
  const ytId = getYouTubeId(youtube.trim());
  const preview =
    kind === "youtube" && ytId
      ? { kind: "youtube" as const, src: ytId, poster: null, overlay }
      : file && localUrl
        ? { kind: kind === "video" ? ("video" as const) : ("image" as const), src: localUrl, poster: null, overlay }
        : row && row.kind === kind
          ? { ...toBackdrop(row)!, overlay }
          : null;

  const dirty =
    !!file ||
    (kind === "youtube" && !!ytId && (row?.kind !== "youtube" || row.url !== youtube.trim())) ||
    (!!row && overlay !== row.overlay);

  function pick(f: File | undefined) {
    if (!f) return;
    const isVideo = kind === "video";
    if (isVideo ? !/^video\/(mp4|webm)$/.test(f.type) : !f.type.startsWith("image/")) {
      showToast(isVideo ? "Choose an MP4 or WebM video." : "Choose an image file (JPG, PNG or WebP).", "bad");
      return;
    }
    if (f.size > (isVideo ? MAX_VIDEO : MAX_IMAGE)) {
      showToast(isVideo ? "That video is over 50 MB. Try a shorter clip (10–20 seconds is ideal)." : "That image is over 10 MB.", "bad");
      return;
    }
    setFile(f);
  }

  async function save() {
    setBusy(true);
    try {
      let url: string;
      if (kind === "youtube") {
        if (!ytId) throw new Error("Paste a YouTube link first.");
        url = youtube.trim();
      } else if (file) {
        url = await uploadPublicFile("general-media", `site/${folder}`, file);
      } else if (row && row.kind === kind) {
        url = row.url;
      } else {
        throw new Error(kind === "video" ? "Choose a video to upload first." : "Choose an image to upload first.");
      }
      const { data, error } = await supabase
        .from("page_media")
        .upsert({ key: mediaKey, kind, url, overlay, poster: null, updated_at: new Date().toISOString() })
        .select("*")
        .single();
      if (error) throw error;
      // Tidy up the old uploaded file if it was replaced.
      if (row && row.kind !== "youtube" && row.url !== url && !/^https?:/i.test(row.url)) {
        void removePublicFile("general-media", row.url);
      }
      setRow(data);
      setFile(null);
      showToast(`${title} saved.`, "good");
    } catch (e) {
      showToast(adminErrorMessage(e, "Couldn't save this background."), "bad");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!row) return;
    setBusy(true);
    const { error } = await supabase.from("page_media").delete().eq("key", mediaKey);
    setBusy(false);
    if (error) {
      showToast(adminErrorMessage(error, "Couldn't remove it."), "bad");
      return;
    }
    if (row.kind !== "youtube" && !/^https?:/i.test(row.url)) void removePublicFile("general-media", row.url);
    setRow(null);
    setFile(null);
    setYoutube("");
    showToast(`${title}: back to the default background.`, "good");
  }

  return (
    <section className="admin-panel admin-pm">
      <div className="admin-panel__head">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {row ? <span className="admin-badge admin-badge--good admin-badge--plain">Live: {row.kind === "youtube" ? "YouTube video" : row.kind === "video" ? "uploaded video" : "image"}</span> : <span className="admin-badge admin-badge--neutral admin-badge--plain">Default background</span>}
      </div>

      <div className="admin-pm__grid">
        <div className="admin-pm__preview">
          {preview ? <Backdrop media={preview} /> : <div className="admin-pm__empty">No background yet — the default is shown on the site.</div>}
          <span className="admin-pm__sample">{previewTitle ?? title}</span>
        </div>

        <div className="admin-pm__controls">
          <div className="admin-pill-group" role="radiogroup" aria-label="Background type">
            {KINDS.map((k) => (
              <button
                key={k.key}
                type="button"
                role="radio"
                aria-checked={kind === k.key}
                className={`admin-pill${kind === k.key ? " admin-pill--active" : ""}`}
                onClick={() => {
                  setKind(k.key);
                  setFile(null);
                }}
                disabled={!loaded || busy}
              >
                {k.label}
              </button>
            ))}
          </div>

          {kind === "youtube" ? (
            <label className="admin-form-field">
              <span className="admin-form-field__label">YouTube link</span>
              <input className="admin-input" placeholder="https://youtu.be/…" value={youtube} onChange={(e) => setYoutube(e.target.value)} disabled={busy} />
              <span className="admin-form-field__hint">Plays muted on a loop. YouTube may briefly show its logo when it starts.</span>
              {youtube.trim() && !ytId ? <span className="admin-form-field__error">That doesn't look like a YouTube link.</span> : null}
            </label>
          ) : (
            <div className="admin-form-field">
              <span className="admin-form-field__label">{kind === "video" ? "Video file" : "Image file"}</span>
              <button type="button" className="admin-image-uploader__drop" onClick={() => inputRef.current?.click()} disabled={busy}>
                {file ? `Selected: ${file.name}` : row && row.kind === kind ? "Replace the current file…" : `Choose ${kind === "video" ? "a video" : "an image"}…`}
              </button>
              <span className="admin-form-field__hint">
                {kind === "video"
                  ? "MP4, up to 50 MB. A 10–20 second muted loop works best; it plays without sound."
                  : "JPG, PNG or WebP, at least 1920 px wide, up to 10 MB."}
              </span>
              <input
                ref={inputRef}
                type="file"
                hidden
                accept={kind === "video" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/avif"}
                onChange={(e) => {
                  pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
          )}

          <label className="admin-form-field">
            <span className="admin-form-field__label">Darken for readable text: {overlay}%</span>
            <input type="range" min={0} max={90} step={5} value={overlay} onChange={(e) => setOverlay(Number(e.target.value))} disabled={busy} />
          </label>

          <div className="admin-pm__actions">
            <button type="button" className="admin-button admin-button--primary admin-button--inline" onClick={save} disabled={busy || !dirty}>
              {busy ? "Saving…" : "Save background"}
            </button>
            {row ? (
              <button type="button" className="admin-button admin-button--ghost" onClick={remove} disabled={busy}>
                Use default
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Object URL for a picked file, revoked when it changes. */
function useLocalUrl(file: File | null) {
  const [url, setUrl] = useState<{ file: File | null; url: string | null }>({ file: null, url: null });
  useEffect(() => {
    if (!file) return undefined;
    const u = URL.createObjectURL(file);
    queueMicrotask(() => setUrl({ file, url: u }));
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url.file === file ? url.url : null;
}
