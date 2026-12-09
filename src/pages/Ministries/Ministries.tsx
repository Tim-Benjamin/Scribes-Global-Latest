import MinistriesHero from "./sections/MinistriesHero";
import MinistriesManifesto from "./sections/MinistriesManifesto";
import MinistriesIndex from "./sections/MinistriesIndex";
import MinistryScene from "./sections/MinistryScene";
import MinistriesInterlude from "./sections/MinistriesInterlude";
import MinistriesCalling from "./sections/MinistriesCalling";
import { useMemo } from "react";
import { MINISTRIES, type Ministry, type MinistryTheme } from "../../content/ministries";
import { useMinistries } from "../../hooks/useMinistry";
import { ministryAssetUrl, ministryPath, type MinistryRow } from "../../lib/supabase/queries/ministries";
import "./ministries.css";

const THEMES: MinistryTheme[] = ["purple", "cyan", "magenta"];

/** Maps an admin-managed ministry onto the page's display shape. */
function fromRow(row: MinistryRow, i: number): Ministry {
  const fallback = MINISTRIES.find((m) => m.to === ministryPath(row));
  const theme = (THEMES as string[]).includes(row.theme) ? (row.theme as MinistryTheme) : THEMES[i % 3];
  return {
    id: row.slug,
    number: String(i + 1).padStart(2, "0"),
    name: row.ministry_name,
    short: row.short_name || row.ministry_name.replace(/^Scribes\s+/i, ""),
    discipline: row.discipline ?? fallback?.discipline ?? "",
    description: row.description ?? fallback?.description ?? "",
    statement: row.tagline ?? fallback?.statement ?? "",
    theme,
    image: ministryAssetUrl(row.image) ?? fallback?.image ?? "",
    to: ministryPath(row),
  };
}

/**
 * Ministries — paper → night → paper → purple → cyan → magenta → night → paper.
 * All copy lives in src/content/ministries.ts.
 */
export default function Ministries() {
  const { ministries: rows, loading } = useMinistries();
  // Admin-managed list once loaded; the built-in three until then (or if the DB has none).
  const ministries = useMemo(
    () => (!loading && rows.length ? rows.map(fromRow) : MINISTRIES),
    [rows, loading],
  );

  return (
    <div className="page-ministries">
      <MinistriesHero />
      <MinistriesManifesto />
      <MinistriesIndex ministries={ministries} />
      {ministries.map((m, i) => (
        <MinistryScene key={m.id} ministry={m} index={i} total={ministries.length} />
      ))}
      <MinistriesInterlude />
      <MinistriesCalling />
    </div>
  );
}
