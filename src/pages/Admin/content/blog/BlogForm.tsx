import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import { useAdminAuth } from "../../lib/useAdminAuth";
import { slugify } from "../../lib/slug";
import { useToast } from "../../lib/useToast";
import PageHeader from "../../components/PageHeader";
import FormField from "../../components/FormField";
import ImageUploader from "../../components/ImageUploader";
import GalleryUploader from "../../components/GalleryUploader";
import ConfirmDialog from "../../components/ConfirmDialog";
import type { Database } from "../../../../lib/supabase/database.types";
import { adminErrorMessage } from "../../lib/errors";

type BlogStatus = Database["public"]["Enums"]["blog_status"];

type FormState = {
  title: string;
  slug: string;
  slugTouched: boolean;
  excerpt: string;
  content: string;
  category: string;
  tags: string;
  featured: boolean;
  readingTime: string;
  status: BlogStatus;
  featuredImage: string | null;
  gallery: string[];
};

const EMPTY: FormState = {
  title: "",
  slug: "",
  slugTouched: false,
  excerpt: "",
  content: "",
  category: "",
  tags: "",
  featured: false,
  readingTime: "",
  status: "draft",
  featuredImage: null,
  gallery: [],
};

export default function BlogForm() {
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
  const [publishedAt, setPublishedAt] = useState<string | null>(null);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("blog_posts")
        .select(
          "title, slug, excerpt, content, category, tags, featured, reading_time, status, featured_image, gallery, published_at"
        )
        .eq("id", Number(id))
        .maybeSingle();
      if (cancelled) return;
      if (err || !data) {
        setError(err?.message ?? "This post could not be found.");
        setLoading(false);
        return;
      }
      setForm({
        title: data.title,
        slug: data.slug,
        slugTouched: true,
        excerpt: data.excerpt ?? "",
        content: data.content,
        category: data.category ?? "",
        tags: data.tags ?? "",
        featured: data.featured ?? false,
        readingTime: data.reading_time != null ? String(data.reading_time) : "",
        status: data.status ?? "draft",
        featuredImage: data.featured_image,
        gallery: Array.isArray(data.gallery) ? (data.gallery as string[]) : [],
      });
      setPublishedAt(data.published_at);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  function updateTitle(title: string) {
    setForm((f) => ({
      ...f,
      title,
      slug: f.slugTouched ? f.slug : slugify(title),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);

    const readingTimeValue = form.readingTime.trim() ? Number(form.readingTime) : null;
    const willPublishNow = form.status === "published" && !publishedAt;

    try {
      if (isNew) {
        const { data, error: err } = await supabase
          .from("blog_posts")
          .insert({
            title: form.title.trim(),
            slug: form.slug.trim() || slugify(form.title),
            excerpt: form.excerpt.trim() || null,
            content: form.content,
            category: form.category.trim() || null,
            tags: form.tags.trim() || null,
            featured: form.featured,
            reading_time: readingTimeValue,
            status: form.status,
            featured_image: form.featuredImage,
            gallery: form.gallery,
            author_id: profile.id,
            published_at: willPublishNow ? new Date().toISOString() : null,
          })
          .select("id")
          .single();
        if (err) throw err;
        showToast("Post created.", "good");
        navigate(`/admin/blog/${data.id}`, { replace: true });
      } else {
        const { error: err } = await supabase
          .from("blog_posts")
          .update({
            title: form.title.trim(),
            slug: form.slug.trim() || slugify(form.title),
            excerpt: form.excerpt.trim() || null,
            content: form.content,
            category: form.category.trim() || null,
            tags: form.tags.trim() || null,
            featured: form.featured,
            reading_time: readingTimeValue,
            status: form.status,
            featured_image: form.featuredImage,
            gallery: form.gallery,
            ...(willPublishNow ? { published_at: new Date().toISOString() } : {}),
          })
          .eq("id", Number(id));
        if (err) throw err;
        if (willPublishNow) setPublishedAt(new Date().toISOString());
        showToast("Post saved.", "good");
      }
    } catch (e) {
      setError(adminErrorMessage(e, "Could not save this post."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    const { error: err } = await supabase.from("blog_posts").delete().eq("id", Number(id));
    setDeleting(false);
    if (err) {
      showToast(err.message, "bad");
      return;
    }
    showToast("Post deleted.", "neutral");
    navigate("/admin/blog");
  }

  if (loading) return <div className="admin-loading">Loading…</div>;

  return (
    <div>
      <PageHeader
        title={isNew ? "New post" : form.title || "Edit post"}
        description={isNew ? "Draft a new blog post." : `/blog/${form.slug}`}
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
              onChange={(e) => updateTitle(e.target.value)}
              required
            />
          </FormField>

          <FormField label="Slug" hint="Used in the post's public URL. Leave as-is to auto-generate from the title.">
            <input
              className="admin-input"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value), slugTouched: true }))}
            />
          </FormField>

          <FormField label="Excerpt" hint="A short summary shown in blog listings.">
            <textarea
              className="admin-textarea"
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
            />
          </FormField>

          <FormField label="Content" required>
            <textarea
              className="admin-textarea admin-textarea--large"
              rows={16}
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              required
            />
          </FormField>

          <FormField label="Featured image">
            <ImageUploader
              bucket="blog-media"
              folder="featured"
              value={form.featuredImage}
              onChange={(path) => setForm((f) => ({ ...f, featuredImage: path }))}
            />
          </FormField>

          <FormField label="Gallery" hint="Additional images shown within the post.">
            <GalleryUploader
              bucket="blog-media"
              folder="gallery"
              value={form.gallery}
              onChange={(gallery) => setForm((f) => ({ ...f, gallery }))}
            />
          </FormField>
        </div>

        <aside className="admin-content-form__side">
          <div className="admin-publish-panel">
            <h2>Publishing</h2>

            <FormField label="Status">
              <select
                className="admin-input"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as BlogStatus }))}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </FormField>

            {publishedAt && (
              <p className="admin-publish-panel__meta">
                First published {new Date(publishedAt).toLocaleDateString()}
              </p>
            )}

            <FormField label="Category">
              <input
                className="admin-input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              />
            </FormField>

            <FormField label="Tags" hint="Comma-separated.">
              <input
                className="admin-input"
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
              />
            </FormField>

            <FormField label="Reading time" hint="In minutes.">
              <input
                className="admin-input"
                type="number"
                min={0}
                value={form.readingTime}
                onChange={(e) => setForm((f) => ({ ...f, readingTime: e.target.value }))}
              />
            </FormField>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
              />
              Feature on the blog index
            </label>
          </div>

          <button type="submit" className="admin-button admin-button--primary" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Create post" : "Save changes"}
          </button>
        </aside>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this post?"
        description="This permanently removes the post from the site. This can't be undone."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
