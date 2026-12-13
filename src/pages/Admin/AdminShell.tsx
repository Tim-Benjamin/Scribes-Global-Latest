import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import RequireRole from "./components/RequireRole";
import AdminIcon, { type AdminIconName } from "./components/AdminIcon";
import { useAdminAuth } from "./lib/useAdminAuth";
import { useAttentionCounts, type AttentionCounts } from "./lib/useAttentionCounts";
import { ToastProvider } from "./lib/toast";
import "./admin.css";

type NavItem = {
  to: string;
  label: string;
  icon: AdminIconName;
  end?: boolean;
  role: "staff" | "admin";
  count?: keyof AttentionCounts;
};
type NavSection = { label: string; items: NavItem[] };

const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [{ to: "/admin", label: "Dashboard", icon: "dashboard", end: true, role: "staff" }],
  },
  {
    label: "Content",
    items: [
      { to: "/admin/events", label: "Events", icon: "events", role: "staff" },
      { to: "/admin/registrations", label: "Registrations & RSVPs", icon: "people", role: "staff" },
      { to: "/admin/events-hero", label: "Events hero", icon: "slides", role: "admin" },
      { to: "/admin/blog", label: "Blog posts", icon: "blog", role: "staff" },
      { to: "/admin/chapters", label: "Chapters", icon: "chapters", role: "admin" },
      { to: "/admin/ministries", label: "Ministries", icon: "ministries", role: "admin" },
      { to: "/admin/notices", label: "Notices", icon: "notices", role: "admin" },
      { to: "/admin/moments", label: "Moments", icon: "moments", role: "admin" },
      { to: "/admin/media-page", label: "Media page", icon: "mediaPage", role: "admin" },
      { to: "/admin/videos", label: "Homepage videos", icon: "videos", role: "staff" },
    ],
  },
  {
    label: "Inbox",
    items: [
      { to: "/admin/media", label: "Creative work", icon: "media", role: "staff", count: "media" },
      { to: "/admin/comments", label: "Comments", icon: "comments", role: "staff", count: "comments" },
      { to: "/admin/prayer-requests", label: "Prayer requests", icon: "prayer", role: "admin", count: "prayer" },
      { to: "/admin/chapter-join-requests", label: "Join requests", icon: "join", role: "admin", count: "chapterJoin" },
      { to: "/admin/volunteer-applications", label: "Volunteers", icon: "volunteer", role: "admin", count: "volunteer" },
      { to: "/admin/invitations", label: "Invitations", icon: "invitations", role: "admin", count: "invitations" },
    ],
  },
];

const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super admin",
  administrator: "Administrator",
  editor: "Editor",
  ministry_leader: "Ministry leader",
  member: "Member",
};

function initials(first?: string, last?: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "SG";
}

