/**
 * Turns anything a Supabase call can throw into a message an admin can act on.
 *
 * Why this exists: supabase-js returns database errors as PLAIN OBJECTS
 * ({ message, code, details, hint }), not Error instances, so the usual
 * `e instanceof Error ? e.message : "Could not save"` threw the real reason
 * away and admins only ever saw the generic fallback.
 */
type ErrorLike = { message?: unknown; code?: unknown; details?: unknown; hint?: unknown; statusCode?: unknown };

function rawMessage(e: unknown): { message: string; code: string } {
  if (typeof e === "string") return { message: e, code: "" };
  if (e && typeof e === "object") {
    const err = e as ErrorLike;
    const message = typeof err.message === "string" ? err.message : "";
    const code = typeof err.code === "string" ? err.code : typeof err.statusCode === "string" ? err.statusCode : "";
    return { message, code };
  }
  return { message: "", code: "" };
}

export function adminErrorMessage(e: unknown, fallback: string): string {
  const { message, code } = rawMessage(e);
  const lower = message.toLowerCase();

  // Storage bucket missing → the database update that creates it hasn't run.
  const bucket = /bucket not found/i.test(message);
  if (bucket) {
    return "The storage bucket for these uploads doesn't exist yet. Run the latest database update in Supabase (see supabase/APPLY-UPDATES.md), then try again.";
  }

  // Column/table missing → schema is older than the app.
  if (code === "PGRST204" || code === "42703" || /could not find the '.+' column/i.test(message) || /column .+ does not exist/i.test(lower)) {
    const col = message.match(/'([^']+)' column/)?.[1] ?? message.match(/column "?([\w.]+)"? does not exist/)?.[1];
    return `The database is missing a field this form needs${col ? ` ("${col}")` : ""}. Run the latest database update in Supabase (see supabase/APPLY-UPDATES.md), then try again.`;
  }
  if (code === "PGRST205" || code === "42P01" || /relation .+ does not exist/i.test(lower) || /could not find the table/i.test(lower)) {
    return "The database is missing a table this page needs. Run the latest database update in Supabase (see supabase/APPLY-UPDATES.md), then try again.";
  }

  // Permissions.
  if (code === "42501" || lower.includes("row-level security") || lower.includes("permission denied") || lower.includes("unauthorized")) {
    return "Your account isn't allowed to do this. Check that you're signed in as an admin.";
  }

  // Duplicates.
  if (code === "23505" || lower.includes("duplicate key")) {
    if (lower.includes("slug")) return "Another item already uses this slug (web address). Change the slug and save again.";
    return "Something with the same unique value already exists.";
  }

  if (code === "23514" || lower.includes("violates check constraint")) {
    return `One of the values isn't allowed here. ${message}`.trim();
  }

  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Couldn't reach the server. Check your internet connection and try again.";
  }

  return message || fallback;
}
