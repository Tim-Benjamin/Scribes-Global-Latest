// Mirrors public.set_slug() from migration 001 exactly, so the preview shown
// while typing matches what the database will actually store if the slug
// field is left blank.
export function slugify(source: string): string {
  return source
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