function AdminShellInner() {
  const { profile, isAdmin, signOut } = useAdminAuth();
  const counts = useAttentionCounts(isAdmin);
  const [menuOpen, setMenuOpen] = useState(false);
  // Desktop sidebar: slim icon rail by default, expandable; the choice is remembered.
  const [expanded, setExpanded] = useState(() => {
    try {
      return localStorage.getItem("sg-admin-nav") === "expanded";
    } catch {
      return false;
    }
  });
  // Rail tooltips live outside the scrolling nav so they're never clipped.
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null);
  const showTip = (e: React.SyntheticEvent<HTMLElement>, label: string) => {
    if (expanded || window.innerWidth <= 960) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ label, top: r.top + r.height / 2, left: r.right + 14 });
  };
  const hideTip = () => setTip(null);
  const toggleExpanded = () =>
    setExpanded((e) => {
      try {
        localStorage.setItem("sg-admin-nav", e ? "rail" : "expanded");
      } catch {
        /* storage unavailable: the choice just isn't remembered */
      }
      return !e;
    });
  const location = useLocation();

  // Close the mobile menu after navigating; Esc closes it too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setMenuOpen(false);
  }

  return (
    <div className={`admin-shell${expanded ? " is-expanded" : " is-rail"}`}>
      <div className="admin-stage" aria-hidden="true">
        <span className="admin-stage__orb admin-stage__orb--a" />
        <span className="admin-stage__orb admin-stage__orb--b" />
        <span className="admin-stage__orb admin-stage__orb--c" />
      </div>

      <header className="admin-topbar">
        <Link to="/admin" className="admin-brand">
          <span className="admin-brand__mark" aria-hidden="true" />
          <span className="admin-brand__name">Scribes <b>Admin</b></span>
        </Link>
        <button
          type="button"
          className="admin-topbar__menu"
          aria-expanded={menuOpen}
          aria-controls="admin-sidebar"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <AdminIcon name={menuOpen ? "close" : "menu"} />
          <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
        </button>
      </header>

      <aside id="admin-sidebar" className={`admin-sidebar${menuOpen ? " is-open" : ""}`} aria-label="Admin">
        <div className="admin-sidebar__top">
          <Link to="/admin" className="admin-brand admin-sidebar__brand" aria-label="Scribes Admin — dashboard">
            <span className="admin-brand__mark" aria-hidden="true" />
            <span className="admin-brand__name">Scribes <b>Admin</b></span>
          </Link>
          <button
            type="button"
            className="admin-sidebar__toggle"
            onClick={toggleExpanded}
            aria-expanded={expanded}
            aria-controls="admin-sidebar"
            title={expanded ? "Collapse menu" : "Expand menu"}
          >
            <AdminIcon name={expanded ? "collapse" : "expand"} />
            <span className="sr-only">{expanded ? "Collapse menu" : "Expand menu"}</span>
          </button>
        </div>

        <nav className="admin-sidebar__nav">
          {NAV_SECTIONS.map((section) => {
            const items = section.items.filter((item) => item.role !== "admin" || isAdmin);
            if (items.length === 0) return null;
            return (
              <div key={section.label} className="admin-sidebar__group">
                <div className="admin-sidebar__group-label">{section.label}</div>
                {items.map((item) => {
                  const n = item.count ? counts[item.count] : null;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) => "admin-sidebar__link" + (isActive ? " admin-sidebar__link--active" : "")}
                      onMouseEnter={(e) => showTip(e, item.label)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(e, item.label)}
                      onBlur={hideTip}
                    >
                      <AdminIcon name={item.icon} />
                      <span className="admin-sidebar__label">{item.label}</span>
                      {n ? (
                        <span className="admin-sidebar__count">
                          {n > 99 ? "99+" : n}
                          <span className="sr-only"> waiting</span>
                        </span>
                      ) : null}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__user">
            <span className="admin-avatar" aria-hidden="true">{initials(profile?.first_name, profile?.last_name)}</span>
            <span className="admin-sidebar__who">
              <span className="admin-sidebar__name">{profile?.first_name} {profile?.last_name}</span>
              <span className="admin-sidebar__role">{ROLE_LABEL[profile?.role ?? ""] ?? profile?.role}</span>
            </span>
          </div>
          <div className="admin-sidebar__foot-actions">
            <a className="admin-sidebar__mini" href="/" target="_blank" rel="noreferrer" title="View site">
              <AdminIcon name="external" /> <span className="admin-sidebar__mini-label">View site</span>
            </a>
            <button type="button" className="admin-sidebar__mini" onClick={signOut} title="Sign out">
              <AdminIcon name="signOut" /> <span className="admin-sidebar__mini-label">Sign out</span>
            </button>
          </div>
        </div>
      </aside>
      {tip ? (
        <div className="admin-rail-tip" style={{ top: tip.top, left: tip.left }} aria-hidden="true">{tip.label}</div>
      ) : null}
      {menuOpen ? <button type="button" className="admin-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} /> : null}

      <main className="admin-main">
        <div className="admin-sheet">
          <Outlet />
        </div>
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
