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
import LocationMap from "../../../../components/common/LocationMap";
import type { Database } from "../../../../lib/supabase/database.types";
import { adminErrorMessage } from "../../lib/errors";

type EventStatus = Database["public"]["Enums"]["event_status"];
type EventType = Database["public"]["Enums"]["event_type"];
type ChapterOption = { id: number; name: string };

function toInputDateTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function fromInputDateTime(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}

type FormState = {
  title: string;
  slug: string;
  slugTouched: boolean;
  description: string;
  eventType: EventType;
  chapterId: string;
  location: string;
  latitude: string;
  longitude: string;
  virtualLink: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
  featured: boolean;
  registrationEnabled: boolean;
  registrationLimit: string;
  rsvpEnabled: boolean;
  notifyNewsletter: boolean;
  heroImage: string | null;
  gallery: string[];
};

const EMPTY: FormState = {
  title: "",
  slug: "",
  slugTouched: false,
  description: "",
  eventType: "physical",
  chapterId: "",
  location: "",
  latitude: "",
  longitude: "",
  virtualLink: "",
  startDate: "",
  endDate: "",
  status: "upcoming",
  featured: false,
  registrationEnabled: false,
  registrationLimit: "",
  rsvpEnabled: false,
  notifyNewsletter: false,
  heroImage: null,
  gallery: [],
};

