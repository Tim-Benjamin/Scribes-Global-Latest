/** "on_site" → "On Site" (unchanged from the previous page). */
export function formatOpportunityLabel(value?: string | null) {
  if (!value) {
    return "";
  }
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
