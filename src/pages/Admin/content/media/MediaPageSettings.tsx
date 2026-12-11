import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabase/client";
import { getYouTubeId, getYouTubeThumbnail } from "../../../../lib/supabase/youtube";
import PageHeader from "../../components/PageHeader";
import PageMediaEditor from "../../components/PageMediaEditor";
import { PAGE_MEDIA_KEYS } from "../../../../lib/supabase/queries/pageMedia";
import { instagramEmbed, tiktokEmbed } from "../../../../lib/media/embeds";
import { adminErrorMessage } from "../../lib/errors";
import { useToast } from "../../lib/useToast";

type Featured = { id: number; video_id: string; title: string | null };
type Hashtag = { id: number; tag: string };
type InstaSlot = { id: number | null; slot: number; post_url: string; caption: string };
type TikTokSlot = { id: number | null; slot: number; video_url: string };

const INSTAGRAM_SLOTS = 6;
const TIKTOK_SLOTS = 4;

function fillSlots<T extends { slot: number }>(rows: T[], count: number, make: (slot: number) => T): T[] {
  return Array.from({ length: count }, (_, i) => rows.find((r) => r.slot === i + 1) ?? make(i + 1));
}

/**
 * Everything on the public Media page that isn't a submission: the featured
 * film, the hashtag bands, the Instagram/TikTok slots and follower counts.
 */
