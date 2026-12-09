/**
 * WebMCP: tools for AI agents running in the visitor's browser.
 *
 * Registered once on page load. They read the same public data the site
 * shows (RLS applies) and can move the visitor to a page — nothing here
 * submits a form or changes data. The spec is still a draft: newer drafts
 * use document.modelContext, earlier ones navigator.modelContext, so the
 * tools are registered on whichever the browser exposes.
 */
import { supabase } from "./supabase/client";
import { SITE } from "../content/site";

type JsonSchema = Record<string, unknown>;
type ToolResult = { content: { type: "text"; text: string }[] };

interface WebMcpTool {
  name: string;
  title?: string;
  description: string;
  inputSchema: JsonSchema;
  annotations?: Record<string, boolean>;
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
}

interface ModelContext {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => unknown;
}

const PAGES: Record<string, string> = {
  home: "/",
  about: "/about",
  ministries: "/ministries",
  "project-heal": "/project-heal",
  "project-move": "/project-move",
  chapters: "/chapters",
  events: "/events",
  blog: "/blog",
  media: "/media",
  volunteer: "/volunteer",
  "invite-us": "/invite-us",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
};

const READ_ONLY = { readOnlyHint: true };
const text = (value: unknown): ToolResult => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});
const url = (path: string) => `${SITE.url}${path}`;

function tools(navigate: (path: string) => void): WebMcpTool[] {
  return [
    {
      name: "get_scribes_global_info",
      title: "About Scribes Global",
      description:
        "Who Scribes Global is (a creative arts ministry: poetry, worship, dance), when it was founded, its contact email and phone numbers, social profiles and the main pages of this site.",
      inputSchema: { type: "object", properties: {} },
      annotations: READ_ONLY,
      execute: async () =>
        text({
          name: SITE.name,
          description: SITE.description,
          founded: SITE.foundingDate,
          email: SITE.email,
          phones: SITE.phones.map((p) => p.display),
          social: SITE.sameAs,
          pages: Object.fromEntries(Object.entries(PAGES).map(([k, v]) => [k, url(v)])),
        }),
    },
    {
      name: "list_scribes_events",
      title: "List events",
      description: "Scribes Global events, soonest first. status: upcoming (default), ongoing, past or all.",
      inputSchema: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["upcoming", "ongoing", "past", "all"], default: "upcoming" },
          limit: { type: "integer", minimum: 1, maximum: 20, default: 6 },
        },
      },
      annotations: READ_ONLY,
      execute: async (input) => {
        const status = String(input.status ?? "upcoming");
        let q = supabase
          .from("events")
          .select("title, slug, start_date, end_date, location, event_type, status")
          .is("archived_at", null)
          .order("start_date", { ascending: status !== "past" })
          .limit(Math.min(Number(input.limit) || 6, 20));
        if (status !== "all") q = q.eq("status", status as "upcoming" | "ongoing" | "past");
        const { data, error } = await q;
        if (error) return text(`Could not load events: ${error.message}`);
        return text((data ?? []).map((e) => ({ ...e, url: url(`/events/${e.slug}`) })));
      },
    },
    {
      name: "find_scribes_chapters",
      title: "Find chapters",
      description: "Active Scribes Global chapters. Optionally filter by a place or university name.",
      inputSchema: {
        type: "object",
        properties: { location: { type: "string", description: "e.g. Legon, Kumasi, Cape Coast" } },
      },
      annotations: READ_ONLY,
      execute: async (input) => {
        const { data, error } = await supabase
          .from("chapters")
          .select("name, slug, location, is_campus, campus_university, meeting_schedule")
          .eq("status", "active")
          .order("name");
        if (error) return text(`Could not load chapters: ${error.message}`);
        const term = String(input.location ?? "").trim().toLowerCase();
        const rows = (data ?? []).filter(
          (c) => !term || [c.name, c.location, c.campus_university].some((v) => v?.toLowerCase().includes(term)),
        );
        return text(rows.map((c) => ({ ...c, url: url(`/chapters/${c.slug}`) })));
      },
    },
    {
      name: "list_scribes_ministries",
      title: "List ministries",
      description: "The creative ministries of Scribes Global and their pages.",
      inputSchema: { type: "object", properties: {} },
      annotations: READ_ONLY,
      execute: async () => {
        const { data } = await supabase.from("ministries").select("ministry_name, slug, description").order("ministry_name");
        return text((data ?? []).map((m) => ({ ...m, url: url(`/ministries/${m.slug}`) })));
      },
    },
    {
      name: "open_scribes_page",
      title: "Open a page",
      description:
        "Take the visitor to a page of this site, e.g. 'invite-us' to invite Scribes Global to an event, 'volunteer' to apply, 'chapters', 'events' or 'contact'. The visitor fills in and sends any form themselves.",
      inputSchema: {
        type: "object",
        properties: { page: { type: "string", enum: Object.keys(PAGES) } },
        required: ["page"],
      },
      execute: async (input) => {
        const path = PAGES[String(input.page)];
        if (!path) return text(`Unknown page. Choose one of: ${Object.keys(PAGES).join(", ")}`);
        navigate(path);
        return text(`Opened ${url(path)}`);
      },
    },
  ];
}

/** Call once at startup. Safe in browsers without WebMCP (does nothing). */
export function registerWebMcpTools(navigate: (path: string) => void) {
  if (typeof window === "undefined") return;
  const contexts = new Set<ModelContext>();
  const nav = (navigator as unknown as { modelContext?: ModelContext }).modelContext;
  const doc = (document as unknown as { modelContext?: ModelContext }).modelContext;
  for (const ctx of [nav, doc]) if (ctx && typeof ctx.registerTool === "function") contexts.add(ctx);
  if (!contexts.size) return;

  for (const ctx of contexts) {
    for (const tool of tools(navigate)) {
      try {
        const pending = ctx.registerTool(tool);
        if (pending instanceof Promise) pending.catch((e) => console.warn("[webmcp]", tool.name, e));
      } catch (e) {
        console.warn("[webmcp] could not register", tool.name, e);
      }
    }
  }
}
