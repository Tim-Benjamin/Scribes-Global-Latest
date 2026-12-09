// Scribes Global — public, read-only MCP server (Streamable HTTP, stateless).
//
//   Endpoint:  https://gtvfdtydvwmlcgnckobj.supabase.co/functions/v1/mcp
//   Card:      https://scribesglobal.org/.well-known/mcp/server-card.json
//
// Lets AI agents look up what visitors can already see on scribesglobal.org:
// who Scribes Global is, its ministries, chapters, events and blog posts.
// It never writes anything and uses the anon key, so Row Level Security
// applies exactly as it does for the website.
//
// Deploy with verify_jwt = false (anonymous MCP clients send no JWT).

import { createClient } from "npm:@supabase/supabase-js@2";
import { SITE, PAGES } from "./site.ts";

const SERVER_INFO = { name: "scribes-global", title: "Scribes Global", version: "1.0.0" };
const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_ANON_KEY")!,
  { auth: { persistSession: false } },
);

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id, authorization, apikey, x-client-info",
  "access-control-allow-methods": "POST, GET, OPTIONS",
  "access-control-expose-headers": "mcp-protocol-version",
};

// ---------------------------------------------------------------- tools

type Json = Record<string, unknown>;
type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Json;
  run: (args: Json) => Promise<unknown>;
};

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const limitArg = (args: Json, fallback = 10) =>
  Math.min(Math.max(Number(args.limit ?? fallback) || fallback, 1), 50);

const pageUrl = (path: string) => `${SITE.url}${path}`;

function fail(message: string): never {
  throw Object.assign(new Error(message), { toolError: true });
}

async function rows<T>(q: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) fail(`Database error: ${error.message}`);
  return data as T;
}

function trimText(text: unknown, max = 600) {
  const s = String(text ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

const TOOLS: Tool[] = [
  {
    name: "get_organization_info",
    title: "About Scribes Global",
    description:
      "Who Scribes Global is: mission, founding, ministries, contact email and phone numbers, social profiles, and links to the main pages of scribesglobal.org.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: async () => ({ ...SITE, pages: PAGES.map((p) => ({ ...p, url: pageUrl(p.path) })) }),
  },
  {
    name: "list_events",
    title: "List events",
    description:
      "Scribes Global gatherings (poetry nights, worship experiences, conferences, outreach). Filter by status; returns title, dates, location, type, registration flags and the event page URL.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["upcoming", "ongoing", "past", "cancelled", "all"], default: "upcoming" },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
      },
      additionalProperties: false,
    },
    run: async (args) => {
      const status = String(args.status ?? "upcoming");
      let q = db
        .from("events")
        .select("title, slug, description, event_type, status, start_date, end_date, location, virtual_link, registration_enabled, rsvp_enabled, featured")
        .is("archived_at", null)
        .order("start_date", { ascending: status !== "past" })
        .limit(limitArg(args));
      if (status !== "all") q = q.eq("status", status);
      const data = await rows<Json[]>(q);
      return data.map((e) => ({ ...e, description: trimText(e.description, 300), url: pageUrl(`/events/${e.slug}`) }));
    },
  },
  {
    name: "get_event",
    title: "Get an event",
    description: "Full details of one event by its slug (from list_events or an /events/<slug> URL).",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", description: "Event slug, e.g. scripts-on-scrolls-2026" } },
      required: ["slug"],
      additionalProperties: false,
    },
    run: async (args) => {
      const data = await rows<Json | null>(
        db.from("events")
          .select("title, slug, description, event_type, status, start_date, end_date, location, virtual_link, latitude, longitude, registration_enabled, rsvp_enabled, registration_limit, registration_count")
          .eq("slug", String(args.slug ?? ""))
          .is("archived_at", null)
          .maybeSingle(),
      );
      if (!data) fail(`No event found with slug "${args.slug}".`);
      return { ...data, description: trimText(data.description, 4000), url: pageUrl(`/events/${data.slug}`) };
    },
  },
  {
    name: "list_chapters",
    title: "List chapters",
    description:
      "Active Scribes Global chapters (campus and community) with location, meeting schedule and page URL. Use to find a chapter near someone.",
    inputSchema: {
      type: "object",
      properties: {
        campus_only: { type: "boolean", description: "Only university/campus chapters", default: false },
        location: { type: "string", description: "Optional text to match against the chapter's location or university" },
      },
      additionalProperties: false,
    },
    run: async (args) => {
      let q = db
        .from("chapters")
        .select("name, slug, location, is_campus, campus_university, meeting_schedule, description")
        .eq("status", "active")
        .order("name");
      if (args.campus_only) q = q.eq("is_campus", true);
      const term = String(args.location ?? "").trim();
      if (term) {
        const safe = term.replace(/[%_,()]/g, " ");
        q = q.or(`location.ilike.%${safe}%,campus_university.ilike.%${safe}%,name.ilike.%${safe}%`);
      }
      const data = await rows<Json[]>(q);
      return data.map((c) => ({ ...c, description: trimText(c.description, 300), url: pageUrl(`/chapters/${c.slug}`) }));
    },
  },
  {
    name: "get_chapter",
    title: "Get a chapter",
    description: "Details of one active chapter by slug, including its public contact person, email and phone if listed.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
      additionalProperties: false,
    },
    run: async (args) => {
      const data = await rows<Json | null>(
        db.from("chapters")
          .select("name, slug, location, is_campus, campus_university, meeting_schedule, description, about_text, contact_person, contact_email, contact_phone")
          .eq("slug", String(args.slug ?? ""))
          .eq("status", "active")
          .maybeSingle(),
      );
      if (!data) fail(`No active chapter found with slug "${args.slug}".`);
      return { ...data, about_text: trimText(data.about_text, 4000), url: pageUrl(`/chapters/${data.slug}`) };
    },
  },
  {
    name: "list_ministries",
    title: "List ministries",
    description: "The creative ministries of Scribes Global (e.g. Scribes Poetry, Scribes Worship, Scribes Khoros) with summaries and page URLs.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: async () => {
      // Richer columns exist once the ministry-pages migration is applied.
      const rich = await db
        .from("ministries")
        .select("ministry_name, slug, short_name, discipline, tagline, description")
        .eq("status", "active")
        .order("sort_order");
      const data = rich.error
        ? await rows<Json[]>(db.from("ministries").select("ministry_name, slug, description").order("ministry_name"))
        : (rich.data as Json[]);
      const list = data.length ? data : SITE.ministries.map((m) => ({ ministry_name: m.name, slug: m.slug, description: m.summary }));
      return list.map((m) => ({ ...m, url: pageUrl(`/ministries/${m.slug}`) }));
    },
  },
  {
    name: "list_blog_posts",
    title: "List blog posts",
    description: "Recently published stories and reflections from the Scribes Global blog, newest first.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Optional category to filter by" },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
      },
      additionalProperties: false,
    },
    run: async (args) => {
      let q = db
        .from("blog_posts_public")
        .select("title, slug, excerpt, category, author_name, published_at, reading_time")
        .order("published_at", { ascending: false })
        .limit(limitArg(args));
      if (args.category) q = q.ilike("category", String(args.category));
      const data = await rows<Json[]>(q);
      return data.map((p) => ({ ...p, url: pageUrl(`/blog/${p.slug}`) }));
    },
  },
  {
    name: "get_blog_post",
    title: "Get a blog post",
    description: "The full text of one published blog post by slug.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
      additionalProperties: false,
    },
    run: async (args) => {
      const data = await rows<Json | null>(
        db.from("blog_posts_public")
          .select("title, slug, excerpt, content, category, tags, author_name, published_at, reading_time")
          .eq("slug", String(args.slug ?? ""))
          .maybeSingle(),
      );
      if (!data) fail(`No published post found with slug "${args.slug}".`);
      return { ...data, content: trimText(data.content, 20000), url: pageUrl(`/blog/${data.slug}`) };
    },
  },
];

