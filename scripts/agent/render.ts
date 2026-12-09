/**
 * Turns PageDocs into the files agents read: static HTML (inside #root,
 * replaced by React on load), Markdown twins, JSON-LD, sitemap, robots,
 * llms.txt, the MCP server card and the Hostinger .htaccess.
 */
import { SITE, socialLabel } from "../../src/content/site";
import { absolute, type PageDoc } from "./pages";

export const MCP_ENDPOINT = "https://gtvfdtydvwmlcgnckobj.supabase.co/functions/v1/mcp";

/* ------------------------------------------------------------ inline */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** **bold**, _italic_, [label](href) → HTML (input is plain text otherwise). */
export function inlineHtml(text: string) {
  return esc(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => {
      const external = /^https?:/.test(href) && !href.startsWith(SITE.url);
      return `<a href="${href}"${external ? ' rel="noopener"' : ""}>${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])_([^_\s][^_]*?)_(?=[\s.,;:!?)]|$)/g, "$1<em>$2</em>");
}

/** Markdown links stay relative in the source; make them absolute for agents. */
const absLinks = (text: string) => text.replace(/\]\((\/[^)\s]*)\)/g, (_m, p: string) => `](${absolute(p)})`);

/* --------------------------------------------------------- site chrome */

export const NAV = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Ministries", href: "/ministries" },
  { label: "Chapters", href: "/chapters" },
  { label: "Events", href: "/events" },
  { label: "Stories", href: "/blog" },
  { label: "Media", href: "/media" },
  { label: "Volunteer", href: "/volunteer" },
  { label: "Invite us", href: "/invite-us" },
  { label: "Contact", href: "/contact" },
];

const LEGAL = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

/* ------------------------------------------------------------- HTML body */

export function bodyHtml(doc: PageDoc) {
  const blocks = doc.blocks
    .map((b) => {
      const parts: string[] = [];
      if (b.heading) parts.push(`<h2>${inlineHtml(b.heading)}</h2>`);
      for (const p of b.paragraphs ?? []) parts.push(`<p>${inlineHtml(p)}</p>`);
      if (b.list?.length) parts.push(`<ul>${b.list.map((li) => `<li>${inlineHtml(li)}</li>`).join("")}</ul>`);
      if (b.quote) {
        parts.push(`<blockquote><p>${esc(b.quote.text)}</p>${b.quote.cite ? `<cite>${esc(b.quote.cite)}</cite>` : ""}</blockquote>`);
      }
      if (b.links?.length) parts.push(`<p>${b.links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join(" · ")}</p>`);
      return parts.length ? `<section>${parts.join("")}</section>` : "";
    })
    .join("");

  const crumbs = doc.parent
    ? `<nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="${doc.parent.path}">${esc(doc.parent.name)}</a> › ${esc(doc.h1)}</nav>`
    : "";

  return (
    `<div class="ssr">` +
    `<header><a href="/"><strong>${SITE.name}</strong></a> — ${SITE.tagline}` +
    `<nav aria-label="Main">${NAV.map((n) => `<a href="${n.href}">${n.label}</a>`).join(" ")}</nav></header>` +
    `<main>${crumbs}<h1>${esc(doc.h1)}</h1>${doc.lead ? `<p>${inlineHtml(doc.lead)}</p>` : ""}${blocks}</main>` +
    `<footer><address>` +
    `<a href="mailto:${SITE.email}">${SITE.email}</a> · ` +
    SITE.phones.map((p) => `<a href="tel:${p.e164}">${p.display}</a>`).join(" · ") +
    `</address>` +
    `<nav aria-label="Site">${LEGAL.map((l) => `<a href="${l.href}">${l.label}</a>`).join(" ")}</nav>` +
    `<p>${SITE.sameAs.map((u) => `<a href="${u}" rel="me noopener">${socialLabel(u)}</a>`).join(" ")}</p>` +
    `</footer></div>`
  );
}

/* --------------------------------------------------------------- Markdown */

export function markdown(doc: PageDoc) {
  const lines: string[] = [`# ${doc.h1}`, ""];
  if (doc.lead) lines.push(`> ${absLinks(doc.lead)}`, "");
  for (const b of doc.blocks) {
    if (b.heading) lines.push(`## ${b.heading}`, "");
    for (const p of b.paragraphs ?? []) lines.push(absLinks(p), "");
    if (b.list?.length) lines.push(...b.list.map((li) => (/^\d+\.\s/.test(li) ? absLinks(li) : `- ${absLinks(li)}`)), "");
    if (b.quote) lines.push(`> ${b.quote.text}${b.quote.cite ? ` — ${b.quote.cite}` : ""}`, "");
    if (b.links?.length) lines.push(b.links.map((l) => `[${l.label}](${absolute(l.href)})`).join(" · "), "");
  }
  lines.push(
    "---",
    "",
    `${SITE.name} · ${SITE.tagline} · [${SITE.email}](mailto:${SITE.email}) · ${SITE.phones.map((p) => `[${p.display}](tel:${p.e164})`).join(" · ")}`,
    "",
    `Canonical page: ${absolute(doc.path)}`,
    "",
  );
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

/* --------------------------------------------------------------- JSON-LD */

export function organizationNode() {
  return {
    "@type": "Organization",
    "@id": `${SITE.url}/#organization`,
    additionalType: "https://schema.org/NGO",
    name: SITE.name,
    alternateName: SITE.alternateName,
    legalName: SITE.legalName,
    url: `${SITE.url}/`,
    logo: { "@type": "ImageObject", url: absolute(SITE.logo) },
    description: SITE.description,
    slogan: "Creative Arts Ministry",
    foundingDate: SITE.foundingDate,
    foundingLocation: { "@type": "Place", name: SITE.foundingLocation },
    address: { "@type": "PostalAddress", addressCountry: SITE.country },
    areaServed: ["Ghana", "United States", "United Kingdom", "Nigeria"],
    email: SITE.email,
    telephone: SITE.phones[0].e164,
    contactPoint: SITE.phones.map((p) => ({
      "@type": "ContactPoint",
      contactType: "general enquiries",
      email: SITE.email,
      telephone: p.e164,
      areaServed: "GH",
      availableLanguage: ["en"],
    })),
    sameAs: [...SITE.sameAs],
    knowsAbout: ["Spoken word poetry", "Christian worship music", "Dance ministry", "Evangelism", "Creative arts"],
    subOrganization: [
      { "@type": "Organization", name: "Scribes Poetry", url: absolute("/ministries/scribes-poetry") },
      { "@type": "Organization", name: "Scribes Worship", url: absolute("/ministries/scribes-worship") },
      { "@type": "Organization", name: "Scribes Khoros", url: absolute("/ministries/scribes-khoros") },
    ],
  };
}

const PAGE_TYPE: Record<PageDoc["kind"], string> = {
  home: "WebPage",
  about: "AboutPage",
  contact: "ContactPage",
  collection: "CollectionPage",
  article: "WebPage",
  event: "WebPage",
  place: "WebPage",
  ministry: "WebPage",
  legal: "WebPage",
  page: "WebPage",
};

/** Pages that carry the full Organization description; others reference it by @id. */
const FULL_ORG = new Set(["/", "/about", "/contact"]);

export function jsonLd(doc: PageDoc) {
  const url = absolute(doc.path);
  const full = FULL_ORG.has(doc.path);
  const crumbs = [{ name: "Home", path: "/" }, ...(doc.parent ? [{ name: doc.parent.name, path: doc.parent.path }] : [])];
  if (doc.path !== "/") crumbs.push({ name: doc.h1, path: doc.path });
  const graph: Record<string, unknown>[] = [
    full
      ? organizationNode()
      : { "@type": "Organization", "@id": `${SITE.url}/#organization`, name: SITE.name, url: `${SITE.url}/`, sameAs: [...SITE.sameAs] },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: `${SITE.url}/`,
      name: SITE.name,
      ...(full ? { description: SITE.description, inLanguage: "en" } : {}),
      publisher: { "@id": `${SITE.url}/#organization` },
    },
    {
      "@type": PAGE_TYPE[doc.kind],
      "@id": `${url}#webpage`,
      url,
      name: doc.title,
      description: doc.description,
      inLanguage: "en",
      isPartOf: { "@id": `${SITE.url}/#website` },
      about: { "@id": `${SITE.url}/#organization` },
      ...(doc.lastmod ? { dateModified: doc.lastmod } : {}),
      ...(doc.image ? { primaryImageOfPage: { "@type": "ImageObject", url: doc.image } } : {}),
      ...(crumbs.length > 1 ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
      ...(doc.schema?.length ? { mainEntity: { "@id": String(doc.schema[0]["@id"]) } } : {}),
    },
    ...(crumbs.length > 1
      ? [{
          "@type": "BreadcrumbList",
          "@id": `${url}#breadcrumb`,
          itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absolute(c.path) })),
        }]
      : []),
    ...(doc.schema ?? []),
  ];
  // "<" escaped so a title can never close the script element.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

