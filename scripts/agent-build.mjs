#!/usr/bin/env node
/**
 * Runs after `vite build` (see package.json "build"). Makes scribesglobal.org
 * readable by AI agents and crawlers that don't run JavaScript:
 *
 *   dist/<route>/index.html   real text, one <h1>, canonical, JSON-LD
 *   dist/<route>/index.md     Markdown twin (served for Accept: text/markdown)
 *   dist/_app.html            plain app shell for client-only routes
 *   dist/robots.txt           crawl policy + Content-Signal + Sitemap
 *   dist/sitemap.xml          every public page, including events/posts/chapters
 *   dist/llms.txt (+ llms-full.txt)
 *   dist/.well-known/mcp/server-card.json, dist/.well-known/ai-catalog.json
 *   dist/.htaccess            Hostinger rules (markdown negotiation, Link headers)
 *
 * Events, chapters, stories and ministries are read from Supabase with the
 * public anon key at build time, so rebuild + redeploy after publishing new
 * ones (new items still work in the app straight away). If Supabase can't be
 * reached the build still succeeds, with the static pages only.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createServer, loadEnv } from "vite";

const root = process.cwd();
const dist = join(root, "dist");
const env = loadEnv("production", root, "");

const server = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});

let pages, render, site;
try {
  pages = await server.ssrLoadModule("/scripts/agent/pages.ts");
  render = await server.ssrLoadModule("/scripts/agent/render.ts");
  site = await server.ssrLoadModule("/src/content/site.ts");
} finally {
  await server.close();
}

/* ------------------------------------------------------------ data */

async function rest(path) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set");
  const res = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, authorization: `Bearer ${key}`, accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${await res.text()}`), { status: res.status });
  return res.json();
}

async function loadData() {
  const data = { storageBase: env.VITE_SUPABASE_URL, events: [], chapters: [], posts: [], ministries: [] };
  if (process.env.AGENT_BUILD_OFFLINE) return data;
  // For testing without network: a JSON file shaped like { events, chapters, posts, ministries }.
  if (process.env.AGENT_BUILD_DATA) return { ...data, ...JSON.parse(await readFile(process.env.AGENT_BUILD_DATA, "utf8")) };
  const tasks = {
    events: () => rest("events?select=*&archived_at=is.null&order=start_date.desc&limit=500"),
    chapters: () => rest("chapters?select=*&status=eq.active&order=name&limit=500"),
    posts: () => rest("blog_posts_public?select=*&order=published_at.desc&limit=500"),
    ministries: async () => {
      try {
        return await rest("ministries?select=*&status=eq.active&order=sort_order&limit=100");
      } catch (e) {
        // Before the ministry-pages migration there is no status/sort_order column.
        if (e.status === 400) return rest("ministries?select=*&order=ministry_name&limit=100");
        throw e;
      }
    },
  };
  await Promise.all(
    Object.entries(tasks).map(async ([k, fn]) => {
      try {
        data[k] = await fn();
      } catch (e) {
        // In the automatic daily deploy, stop rather than publish pages with
        // events or stories missing because the database couldn't be reached.
        if (process.env.AGENT_BUILD_STRICT) throw new Error(`[agent-build] ${k}: ${e.message.split("\n")[0]}`);
        console.warn(`[agent-build] ${k}: skipped (${e.message.split("\n")[0]})`);
      }
    }),
  );
  return data;
}

/* ------------------------------------------------------------ write */

async function put(rel, content) {
  const file = join(dist, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}

// Re-runs (npm run build:agents) start again from the pristine shell saved as _app.html.
let template = await readFile(join(dist, "index.html"), "utf8");
if (template.includes('class="ssr"')) template = await readFile(join(dist, "_app.html"), "utf8").catch(() => template);
if (!template.includes('<div id="root"></div>')) {
  throw new Error("[agent-build] dist/index.html has no empty #root — run after a fresh `vite build`.");
}

const data = await loadData();
const statics = pages.staticPages();
const dynamics = pages.dataPages(data);
pages.linkCollections(statics, dynamics);
const all = [...statics, ...dynamics];

// The untouched shell, for routes that only exist client-side.
await put("_app.html", template);

for (const doc of all) {
  const dir = doc.path === "/" ? "" : doc.path.replace(/^\//, "");
  await put(join(dir, "index.html"), render.pageHtml(template, doc));
  await put(join(dir, "index.md"), render.markdown(doc));
}

await put("robots.txt", render.robots());
await put("sitemap.xml", render.sitemap(all));
await put("llms.txt", render.llmsTxt(all));
await put("llms-full.txt", render.llmsFull(all));
await put(".well-known/mcp/server-card.json", JSON.stringify(render.serverCard(), null, 2) + "\n");
await put(".well-known/ai-catalog.json", JSON.stringify(render.aiCatalog(), null, 2) + "\n");
await put(".htaccess", render.htaccess());

// Keep the MCP server's copy of the site facts in step with src/content/site.ts.
const { SITE } = site;
const mcpSite = `// Generated by scripts/agent-build.mjs from src/content/site.ts — do not edit.
export const SITE = ${JSON.stringify(
  {
    ...SITE,
    ministries: [
      { name: "Scribes Poetry", slug: "scribes-poetry", summary: "Spoken word and poetry ministry; the first ministry, meeting since 22 May 2017." },
      { name: "Scribes Worship", slug: "scribes-worship", summary: "Music and worship ministry making room to fellowship with God through song." },
      { name: "Scribes Khoros", slug: "scribes-khoros", summary: "Dance and movement ministry interpreting Scripture through worship in motion." },
    ],
    initiatives: [
      { name: "Project H.E.A.L", url: `${SITE.url}/project-heal`, summary: "Help, Educate And Love: outreach to children's homes, schools and communities in need." },
      { name: "Project MOVE", url: `${SITE.url}/project-move`, summary: "Ministry, Outreach, Voice, Equipment: raising funds for sound equipment.", give: SITE.donateUrl },
    ],
    howToHelp: {
      volunteer: `${SITE.url}/volunteer`,
      invite: `${SITE.url}/invite-us`,
      joinChapter: `${SITE.url}/chapters`,
      give: SITE.donateUrl,
      contact: `${SITE.url}/contact`,
    },
  },
  null,
  2,
)} as const;

export const PAGES = ${JSON.stringify(statics.map((p) => ({ path: p.path, title: p.h1, description: p.description })), null, 2)};
`;
await writeFile(join(root, "supabase/functions/mcp/site.ts"), mcpSite);

console.log(
  `[agent-build] ${all.length} pages (${statics.length} static, ${data.events.length} events, ${data.chapters.length} chapters, ` +
    `${data.posts.length} posts, ${dynamics.filter((d) => d.path.startsWith("/ministries/")).length} ministries) + robots, sitemap, llms.txt, MCP card, .htaccess`,
);
