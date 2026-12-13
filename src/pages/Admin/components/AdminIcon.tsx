/** Small line icons for the admin navigation (24px grid, stroke-based). */
const PATHS = {
  dashboard: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 4v3h6V4z",
  blog: "M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h6",
  events: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 14h2v2H9z",
  chapters: "M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  ministries: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  videos: "M4 6h12v12H4zM16 10l4-2.5v9L16 14",
  mediaPage: "M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9.5h.01",
  comments: "M5 5h14v10H9l-4 4z",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.8 2.6 3 5.2",
  notices: "M4 10v4h3l6 4V6l-6 4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11",
  moments: "M12 3a9 9 0 1 1-6.4 2.6M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z",
  media: "M12 15V4M8 8l4-4 4 4M5 14v5h14v-5",
  prayer: "M12 21c-4-3-8-6.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 4.5-4 8-8 11z",
  join: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M18 8v6M15 11h6",
  volunteer: "M7 11l3-3 3 2 4-4M4 20l5-5 3 2 8-8M4 4v16h16",
  invitations: "M4 6h16v12H4zM4 7l8 6 8-6",
  signOut: "M14 5H5v14h9M10 12h10M17 9l3 3-3 3",
  slides: "M3 6h13v12H3zM16 10l5-3v10l-5-3M7 10l2.5 2L7 14",
  menu: "M4 7h16M4 12h16M4 17h16",
  expand: "M4 4v16M9 12h11M16 8l4 4-4 4",
  collapse: "M20 4v16M15 12H4M8 8l-4 4 4 4",
  close: "M6 6l12 12M18 6L6 18",
  external: "M14 5h5v5M19 5l-8 8M18 14v5H5V6h5",
} as const;

export type AdminIconName = keyof typeof PATHS;

export default function AdminIcon({ name, className }: { name: AdminIconName; className?: string }) {
  return (
    <svg className={className ?? "admin-icon"} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