/* ----------------------------------------------------------- full page */

const NO_JS_CSS =
  ".ssr{max-width:46rem;margin:0 auto;padding:1.5rem 1rem;font:1rem/1.6 system-ui,sans-serif;color:#17121c}" +
  ".ssr nav a{margin-right:.75rem}.js .ssr{display:none}";

/**
 * Fills the built index.html for one route: page-specific head tags and the
 * readable content inside #root. React replaces #root's content on load,
 * and the inline class hides it first, so visitors with JavaScript never
 * see it; agents and no-JS readers get the text.
 */
export function pageHtml(template: string, doc: PageDoc) {
  const url = absolute(doc.path);
  const mdHref = doc.path === "/" ? "/index.md" : `${doc.path}/index.md`;
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" type="text/markdown" href="${mdHref}" title="Markdown version" />`,
    `<link rel="describedby" type="text/plain" href="/llms.txt" />`,
    `<meta property="og:type" content="${doc.kind === "article" ? "article" : "website"}" />`,
    `<meta property="og:site_name" content="${SITE.name}" />`,
    `<meta property="og:title" content="${esc(doc.title)}" />`,
    `<meta property="og:description" content="${esc(doc.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    ...(doc.image ? [`<meta property="og:image" content="${esc(doc.image)}" />`] : []),
    `<meta name="twitter:card" content="${doc.image ? "summary_large_image" : "summary"}" />`,
    `<script>document.documentElement.classList.add("js")</script>`,
    `<style>${NO_JS_CSS}</style>`,
    `<script type="application/ld+json">${jsonLd(doc)}</script>`,
  ].join("\n    ");

  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(doc.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(doc.description)}" />`)
    .replace("</head>", `    ${head}\n  </head>`)
    .replace(/<div id="root"><\/div>/, `<div id="root">${bodyHtml(doc)}</div>`);
  if (!html.includes('rel="canonical"')) throw new Error(`head injection failed for ${doc.path}`);
  if (!html.includes('class="ssr"')) throw new Error(`#root injection failed for ${doc.path}`);
  return html;
}