const TOOL_LIST = TOOLS.map(({ name, title, description, inputSchema }) => ({
  name,
  title,
  description,
  inputSchema,
  annotations: { title, ...READ_ONLY },
}));

// ---------------------------------------------------------------- JSON-RPC

type RpcRequest = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Json };

const rpcResult = (id: RpcRequest["id"], result: unknown) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id: RpcRequest["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function handle(msg: RpcRequest) {
  const isNotification = msg.id === undefined;
  switch (msg.method) {
    case "initialize": {
      const requested = String(msg.params?.protocolVersion ?? "");
      return rpcResult(msg.id, {
        protocolVersion: SUPPORTED_VERSIONS.includes(requested) ? requested : SUPPORTED_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions:
          "Read-only information about Scribes Global, a creative arts ministry (poetry, worship, dance) founded in Ghana in 2017. Start with get_organization_info. To invite the ministry, volunteer or give, send people to the URLs it returns; this server cannot submit forms.",
      });
    }
    case "ping":
      return rpcResult(msg.id, {});
    case "tools/list":
      return rpcResult(msg.id, { tools: TOOL_LIST });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) return rpcError(msg.id, -32602, `Unknown tool: ${name}`);
      try {
        const out = await tool.run((msg.params?.arguments as Json) ?? {});
        return rpcResult(msg.id, {
          content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
          structuredContent: Array.isArray(out) ? { items: out } : (out as Json),
          isError: false,
        });
      } catch (e) {
        const text = e instanceof Error ? e.message : "Tool failed.";
        return rpcResult(msg.id, { content: [{ type: "text", text }], isError: true });
      }
    }
    default:
      if (isNotification) return null; // e.g. notifications/initialized
      return rpcError(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  if (req.method === "GET") {
    // No server-initiated stream; plain GETs get a short description.
    if ((req.headers.get("accept") ?? "").includes("text/event-stream")) {
      return new Response(null, { status: 405, headers: { ...CORS, allow: "POST, OPTIONS" } });
    }
    return Response.json(
      { ...SERVER_INFO, transport: "streamable-http", endpoint: `${Deno.env.get("SUPABASE_URL")}/functions/v1/mcp`, card: `${SITE.url}/.well-known/mcp/server-card.json` },
      { headers: CORS },
    );
  }

  if (req.method !== "POST") return new Response(null, { status: 405, headers: { ...CORS, allow: "POST, GET, OPTIONS" } });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(rpcError(null, -32700, "Parse error"), { status: 400, headers: CORS });
  }

  const batch = Array.isArray(body) ? body : [body];
  const results = (await Promise.all(batch.map((m) => handle(m as RpcRequest)))).filter(Boolean);
  const headers = { ...CORS, "mcp-protocol-version": SUPPORTED_VERSIONS[0] };
  if (!results.length) return new Response(null, { status: 202, headers });
  return Response.json(Array.isArray(body) ? results : results[0], { headers });
});
