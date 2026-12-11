import { Link } from "react-router-dom";
import AdminIcon, { type AdminIconName } from "./components/AdminIcon";
import { useAdminAuth } from "./lib/useAdminAuth";
import { useAttentionCounts, type AttentionCounts } from "./lib/useAttentionCounts";

const QUEUES: {
  key: keyof AttentionCounts;
  one: string;
  many: string;
  to: string;
  icon: AdminIconName;
  role: "staff" | "admin";
}[] = [
  { key: "media", one: "creative submission to review", many: "creative submissions to review", to: "/admin/media", icon: "media", role: "staff" },
  { key: "comments", one: "comment to moderate", many: "comments to moderate", to: "/admin/comments", icon: "comments", role: "staff" },
  { key: "prayer", one: "prayer request to review", many: "prayer requests to review", to: "/admin/prayer-requests", icon: "prayer", role: "admin" },
  { key: "chapterJoin", one: "person asking to join a chapter", many: "people asking to join a chapter", to: "/admin/chapter-join-requests", icon: "join", role: "admin" },
  { key: "volunteer", one: "volunteer application", many: "volunteer applications", to: "/admin/volunteer-applications", icon: "volunteer", role: "admin" },
  { key: "invitations", one: "invitation to respond to", many: "invitations to respond to", to: "/admin/invitations", icon: "invitations", role: "admin" },
];

const SHORTCUTS: { to: string; label: string; icon: AdminIconName; role: "staff" | "admin" }[] = [
  { to: "/admin/moments", label: "Post a Moment", icon: "moments", role: "admin" },
  { to: "/admin/events/new", label: "Add an event", icon: "events", role: "staff" },
  { to: "/admin/blog/new", label: "Write a blog post", icon: "blog", role: "staff" },
  { to: "/admin/media-page", label: "Update the Media page", icon: "mediaPage", role: "admin" },
  { to: "/admin/ministries", label: "Edit ministry pages", icon: "ministries", role: "admin" },
  { to: "/admin/chapters", label: "Manage chapters", icon: "chapters", role: "admin" },
  { to: "/admin/videos", label: "Homepage videos", icon: "videos", role: "staff" },
];

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function AdminHome() {
  const { profile, isAdmin } = useAdminAuth();
  const counts = useAttentionCounts(isAdmin);
  const queues = QUEUES.filter((q) => q.role !== "admin" || isAdmin);
  const loaded = queues.every((q) => counts[q.key] !== null);
  const waiting = queues.filter((q) => (counts[q.key] ?? 0) > 0);
  const total = waiting.reduce((sum, q) => sum + (counts[q.key] ?? 0), 0);
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <div className="admin-home">
      <header className="admin-home__header">
        <p className="admin-home__date">{today}</p>
        <h1>
          {greeting()}{profile?.first_name ? `, ${profile.first_name}` : ""}.
        </h1>
        <p className="admin-home__summary">
          {!loaded
            ? "Checking what's come in…"
            : total === 0
              ? "Everything's been looked after. Nothing is waiting for you."
              : `${total} ${total === 1 ? "thing is" : "things are"} waiting for you.`}
        </p>
      </header>

      <section className="admin-home__section" aria-labelledby="admin-attention">
        <h2 id="admin-attention" className="admin-home__h2">Needs attention</h2>
        <ul className="admin-attention">
          {queues.map((q) => {
            const n = counts[q.key];
            const zero = n === 0;
            return (
              <li key={q.key}>
                <Link to={q.to} className={`admin-attention__row${zero ? " is-clear" : ""}`}>
                  <span className="admin-attention__icon"><AdminIcon name={q.icon} /></span>
                  <span className="admin-attention__n nums">{n === null ? "·" : n}</span>
                  <span className="admin-attention__label">{n === 1 ? q.one : q.many}</span>
                  <span className="admin-attention__go" aria-hidden="true">{zero ? "All clear" : "Review"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="admin-home__section" aria-labelledby="admin-shortcuts">
        <h2 id="admin-shortcuts" className="admin-home__h2">Shortcuts</h2>
        <div className="admin-shortcuts">
          {SHORTCUTS.filter((s) => s.role !== "admin" || isAdmin).map((s) => (
            <Link key={s.to} to={s.to} className="admin-shortcut">
              <AdminIcon name={s.icon} />
              <span>{s.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