/* ----------------------------------------------------------- site files */

export function sitemap(pages: PageDoc[]) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages
    .map(
      (p) =>
        `  <url><loc>${absolute(p.path)}</loc><lastmod>${(p.lastmod ?? today).slice(0, 10)}</lastmod>` +
        `<changefreq>${p.changefreq}</changefreq><priority>${p.priority.toFixed(1)}</priority></url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robots() {
  return [
    `# ${SITE.name} — ${SITE.url}`,
    "# Content Signals (https://contentsignals.org): search and AI answers with",
    "# attribution are welcome; using this content to train AI models is not.",
    "",
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "Disallow: /admin",
    "",
    `Sitemap: ${SITE.url}/sitemap.xml`,
    "",
  ].join("\n");
}

export function llmsTxt(pages: PageDoc[]) {
  const md = (p: PageDoc) => (p.path === "/" ? `${SITE.url}/index.md` : `${absolute(p.path)}/index.md`);
  const entry = (p: PageDoc) => `- [${p.h1}](${md(p)}): ${p.description}`;
  const pick = (paths: string[]) => paths.map((x) => pages.find((p) => p.path === x)).filter(Boolean) as PageDoc[];
  const group = (prefix: string) => pages.filter((p) => p.path.startsWith(prefix));

  const sections: [string, PageDoc[]][] = [
    ["Main pages", pick(["/", "/about", "/ministries", "/project-heal", "/project-move", "/contact"])],
    ["Get involved", pick(["/chapters", "/events", "/volunteer", "/invite-us"])],
    ["Ministries", group("/ministries/")],
    ["Chapters", group("/chapters/")],
    ["Events", group("/events/")],
    ["Stories", pick(["/blog"]).concat(group("/blog/"))],
    ["Optional", pick(["/media", "/privacy", "/terms"])],
  ];

  return [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    `Contact: ${SITE.email} · ${SITE.phones.map((p) => p.display).join(" · ")} (Ghana). Every page below is also available as HTML at the same URL without "/index.md", and as Markdown when requested with "Accept: text/markdown".`,
    "",
    `Agents can also query live events, chapters, ministries and stories through the read-only MCP server at ${MCP_ENDPOINT} (card: ${SITE.url}/.well-known/mcp/server-card.json). Content signals: search=yes, ai-input=yes, ai-train=no.`,
    "",
    ...sections.flatMap(([title, list]) => (list.length ? [`## ${title}`, "", ...list.map(entry), ""] : [])),
  ].join("\n");
}

