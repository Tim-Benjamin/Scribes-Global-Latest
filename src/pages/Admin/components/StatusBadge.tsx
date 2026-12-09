const TONE: Record<string, string> = {
  pending: "admin-badge--pending",
  reviewing: "admin-badge--pending",
  approved: "admin-badge--good",
  active: "admin-badge--good",
  confirmed: "admin-badge--good",
  contacted: "admin-badge--good",
  rejected: "admin-badge--bad",
  declined: "admin-badge--bad",
  cancelled: "admin-badge--bad",
  archived: "admin-badge--neutral",
};

export default function StatusBadge({ status }: { status: string }) {
  return <span className={`admin-badge ${TONE[status] ?? "admin-badge--neutral"}`}>{status}</span>;
}
