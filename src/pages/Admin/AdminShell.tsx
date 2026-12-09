import { NavLink, Outlet } from "react-router-dom";
import RequireRole from "./components/RequireRole";
import { useAdminAuth } from "./lib/useAdminAuth";
import { ToastProvider } from "./lib/toast";
import "./admin.css";

type NavItem = { to: string; label: string; end?: boolean; role: "staff" | "admin" };
type NavSection = { label: string; items: NavItem[] };

const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [{ to: "/admin", label: "Dashboard", end: true, role: "staff" }],
  },
  {
    label: "Content",
    items: [
      { to: "/admin/blog", label: "Blog posts", role: "staff" },
      { to: "/admin/events", label: "Events", role: "staff" },
      { to: "/admin/chapters", label: "Chapters", role: "admin" },
      { to: "/admin/ministries", label: "Ministries", role: "admin" },
      { to: "/admin/videos", label: "Homepage videos", role: "staff" },
    ],
  },
  {
    label: "Moderation",
    items: [
      { to: "/admin/comments", label: "Comments", role: "staff" },
      { to: "/admin/media", label: "Media submissions", role: "staff" },
      { to: "/admin/prayer-requests", label: "Prayer requests", role: "admin" },
      { to: "/admin/chapter-join-requests", label: "Chapter join requests", role: "admin" },
      { to: "/admin/volunteer-applications", label: "Volunteer applications", role: "admin" },
      { to: "/admin/invitations", label: "Invitation requests", role: "admin" },
    ],
  },
];

function AdminShellInner() {
  const { profile, isAdmin, signOut } = useAdminAuth();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">Scribes Global</div>
        <nav className="admin-sidebar__nav">
          {NAV_SECTIONS.map((section) => {
            const items = section.items.filter((item) => item.role !== "admin" || isAdmin);
            if (items.length === 0) return null;
            return (
              <div key={section.label} className="admin-sidebar__group">
                <div className="admin-sidebar__group-label">{section.label}</div>
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      "admin-sidebar__link" + (isActive ? " admin-sidebar__link--active" : "")
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__user">
            {profile?.first_name} {profile?.last_name}
            <span className="admin-sidebar__role">{profile?.role}</span>
          </div>
          <button type="button" className="admin-button admin-button--ghost" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}

export default function AdminShell() {
  return (
    <RequireRole role="staff">
      <ToastProvider>
        <AdminShellInner />
      </ToastProvider>
    </RequireRole>
  );
}