export function llmsFull(pages: PageDoc[]) {
  return [`# ${SITE.name} — full site text`, "", `> ${SITE.description}`, "", ...pages.map((p) => markdown(p).replace(/^# /, "## ").replace(/\n## /g, "\n### ")).join("\n\n")].join("\n");
}

export const MCP_TOOLS_SUMMARY = [
  "get_organization_info",
  "list_events",
  "get_event",
  "list_chapters",
  "get_chapter",
  "list_ministries",
  "list_blog_posts",
  "get_blog_post",
];

export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "org.scribesglobal/site",
    version: "1.0.0",
    title: SITE.name,
    description: "Read-only info on Scribes Global: ministries, chapters, events, stories, contact details.",
    websiteUrl: `${SITE.url}/`,
    icons: [{ src: absolute(SITE.logo), mimeType: "image/svg+xml" }],
    remotes: [
      {
        type: "streamable-http",
        url: MCP_ENDPOINT,
        supportedProtocolVersions: ["2025-11-25", "2025-06-18", "2025-03-26"],
      },
    ],
    // Not part of the v1 card schema (extra members are allowed); kept for
    // clients and checkers that read the earlier SEP-1649 draft shape.
    endpoint: MCP_ENDPOINT,
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false },
    tools: MCP_TOOLS_SUMMARY,
    _meta: {
      "org.scribesglobal/readOnly": true,
      "org.scribesglobal/contact": SITE.email,
    },
  };
}

export function aiCatalog() {
  return {
    $schema: "https://agent-card.github.io/ai-catalog/schema/v1/ai-catalog.schema.json",
    publisher: { name: SITE.name, url: `${SITE.url}/` },
    entries: [
      {
        identifier: "urn:air:scribesglobal.org:mcp:site",
        type: "application/mcp-server-card+json",
        url: `${SITE.url}/.well-known/mcp/server-card.json`,
      },
    ],
  };
}

/**
 * Hostinger (Apache / LiteSpeed). Order matters:
 *  1. real files (assets, robots.txt, …) are served as-is
 *  2. Accept: text/markdown → the page's index.md
 *  3. /about → about/index.html (prerendered), no trailing-slash redirect
 *  4. anything else → the app shell (client-side routes, admin)
 */
export function htaccess() {
  return `# Generated by scripts/agent-build.mjs — edit there, not here.
Options -MultiViews -Indexes
DirectoryIndex index.html

<IfModule mod_dir.c>
  DirectorySlash Off
</IfModule>

AddType text/markdown .md
AddCharset utf-8 .md .txt
AddType application/json .json

<IfModule mod_rewrite.c>
  RewriteEngine On

  # Markdown for agents that ask for it (Accept: text/markdown)
  RewriteCond %{HTTP_ACCEPT} text/markdown [NC]
  RewriteRule ^$ index.md [L]
  RewriteCond %{HTTP_ACCEPT} text/markdown [NC]
  RewriteCond %{DOCUMENT_ROOT}/$1/index.md -f
  RewriteRule ^(.+?)/?$ $1/index.md [L]

  # /about.md → about/index.md
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{DOCUMENT_ROOT}/$1/index.md -f
  RewriteRule ^(.+)\\.md$ $1/index.md [L]

  # Existing files are served directly
  RewriteCond %{REQUEST_FILENAME} -f
  RewriteRule ^ - [L]

  # Prerendered pages: / → index.html, /about and /about/ → about/index.html
  RewriteRule ^$ index.html [L]
  RewriteCond %{DOCUMENT_ROOT}/$1/index.html -f
  RewriteRule ^(.+?)/?$ $1/index.html [L]

  # Missing files (anything with an extension) are real 404s, not the app
  RewriteRule \\.[A-Za-z0-9]{1,8}$ - [R=404,L]

  # Everything else is a client-side route
  RewriteRule ^ _app.html [L]
</IfModule>

<IfModule mod_headers.c>
  <FilesMatch "\\.(html|md)$">
    Header append Vary "Accept"
    Header add Link "</llms.txt>; rel=\\"describedby\\"; type=\\"text/plain\\""
    Header add Link "</sitemap.xml>; rel=\\"sitemap\\"; type=\\"application/xml\\""
    Header add Link "</.well-known/mcp/server-card.json>; rel=\\"service-desc\\"; type=\\"application/json\\""
  </FilesMatch>
  <FilesMatch "\\.md$">
    Header set Content-Type "text/markdown; charset=utf-8"
    Header set X-Robots-Tag "noindex"
  </FilesMatch>
  <FilesMatch "^server-card\\.json$">
    Header set Access-Control-Allow-Origin "*"
  </FilesMatch>
</IfModule>
`;
}