export default function MediaPageSettings() {
  const showToast = useToast();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [featured, setFeatured] = useState<Featured | null>(null);
  const [videoInput, setVideoInput] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [tags, setTags] = useState<Hashtag[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [insta, setInsta] = useState<InstaSlot[]>([]);
  const [tiktok, setTiktok] = useState<TikTokSlot[]>([]);
  const [preview, setPreview] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [f, h, i, t] = await Promise.all([
      supabase.from("media_featured_video").select("id, video_id, title").order("created_at", { ascending: false }).limit(1),
      supabase.from("media_hashtags").select("id, tag").order("id"),
      supabase.from("instagram_manual_posts").select("id, slot, post_url, caption").order("slot"),
      supabase.from("tiktok_featured").select("id, slot, video_url").order("slot"),
    ]);
    const firstError = [f, h, i, t].find((r) => r.error)?.error;
    if (firstError) setLoadError(adminErrorMessage(firstError, "Couldn't load the Media page settings."));
    setFeatured((f.data?.[0] as Featured | undefined) ?? null);
    setTags((h.data ?? []) as Hashtag[]);
    setInsta(
      fillSlots<InstaSlot>(
        (i.data ?? []).map((r) => ({ id: r.id, slot: r.slot, post_url: r.post_url ?? "", caption: r.caption ?? "" })),
        INSTAGRAM_SLOTS,
        (slot) => ({ id: null, slot, post_url: "", caption: "" }),
      ),
    );
    setTiktok(
      fillSlots<TikTokSlot>(
        (t.data ?? []).map((r) => ({ id: r.id, slot: r.slot, video_url: r.video_url ?? "" })),
        TIKTOK_SLOTS,
        (slot) => ({ id: null, slot, video_url: "" }),
      ),
    );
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

  async function run(key: string, work: () => Promise<void>, done: string) {
    setBusy(key);
    try {
      await work();
      showToast(done, "good");
      await load();
    } catch (e) {
      showToast(adminErrorMessage(e, "That didn't save. Try again."), "bad");
    } finally {
      setBusy(null);
    }
  }

  const newVideoId = getYouTubeId(videoInput.trim());

  const saveFeatured = () =>
    run("featured", async () => {
      if (!newVideoId) throw new Error("That doesn't look like a YouTube link. Paste the video's address or its 11-character ID.");
      const { error } = await supabase.from("media_featured_video").insert({ video_id: newVideoId, title: videoTitle.trim() || null });
      if (error) throw error;
      setVideoInput("");
      setVideoTitle("");
    }, "Featured video updated.");

  const removeFeatured = () =>
    run("featured", async () => {
      if (!featured) return;
      const { error } = await supabase.from("media_featured_video").delete().eq("id", featured.id);
      if (error) throw error;
    }, "Featured video removed.");

  const addTag = () =>
    run("tags", async () => {
      const tag = tagInput.trim().replace(/^#+/, "").replace(/\s+/g, "");
      if (!/^[\p{L}\p{N}_]{2,60}$/u.test(tag)) throw new Error("Use letters, numbers and underscores only (no spaces), e.g. ScribesPoetry.");
      if (tags.some((t) => t.tag.toLowerCase() === tag.toLowerCase())) throw new Error(`#${tag} is already on the list.`);
      const { error } = await supabase.from("media_hashtags").insert({ tag });
      if (error) throw error;
      setTagInput("");
    }, "Hashtag added.");

  const removeTag = (tag: Hashtag) =>
    run("tags", async () => {
      const { error } = await supabase.from("media_hashtags").delete().eq("id", tag.id);
      if (error) throw error;
    }, `Removed #${tag.tag}.`);

  const saveInsta = () =>
    run("insta", async () => {
      for (const s of insta) {
        const url = s.post_url.trim();
        if (url && !instagramEmbed(url)) throw new Error(`Post ${s.slot}: paste the link to a post or reel, e.g. https://www.instagram.com/p/ABC123/`);
        const values = { post_url: url || null, caption: s.caption.trim() || null };
        const { error } = s.id
          ? await supabase.from("instagram_manual_posts").update(values).eq("id", s.id)
          : await supabase.from("instagram_manual_posts").insert({ slot: s.slot, ...values });
        if (error) throw error;
      }
    }, "Instagram posts saved.");

  const saveTiktok = () =>
    run("tiktok", async () => {
      for (const s of tiktok) {
        const url = s.video_url.trim();
        if (url && !tiktokEmbed(url)) throw new Error(`Video ${s.slot}: paste the full video link (open the video in a browser and copy it), e.g. https://www.tiktok.com/@scribes_poetry/video/7611…`);
        const values = { video_url: url || null };
        const { error } = s.id
          ? await supabase.from("tiktok_featured").update(values).eq("id", s.id)
          : await supabase.from("tiktok_featured").insert({ slot: s.slot, ...values });
        if (error) throw error;
      }
    }, "TikTok videos saved.");

  if (loading) {
    return (
      <div>
        <PageHeader title="Media page" description="Loading…" />
        <div className="admin-skeleton-rows">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="admin-skeleton-row" style={{ height: "7rem" }} />)}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Media page"
        description="Choose what visitors see on the public Media page. Each section saves on its own. Work people send in is reviewed under Creative work; statuses are under Moments."
        actions={
          <a className="admin-button admin-button--ghost admin-button--inline" href="/media" target="_blank" rel="noreferrer">
            View the Media page
          </a>
        }
      />

      {loadError && <div className="admin-alert admin-alert--error">{loadError}</div>}

      <PageMediaEditor
        mediaKey={PAGE_MEDIA_KEYS.mediaHero}
        title="Hero background"
        description="The photo or video behind “Stories worth sharing.” at the top of the Media page. Leave it empty to keep the moving photo collage."
        folder="media-hero"
        previewTitle="Stories worth sharing."
      />

      <section className="admin-panel" aria-labelledby="mp-featured">
        <div className="admin-panel__head">
          <div>
            <h2 id="mp-featured">Featured video</h2>
            <p>The big film at the top of the Media page. Paste a YouTube link to replace it.</p>
          </div>
        </div>
        {featured ? (
          <div className="admin-yt-preview">
            <img src={getYouTubeThumbnail(featured.video_id) ?? ""} alt="" />
            <div>
              <strong>{featured.title || "Untitled video"}</strong>
              <p className="admin-table__muted">
                <a className="admin-link" href={`https://www.youtube.com/watch?v=${featured.video_id}`} target="_blank" rel="noreferrer">
                  youtube.com/watch?v={featured.video_id}
                </a>
              </p>
              <button type="button" className="admin-button admin-button--bad" disabled={busy === "featured"} onClick={removeFeatured}>
                Remove featured video
              </button>
            </div>
          </div>
        ) : (
          <p className="admin-table__muted">No featured video. The section is hidden on the site until you add one.</p>
        )}
        <div className="admin-inline-form">
          <input className="admin-input" placeholder="YouTube link, e.g. https://youtu.be/…" value={videoInput} onChange={(e) => setVideoInput(e.target.value)} aria-label="YouTube link" />
          <input className="admin-input" placeholder="Title shown on the site (optional)" value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)} aria-label="Video title" />
          <button type="button" className="admin-button admin-button--primary admin-button--inline" disabled={!videoInput.trim() || busy === "featured"} onClick={saveFeatured}>
            {featured ? "Replace video" : "Set featured video"}
          </button>
        </div>
        {videoInput.trim() && !newVideoId ? <p className="admin-form-field__error">That doesn't look like a YouTube link yet.</p> : null}
      </section>

      <section className="admin-panel" aria-labelledby="mp-tags">
        <div className="admin-panel__head">
          <div>
            <h2 id="mp-tags">Hashtags</h2>
            <p>Shown in the moving bands under the Media page title.</p>
          </div>
        </div>
        <div className="admin-chips">
          {tags.length === 0 ? <span className="admin-table__muted">No hashtags yet.</span> : null}
          {tags.map((t) => (
            <span key={t.id} className="admin-chip">
              #{t.tag}
              <button type="button" onClick={() => removeTag(t)} disabled={busy === "tags"} aria-label={`Remove #${t.tag}`}>×</button>
            </span>
          ))}
        </div>
        <form
          className="admin-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void addTag();
          }}
        >
          <input className="admin-input" placeholder="#ScribesWorship" value={tagInput} onChange={(e) => setTagInput(e.target.value)} aria-label="New hashtag" />
          <button type="submit" className="admin-button admin-button--primary admin-button--inline" disabled={!tagInput.trim() || busy === "tags"}>Add hashtag</button>
        </form>
      </section>

      <section className="admin-panel" aria-labelledby="mp-insta">
        <div className="admin-panel__head">
          <div>
            <h2 id="mp-insta">Instagram posts</h2>
            <p>Up to {INSTAGRAM_SLOTS} posts or reels. They play right on the Media page, in this order. Leave a slot empty to hide it.</p>
          </div>
        </div>
        <div className="admin-slots">
          {insta.map((s, idx) => (
            <div key={s.slot} className="admin-slot">
              <span className="admin-slot__n">{s.slot}</span>
              <input
                className="admin-input"
                placeholder="https://www.instagram.com/p/…"
                value={s.post_url}
                aria-label={`Instagram post ${s.slot} link`}
                onChange={(e) => setInsta((all) => all.map((x, j) => (j === idx ? { ...x, post_url: e.target.value } : x)))}
              />
              <input
                className="admin-input"
                placeholder="Caption (optional)"
                value={s.caption}
                aria-label={`Instagram post ${s.slot} caption`}
                onChange={(e) => setInsta((all) => all.map((x, j) => (j === idx ? { ...x, caption: e.target.value } : x)))}
              />
              <button
                type="button"
                className="admin-button admin-button--ghost"
                disabled={!instagramEmbed(s.post_url)}
                onClick={() => setPreview((p) => (p === `ig-${s.slot}` ? null : `ig-${s.slot}`))}
              >
                {preview === `ig-${s.slot}` ? "Hide" : "Preview"}
              </button>
              {preview === `ig-${s.slot}` && instagramEmbed(s.post_url) ? (
                <iframe className="admin-embed-preview" src={instagramEmbed(s.post_url)!} title={`Instagram post ${s.slot} preview`} />
              ) : null}
            </div>
          ))}
        </div>
        <div className="admin-panel__foot">
          <button type="button" className="admin-button admin-button--primary admin-button--inline" disabled={busy === "insta"} onClick={saveInsta}>
            {busy === "insta" ? "Saving…" : "Save Instagram posts"}
          </button>
        </div>
      </section>

      <section className="admin-panel" aria-labelledby="mp-tiktok">
        <div className="admin-panel__head">
          <div>
            <h2 id="mp-tiktok">TikTok videos</h2>
            <p>Up to {TIKTOK_SLOTS} videos. They play right on the Media page. Use the full link from a browser (short vm.tiktok.com links can't be played).</p>
          </div>
        </div>
        <div className="admin-slots">
          {tiktok.map((s, idx) => (
            <div key={s.slot} className="admin-slot admin-slot--single">
              <span className="admin-slot__n">{s.slot}</span>
              <input
                className="admin-input"
                placeholder="https://www.tiktok.com/@scribes_poetry/video/…"
                value={s.video_url}
                aria-label={`TikTok video ${s.slot} link`}
                onChange={(e) => setTiktok((all) => all.map((x, j) => (j === idx ? { ...x, video_url: e.target.value } : x)))}
              />
              <button
                type="button"
                className="admin-button admin-button--ghost"
                disabled={!tiktokEmbed(s.video_url)}
                onClick={() => setPreview((p) => (p === `tt-${s.slot}` ? null : `tt-${s.slot}`))}
              >
                {preview === `tt-${s.slot}` ? "Hide" : "Preview"}
              </button>
              {preview === `tt-${s.slot}` && tiktokEmbed(s.video_url) ? (
                <iframe className="admin-embed-preview" src={tiktokEmbed(s.video_url)!} title={`TikTok video ${s.slot} preview`} allow="autoplay; encrypted-media" />
              ) : null}
            </div>
          ))}
        </div>
        <div className="admin-panel__foot">
          <button type="button" className="admin-button admin-button--primary admin-button--inline" disabled={busy === "tiktok"} onClick={saveTiktok}>
            {busy === "tiktok" ? "Saving…" : "Save TikTok videos"}
          </button>
        </div>
      </section>

    </div>
  );
}
