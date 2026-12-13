import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import ConfirmDialog from "../../components/ConfirmDialog";
import { supabase } from "../../../../lib/supabase/client";
import type { Database } from "../../../../lib/supabase/database.types";
import { adminErrorMessage } from "../../lib/errors";
import { useToast } from "../../lib/useToast";

type Registration = Database["public"]["Tables"]["event_registrations"]["Row"];
type Rsvp = Database["public"]["Tables"]["event_rsvps"]["Row"];
type EventLite = {
  id: number;
  title: string;
  slug: string;
  start_date: string;
  registration_enabled: boolean | null;
  registration_limit: number | null;
  rsvp_enabled: boolean | null;
};

type Tab = "registrations" | "rsvps";
const ALL = "all";

const fmtDate = (iso: string | null | undefined, time = true) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
      }).format(new Date(iso))
    : "";

const ANSWER: Record<string, { label: string; tone: string }> = {
  yes: { label: "Yes", tone: "good" },
  maybe: { label: "Maybe", tone: "pending" },
  no: { label: "No", tone: "neutral" },
};

/** Builds a CSV that Excel and Google Sheets open cleanly. */
function toCsv(headers: string[], rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "event";

export default function EventAttendees() {
  const showToast = useToast();
  const [params, setParams] = useSearchParams();
  const [events, setEvents] = useState<EventLite[]>([]);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [rsvps, setRsvps] = useState<Rsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<{ kind: Tab; id: number; name: string } | null>(null);

  const selected = params.get("event") ?? "";
  const tab: Tab = params.get("tab") === "rsvps" ? "rsvps" : "registrations";
  const setParam = (k: string, v: string) =>
    setParams((p) => {
      const next = new URLSearchParams(p);
      next.set(k, v);
      return next;
    }, { replace: true });

  // Events with registration or RSVP turned on (plus any that already have sign-ups).
  useEffect(() => {
    let active = true;
    supabase
      .from("events")
      .select("id, title, slug, start_date, registration_enabled, registration_limit, rsvp_enabled")
      .order("start_date", { ascending: false })
      .limit(300)
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) setError(adminErrorMessage(err, "Couldn't load events."));
        const list = (data ?? []) as EventLite[];
        setEvents(list);
        if (!params.get("event") && list.length) {
          // Default to the next upcoming event that takes sign-ups, else the latest one.
          const now = Date.now();
          const open = list.filter((e) => e.registration_enabled || e.rsvp_enabled);
          const upcoming = open.filter((e) => new Date(e.start_date).getTime() >= now).sort((a, b) => a.start_date.localeCompare(b.start_date));
          const pick = upcoming[0] ?? open[0] ?? list[0];
          setParam("event", String(pick.id));
        }
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    if (!selected) return;
    setLoading(true);
    let r = supabase.from("event_registrations").select("*").order("registered_at", { ascending: false }).limit(5000);
    let v = supabase.from("event_rsvps").select("*").order("responded_at", { ascending: false }).limit(5000);
    if (selected !== ALL) {
      r = r.eq("event_id", Number(selected));
      v = v.eq("event_id", Number(selected));
    }
    const [rr, vv] = await Promise.all([r, v]);
    const err = rr.error ?? vv.error;
    setError(err ? adminErrorMessage(err, "Couldn't load sign-ups.") : null);
    setRegs((rr.data ?? []) as Registration[]);
    setRsvps((vv.data ?? []) as Rsvp[]);
    setLoading(false);
  }, [selected]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const current = selected && selected !== ALL ? eventById.get(Number(selected)) ?? null : null;
  const showEventCol = selected === ALL;

  const q = query.trim().toLowerCase();
  const match = (...fields: (string | null | undefined)[]) => !q || fields.some((f) => f?.toLowerCase().includes(q));
  const shownRegs = regs.filter((r) => match(r.name, r.email, r.phone, r.chapter, eventById.get(r.event_id)?.title));
  const shownRsvps = rsvps.filter((r) => match(r.name, r.email, r.phone, r.message, eventById.get(r.event_id)?.title));

  const checkedIn = regs.filter((r) => r.attendance_confirmed).length;
  const yes = rsvps.filter((r) => r.response === "yes");
  const maybe = rsvps.filter((r) => r.response === "maybe").length;
  const no = rsvps.filter((r) => r.response === "no").length;
  const guests = yes.reduce((n, r) => n + (r.guests_count ?? 0), 0);

  async function toggleCheckIn(r: Registration) {
    setBusy(r.id);
    const next = !r.attendance_confirmed;
    setRegs((list) => list.map((x) => (x.id === r.id ? { ...x, attendance_confirmed: next } : x)));
    const { error: err } = await supabase.from("event_registrations").update({ attendance_confirmed: next }).eq("id", r.id);
    setBusy(null);
    if (err) {
      setRegs((list) => list.map((x) => (x.id === r.id ? { ...x, attendance_confirmed: !next } : x)));
      showToast(adminErrorMessage(err, "Couldn't update check-in."), "bad");
    }
  }

  async function remove() {
    if (!confirm) return;
    setBusy(confirm.id);
    const table = confirm.kind === "registrations" ? "event_registrations" : "event_rsvps";
    const { error: err } = await supabase.from(table).delete().eq("id", confirm.id);
    setBusy(null);
    if (err) return showToast(adminErrorMessage(err, "Couldn't remove it."), "bad");
    if (confirm.kind === "registrations") setRegs((l) => l.filter((x) => x.id !== confirm.id));
    else setRsvps((l) => l.filter((x) => x.id !== confirm.id));
    setConfirm(null);
    showToast("Removed.", "good");
  }

  function exportCsv() {
    const base = current ? slugify(current.title) : "all-events";
    const ev = (id: number) => eventById.get(id)?.title ?? `Event ${id}`;
    if (tab === "registrations") {
      download(
        `${base}-registrations.csv`,
        toCsv(
          [...(showEventCol ? ["Event"] : []), "Name", "Email", "Phone", "Chapter", "Dietary needs", "Additional info", "Registered", "Checked in"],
          shownRegs.map((r) => [
            ...(showEventCol ? [ev(r.event_id)] : []),
            r.name, r.email, r.phone, r.chapter, r.dietary_needs, r.additional_info, fmtDate(r.registered_at), r.attendance_confirmed ? "Yes" : "No",
          ]),
        ),
      );
    } else {
      download(
        `${base}-rsvps.csv`,
        toCsv(
          [...(showEventCol ? ["Event"] : []), "Name", "Email", "Phone", "Answer", "Guests", "Message", "Responded"],
          shownRsvps.map((r) => [
            ...(showEventCol ? [ev(r.event_id)] : []),
            r.name, r.email, r.phone, ANSWER[r.response ?? ""]?.label ?? "", r.guests_count ?? 0, r.message, fmtDate(r.responded_at),
          ]),
        ),
      );
    }
  }

  async function copyEmails() {
    const list = tab === "registrations" ? shownRegs.map((r) => r.email) : shownRsvps.filter((r) => r.response !== "no").map((r) => r.email);
    const unique = [...new Set(list.filter(Boolean).map((e) => e.trim().toLowerCase()))];
    try {
      await navigator.clipboard.writeText(unique.join(", "));
      showToast(`Copied ${unique.length} email address${unique.length === 1 ? "" : "es"}.`, "good");
    } catch {
      showToast("Couldn't copy. Use Download instead.", "bad");
    }
  }

  const count = tab === "registrations" ? shownRegs.length : shownRsvps.length;

  return (
    <div>
      <PageHeader
        title="Registrations & RSVPs"
        description="Everyone who registered for or answered an RSVP to your events, with all the details they gave."
      />

      <div className="admin-att-top">
        <label className="admin-form-field admin-att-event">
          <span className="admin-form-field__label">Event</span>
          <select className="admin-input" value={selected} onChange={(e) => setParam("event", e.target.value)}>
            <option value={ALL}>All events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title} · {fmtDate(e.start_date, false)}
              </option>
            ))}
          </select>
        </label>
        {current ? (
          <Link className="admin-button admin-button--ghost" to={`/admin/events/${current.id}`}>
            Edit event
          </Link>
        ) : null}
      </div>

      {current && !current.registration_enabled && !current.rsvp_enabled ? (
        <div className="admin-alert">
          Registration and RSVPs are both off for this event, so nobody can sign up yet. Turn them on in <Link to={`/admin/events/${current.id}`}>the event's settings</Link>.
        </div>
      ) : null}

      <div className="admin-att-stats">
        <div className="admin-att-stat">
          <strong className="nums">{regs.length}{current?.registration_limit ? <span> / {current.registration_limit}</span> : null}</strong>
          <span>Registered</span>
        </div>
        <div className="admin-att-stat">
          <strong className="nums">{checkedIn}</strong>
          <span>Checked in</span>
        </div>
        <div className="admin-att-stat">
          <strong className="nums">{yes.length}{guests ? <span> +{guests}</span> : null}</strong>
          <span>RSVP yes{guests ? " (+ guests)" : ""}</span>
        </div>
        <div className="admin-att-stat">
          <strong className="nums">{maybe}</strong>
          <span>Maybe</span>
        </div>
        <div className="admin-att-stat">
          <strong className="nums">{no}</strong>
          <span>Can't come</span>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-pill-group" role="tablist" aria-label="List">
          <button type="button" role="tab" aria-selected={tab === "registrations"} className={`admin-pill${tab === "registrations" ? " admin-pill--active" : ""}`} onClick={() => setParam("tab", "registrations")}>
            Registrations ({regs.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === "rsvps"} className={`admin-pill${tab === "rsvps" ? " admin-pill--active" : ""}`} onClick={() => setParam("tab", "rsvps")}>
            RSVPs ({rsvps.length})
          </button>
        </div>
        <div className="admin-att-tools">
          <input className="admin-input" type="search" placeholder="Search name, email, phone…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
          <button type="button" className="admin-button admin-button--ghost" onClick={copyEmails} disabled={count === 0}>Copy emails</button>
          <button type="button" className="admin-button admin-button--primary admin-button--inline" onClick={exportCsv} disabled={count === 0}>Download (Excel)</button>
        </div>
      </div>

      {error ? <div className="admin-alert admin-alert--error">{error}</div> : null}

      {loading ? (
        <div className="admin-skeleton-rows"><div className="admin-skeleton-row" style={{ height: "10rem" }} /></div>
      ) : count === 0 ? (
        <div className="admin-empty">
          {q ? "Nobody matches that search." : tab === "registrations" ? "No registrations yet." : "No RSVPs yet."}
        </div>
      ) : tab === "registrations" ? (
        <div className="admin-table-wrap">
          <table className="admin-table admin-att-table">
            <thead>
              <tr>
                {showEventCol ? <th>Event</th> : null}
                <th>Name</th>
                <th>Contact</th>
                <th>Chapter</th>
                <th>Dietary needs</th>
                <th>Additional info</th>
                <th>Registered</th>
                <th>Checked in</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {shownRegs.map((r) => (
                <tr key={r.id}>
                  {showEventCol ? <td>{eventById.get(r.event_id)?.title ?? `#${r.event_id}`}</td> : null}
                  <td><strong>{r.name}</strong></td>
                  <td>
                    <a href={`mailto:${r.email}`}>{r.email}</a>
                    {r.phone ? <><br /><a href={`tel:${r.phone.replace(/\s+/g, "")}`}>{r.phone}</a></> : null}
                  </td>
                  <td>{r.chapter || <span className="admin-table__muted">—</span>}</td>
                  <td>{r.dietary_needs || <span className="admin-table__muted">—</span>}</td>
                  <td><p className="admin-table__clamp" title={r.additional_info ?? ""}>{r.additional_info || <span className="admin-table__muted">—</span>}</p></td>
                  <td className="nums">{fmtDate(r.registered_at)}</td>
                  <td>
                    <label className="admin-checkbox">
                      <input type="checkbox" checked={!!r.attendance_confirmed} onChange={() => toggleCheckIn(r)} disabled={busy === r.id} />
                      <span className="sr-only">Checked in</span>
                    </label>
                  </td>
                  <td className="admin-table__actions">
                    <button type="button" className="admin-button admin-button--bad" onClick={() => setConfirm({ kind: "registrations", id: r.id, name: r.name })} aria-label={`Remove ${r.name}`}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table admin-att-table">
            <thead>
              <tr>
                {showEventCol ? <th>Event</th> : null}
                <th>Name</th>
                <th>Contact</th>
                <th>Answer</th>
                <th>Guests</th>
                <th>Message</th>
                <th>Responded</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {shownRsvps.map((r) => {
                const a = ANSWER[r.response ?? ""];
                return (
                  <tr key={r.id}>
                    {showEventCol ? <td>{eventById.get(r.event_id)?.title ?? `#${r.event_id}`}</td> : null}
                    <td><strong>{r.name}</strong></td>
                    <td>
                      <a href={`mailto:${r.email}`}>{r.email}</a>
                      {r.phone ? <><br /><a href={`tel:${r.phone.replace(/\s+/g, "")}`}>{r.phone}</a></> : null}
                    </td>
                    <td>{a ? <span className={`admin-badge admin-badge--${a.tone}`}>{a.label}</span> : "—"}</td>
                    <td className="nums">{r.guests_count ?? 0}</td>
                    <td><p className="admin-table__clamp" title={r.message ?? ""}>{r.message || <span className="admin-table__muted">—</span>}</p></td>
                    <td className="nums">{fmtDate(r.responded_at)}</td>
                    <td className="admin-table__actions">
                      <button type="button" className="admin-button admin-button--bad" onClick={() => setConfirm({ kind: "rsvps", id: r.id, name: r.name })} aria-label={`Remove ${r.name}`}>✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={`Remove ${confirm?.name ?? ""}?`}
        description={confirm?.kind === "registrations" ? "Their registration is deleted and their place is freed up. This can't be undone." : "Their RSVP is deleted. This can't be undone."}
        confirmLabel="Remove"
        busy={busy !== null}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