export default function EventForm() {
  const { id } = useParams();
  const isNew = id === "new" || !id;
  const navigate = useNavigate();
  const { profile } = useAdminAuth();
  const showToast = useToast();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [chapters, setChapters] = useState<ChapterOption[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadChapters() {
      const { data } = await supabase.from("chapters").select("id, name").order("name");
      if (!cancelled) setChapters(data ?? []);
    }
    loadChapters();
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
        .from("events")
        .select(
          "title, slug, description, event_type, chapter_id, location, latitude, longitude, virtual_link, start_date, end_date, status, featured, registration_enabled, registration_limit, rsvp_enabled, notify_newsletter, hero_image, gallery"
        )
        .eq("id", Number(id))
        .maybeSingle();
      if (cancelled) return;
      if (err || !data) {
        setError(err?.message ?? "This event could not be found.");
        setLoading(false);
        return;
      }
      setForm({
        title: data.title,
        slug: data.slug,
        slugTouched: true,
        description: data.description ?? "",
        eventType: data.event_type ?? "physical",
        chapterId: data.chapter_id != null ? String(data.chapter_id) : "",
        location: data.location ?? "",
        latitude: data.latitude != null ? String(data.latitude) : "",
        longitude: data.longitude != null ? String(data.longitude) : "",
        virtualLink: data.virtual_link ?? "",
        startDate: toInputDateTime(data.start_date),
        endDate: toInputDateTime(data.end_date),
        status: data.status ?? "upcoming",
        featured: data.featured ?? false,
        registrationEnabled: data.registration_enabled ?? false,
        registrationLimit: data.registration_limit != null ? String(data.registration_limit) : "",
        rsvpEnabled: data.rsvp_enabled ?? false,
        notifyNewsletter: data.notify_newsletter ?? false,
        heroImage: data.hero_image,
        gallery: Array.isArray(data.gallery) ? (data.gallery as string[]) : [],
      });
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
    const startIso = fromInputDateTime(form.startDate);
    if (!startIso) {
      setError("A start date is required.");
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || slugify(form.title),
      description: form.description.trim() || null,
      event_type: form.eventType,
      chapter_id: form.chapterId ? Number(form.chapterId) : null,
      location: form.location.trim() || null,
      latitude: form.latitude.trim() ? Number(form.latitude) : null,
      longitude: form.longitude.trim() ? Number(form.longitude) : null,
      virtual_link: form.virtualLink.trim() || null,
      start_date: startIso,
      end_date: fromInputDateTime(form.endDate),
      status: form.status,
      featured: form.featured,
      registration_enabled: form.registrationEnabled,
      registration_limit: form.registrationLimit.trim() ? Number(form.registrationLimit) : null,
      rsvp_enabled: form.rsvpEnabled,
      notify_newsletter: form.notifyNewsletter,
      hero_image: form.heroImage,
      gallery: form.gallery,
    };

    try {
      if (isNew) {
        const { data, error: err } = await supabase
          .from("events")
          .insert({ ...payload, created_by: profile.id })
          .select("id")
          .single();
        if (err) throw err;
        showToast("Event created.", "good");
        navigate(`/admin/events/${data.id}`, { replace: true });
      } else {
        const { error: err } = await supabase.from("events").update(payload).eq("id", Number(id));
        if (err) throw err;
        showToast("Event saved.", "good");
      }
    } catch (e) {
      setError(adminErrorMessage(e, "Could not save this event."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    const { error: err } = await supabase.from("events").delete().eq("id", Number(id));
    setDeleting(false);
    if (err) {
      showToast(err.message, "bad");
      return;
    }
    showToast("Event deleted.", "neutral");
    navigate("/admin/events");
  }

  if (loading) return <div className="admin-loading">Loading…</div>;

  return (
    <div>
      <PageHeader
        title={isNew ? "New event" : form.title || "Edit event"}
        description={isNew ? "Schedule a new event." : `/events/${form.slug}`}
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
            <input className="admin-input" value={form.title} onChange={(e) => updateTitle(e.target.value)} required />
          </FormField>

          <FormField label="Slug" hint="Used in the event's public URL. Leave as-is to auto-generate from the title.">
            <input
              className="admin-input"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value), slugTouched: true }))}
            />
          </FormField>

          <FormField label="Description">
            <textarea
              className="admin-textarea admin-textarea--large"
              rows={10}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </FormField>

          <div className="admin-field-row">
            <FormField label="Starts" required>
              <input
                className="admin-input"
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Ends" hint="Optional.">
              <input
                className="admin-input"
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              />
            </FormField>
          </div>

          <div className="admin-field-row">
            <FormField label="Format">
              <select
                className="admin-input"
                value={form.eventType}
                onChange={(e) => setForm((f) => ({ ...f, eventType: e.target.value as EventType }))}
              >
                <option value="physical">In person</option>
                <option value="virtual">Virtual</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </FormField>
            <FormField label="Chapter" hint="Optional — leave blank for a global event.">
              <select
                className="admin-input"
                value={form.chapterId}
                onChange={(e) => setForm((f) => ({ ...f, chapterId: e.target.value }))}
              >
                <option value="">— None —</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          {form.eventType !== "virtual" && (
            <>
              <FormField label="Location" hint="Full address or venue name, shown to visitors.">
                <input
                  className="admin-input"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                />
              </FormField>

              <div className="admin-field-row">
                <FormField label="Latitude" hint="Optional — enables the map on the event page.">
                  <input
                    className="admin-input"
                    value={form.latitude}
                    onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                    placeholder="e.g. 5.6037"
                  />
                </FormField>
                <FormField label="Longitude">
                  <input
                    className="admin-input"
                    value={form.longitude}
                    onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                    placeholder="e.g. -0.1870"
                  />
                </FormField>
              </div>

              {form.location.trim() && (
                <div className="admin-map-preview">
                  <LocationMap
                    address={form.location}
                    latitude={form.latitude.trim() ? Number(form.latitude) : null}
                    longitude={form.longitude.trim() ? Number(form.longitude) : null}
                    label={form.title || "Event"}
                    zoom={13}
                  />
                </div>
              )}
            </>
          )}

          {form.eventType !== "physical" && (
            <FormField label="Virtual link">
              <input
                className="admin-input"
                value={form.virtualLink}
                onChange={(e) => setForm((f) => ({ ...f, virtualLink: e.target.value }))}
              />
            </FormField>
          )}

          <FormField label="Hero image">
            <ImageUploader
              bucket="event-media"
              folder="hero"
              value={form.heroImage}
              onChange={(path) => setForm((f) => ({ ...f, heroImage: path }))}
            />
          </FormField>

          <FormField label="Gallery">
            <GalleryUploader
              bucket="event-media"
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
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as EventStatus }))}
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="past">Past</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </FormField>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
              />
              Feature on the events index
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.notifyNewsletter}
                onChange={(e) => setForm((f) => ({ ...f, notifyNewsletter: e.target.checked }))}
              />
              Notify newsletter subscribers
            </label>

            <hr className="admin-publish-panel__divider" />
            <h2>Attendance</h2>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.registrationEnabled}
                onChange={(e) => setForm((f) => ({ ...f, registrationEnabled: e.target.checked }))}
              />
              Allow registration
            </label>

            {form.registrationEnabled && (
              <FormField label="Registration limit" hint="Leave blank for no limit.">
                <input
                  className="admin-input"
                  type="number"
                  min={0}
                  value={form.registrationLimit}
                  onChange={(e) => setForm((f) => ({ ...f, registrationLimit: e.target.value }))}
                />
              </FormField>
            )}

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.rsvpEnabled}
                onChange={(e) => setForm((f) => ({ ...f, rsvpEnabled: e.target.checked }))}
              />
              Allow RSVPs
            </label>
          </div>

          <button type="submit" className="admin-button admin-button--primary" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Create event" : "Save changes"}
          </button>
        </aside>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this event?"
        description="This permanently removes the event, along with its registration and RSVP records. This can't be undone."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
