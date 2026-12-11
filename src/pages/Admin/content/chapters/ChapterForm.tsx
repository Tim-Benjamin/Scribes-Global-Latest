import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../../../lib/supabase/client";
import { slugify } from "../../lib/slug";
import { useToast } from "../../lib/useToast";
import PageHeader from "../../components/PageHeader";
import FormField from "../../components/FormField";
import ImageUploader from "../../components/ImageUploader";
import GalleryUploader from "../../components/GalleryUploader";
import ConfirmDialog from "../../components/ConfirmDialog";
import LocationMap from "../../../../components/common/LocationMap";
import type { Database } from "../../../../lib/supabase/database.types";
import { adminErrorMessage } from "../../lib/errors";

type ChapterStatus = Database["public"]["Enums"]["chapter_status"];
type LeaderOption = { id: string; first_name: string; last_name: string };

type FormState = {
  name: string;
  slug: string;
  slugTouched: boolean;
  location: string;
  status: ChapterStatus;
  isCampus: boolean;
  campusUniversity: string;
  description: string;
  aboutText: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  meetingSchedule: string;
  leaderId: string;
  latitude: string;
  longitude: string;
  heroImage: string | null;
  logoImage: string | null;
  gallery: string[];
};

const EMPTY: FormState = {
  name: "",
  slug: "",
  slugTouched: false,
  location: "",
  status: "pending",
  isCampus: false,
  campusUniversity: "",
  description: "",
  aboutText: "",
  contactPerson: "",
  contactEmail: "",
  contactPhone: "",
  meetingSchedule: "",
  leaderId: "",
  latitude: "",
  longitude: "",
  heroImage: null,
  logoImage: null,
  gallery: [],
};

export default function ChapterForm() {
  const { id } = useParams();
  const isNew = id === "new" || !id;
  const navigate = useNavigate();
  const showToast = useToast();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [leaders, setLeaders] = useState<LeaderOption[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadLeaders() {
      const { data } = await supabase
        .from("users")
        .select("id, first_name, last_name")
        .order("first_name");
      if (!cancelled) setLeaders(data ?? []);
    }
    loadLeaders();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("chapters")
        .select(
          "name, slug, location, status, is_campus, campus_university, description, about_text, contact_person, contact_email, contact_phone, meeting_schedule, leader_id, latitude, longitude, hero_image, logo_image, gallery"
        )
        .eq("id", Number(id))
        .maybeSingle();
      if (cancelled) return;
      if (err || !data) {
        setError(err?.message ?? "This chapter could not be found.");
        setLoading(false);
        return;
      }
      setForm({
        name: data.name,
        slug: data.slug,
        slugTouched: true,
        location: data.location,
        status: data.status ?? "pending",
        isCampus: data.is_campus ?? false,
        campusUniversity: data.campus_university ?? "",
        description: data.description ?? "",
        aboutText: data.about_text ?? "",
        contactPerson: data.contact_person ?? "",
        contactEmail: data.contact_email ?? "",
        contactPhone: data.contact_phone ?? "",
        meetingSchedule: data.meeting_schedule ?? "",
        leaderId: data.leader_id ?? "",
        latitude: data.latitude != null ? String(data.latitude) : "",
        longitude: data.longitude != null ? String(data.longitude) : "",
        heroImage: data.hero_image,
        logoImage: data.logo_image,
        gallery: Array.isArray(data.gallery) ? (data.gallery as string[]) : [],
      });
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  function updateName(name: string) {
    setForm((f) => ({
      ...f,
      name,
      slug: f.slugTouched ? f.slug : slugify(name),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      location: form.location.trim(),
      status: form.status,
      is_campus: form.isCampus,
      campus_university: form.isCampus ? form.campusUniversity.trim() || null : null,
      description: form.description.trim() || null,
      about_text: form.aboutText.trim() || null,
      contact_person: form.contactPerson.trim() || null,
      contact_email: form.contactEmail.trim() || null,
      contact_phone: form.contactPhone.trim() || null,
      meeting_schedule: form.meetingSchedule.trim() || null,
      leader_id: form.leaderId || null,
      latitude: form.latitude.trim() ? Number(form.latitude) : null,
      longitude: form.longitude.trim() ? Number(form.longitude) : null,
      hero_image: form.heroImage,
      logo_image: form.logoImage,
      gallery: form.gallery,
    };

    try {
      if (isNew) {
        const { data, error: err } = await supabase.from("chapters").insert(payload).select("id").single();
        if (err) throw err;
        showToast("Chapter created.", "good");
        navigate(`/admin/chapters/${data.id}`, { replace: true });
      } else {
        const { error: err } = await supabase.from("chapters").update(payload).eq("id", Number(id));
        if (err) throw err;
        showToast("Chapter saved.", "good");
      }
    } catch (e) {
      setError(adminErrorMessage(e, "Could not save this chapter."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    const { error: err } = await supabase.from("chapters").delete().eq("id", Number(id));
    setDeleting(false);
    if (err) {
      showToast(err.message, "bad");
      return;
    }
    showToast("Chapter deleted.", "neutral");
    navigate("/admin/chapters");
  }

  if (loading) return <div className="admin-loading">Loading…</div>;

  return (
    <div>
      <PageHeader
        title={isNew ? "New chapter" : form.name || "Edit chapter"}
        description={isNew ? "Add a new chapter location." : `/chapters/${form.slug}`}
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
          <FormField label="Name" required>
            <input className="admin-input" value={form.name} onChange={(e) => updateName(e.target.value)} required />
          </FormField>

          <FormField label="Slug" hint="Used in the chapter's public URL. Leave as-is to auto-generate from the name.">
            <input
              className="admin-input"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value), slugTouched: true }))}
            />
          </FormField>

          <FormField label="Location" required hint="City and state/country shown to visitors.">
            <input
              className="admin-input"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              required
            />
          </FormField>

          {form.location.trim() && (
            <div className="admin-map-preview">
              <LocationMap
                address={form.location}
                latitude={form.latitude.trim() ? Number(form.latitude) : null}
                longitude={form.longitude.trim() ? Number(form.longitude) : null}
                label={form.name || "Chapter"}
                zoom={13}
              />
            </div>
          )}

          <FormField label="Description" hint="Short summary shown in chapter listings.">
            <textarea
              className="admin-textarea"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </FormField>

          <FormField label="About" hint="Longer description shown on the chapter's page.">
            <textarea
              className="admin-textarea admin-textarea--large"
              rows={10}
              value={form.aboutText}
              onChange={(e) => setForm((f) => ({ ...f, aboutText: e.target.value }))}
            />
          </FormField>

          <FormField label="Hero image">
            <ImageUploader
              bucket="chapter-media"
              folder="hero"
              value={form.heroImage}
              onChange={(path) => setForm((f) => ({ ...f, heroImage: path }))}
            />
          </FormField>

          <FormField label="Logo">
            <ImageUploader
              bucket="chapter-media"
              folder="logo"
              value={form.logoImage}
              onChange={(path) => setForm((f) => ({ ...f, logoImage: path }))}
            />
          </FormField>

          <FormField label="Gallery">
            <GalleryUploader
              bucket="chapter-media"
              folder="gallery"
              value={form.gallery}
              onChange={(gallery) => setForm((f) => ({ ...f, gallery }))}
            />
          </FormField>
        </div>

        <aside className="admin-content-form__side">
          <div className="admin-publish-panel">
            <h2>Status</h2>

            <FormField label="Status">
              <select
                className="admin-input"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ChapterStatus }))}
              >
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="inactive">Inactive</option>
              </select>
            </FormField>

            <FormField
              label="Chapter type"
              hint={form.isCampus ? "Meets on a university campus." : "A city or country chapter outside a campus — shown as “International” on the site."}
            >
              <div className="admin-pill-group" role="radiogroup" aria-label="Chapter type">
                {([
                  [true, "Campus"],
                  [false, "International"],
                ] as const).map(([value, label]) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={form.isCampus === value}
                    className={`admin-pill${form.isCampus === value ? " admin-pill--active" : ""}`}
                    onClick={() => setForm((f) => ({ ...f, isCampus: value }))}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </FormField>

            {form.isCampus && (
              <FormField label="Campus / university">
                <input
                  className="admin-input"
                  value={form.campusUniversity}
                  onChange={(e) => setForm((f) => ({ ...f, campusUniversity: e.target.value }))}
                />
              </FormField>
            )}

            <hr className="admin-publish-panel__divider" />
            <h2>Leadership &amp; contact</h2>

            <FormField label="Chapter leader">
              <select
                className="admin-input"
                value={form.leaderId}
                onChange={(e) => setForm((f) => ({ ...f, leaderId: e.target.value }))}
              >
                <option value="">— Unassigned —</option>
                {leaders.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.first_name} {l.last_name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Contact person">
              <input
                className="admin-input"
                value={form.contactPerson}
                onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
              />
            </FormField>

            <FormField label="Contact email">
              <input
                className="admin-input"
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
              />
            </FormField>

            <FormField label="Contact phone">
              <input
                className="admin-input"
                value={form.contactPhone}
                onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))}
              />
            </FormField>

            <FormField label="Meeting schedule">
              <input
                className="admin-input"
                value={form.meetingSchedule}
                onChange={(e) => setForm((f) => ({ ...f, meetingSchedule: e.target.value }))}
              />
            </FormField>

            <div className="admin-field-row">
              <FormField label="Latitude">
                <input
                  className="admin-input"
                  value={form.latitude}
                  onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                />
              </FormField>
              <FormField label="Longitude">
                <input
                  className="admin-input"
                  value={form.longitude}
                  onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                />
              </FormField>
            </div>
          </div>

          <button type="submit" className="admin-button admin-button--primary" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Create chapter" : "Save changes"}
          </button>
        </aside>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this chapter?"
        description="This permanently removes the chapter. Join requests and events linked to it will keep referencing a chapter that no longer exists, so reassign those first."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
