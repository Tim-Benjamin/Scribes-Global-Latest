/**
 * Agent-readable descriptions of every public page, built from the same
 * content modules the React pages render. Used at build time to write:
 *   - dist/<route>/index.html  (real HTML text inside #root, JSON-LD, canonical)
 *   - dist/<route>/index.md    (Markdown twin, served for Accept: text/markdown)
 *   - sitemap.xml, llms.txt
 *
 * Inline text may use **bold**, _italic_ and [label](href).
 */
import { SITE, CONTACT_PAGE, PRIVACY_PAGE, TERMS_PAGE, socialLabel } from "../../src/content/site";
import { HOME_ABOUT, HOME_VALUES, HOME_NEWSLETTER } from "../../src/content/home";
import {
  ABOUT_HERO, ABOUT_WHO, ABOUT_BIBLICAL, ABOUT_DIRECTION, ABOUT_MINISTRIES,
  ABOUT_CHAPTERS, ABOUT_WORLD, ABOUT_FINAL,
} from "../../src/content/about";
import { MINISTRIES_HERO, MINISTRIES_MANIFESTO, MINISTRIES, MINISTRIES_CALLING } from "../../src/content/ministries";
import {
  HEAL_HERO, HEAL_PILLARS, HEAL_INITIATIVE, HEAL_PROJECTS, HEAL_PROJECTS_HEAD, HEAL_CTA, type RichText,
} from "../../src/content/project-heal";
import {
  MOVE_HERO, MOVE_MEANING, MOVE_WHY, MOVE_VIDEO_SECTION, MOVE_GIVE, MOVE_FINAL, MOVE_DONATION_URL, type Run,
} from "../../src/content/project-move";
import { VOLUNTEER_HERO, VOLUNTEER_PURPOSE, VOLUNTEER_FINAL } from "../../src/content/volunteer";
import { INVITE_HERO, INVITE_STEPS, INVITE_INTRO, EVENT_TYPES, PERFORMANCE_TYPES, INVITE_FINAL } from "../../src/content/invite-us";
import { EVENTS_HERO, EVENTS_CTA, SIGNATURE_EVENTS } from "../../src/content/events";
import { CHAPTERS_HERO, CHAPTERS_CTA } from "../../src/content/chapters";
import { MEDIA_HERO } from "../../src/content/media";
import { BLOG_INDEX } from "../../src/content/blog";

/* ------------------------------------------------------------------ types */

export interface Block {
  heading?: string;
  paragraphs?: string[];
  list?: string[];
  quote?: { text: string; cite?: string };
  links?: { label: string; href: string }[];
}

export type PageKind = "home" | "about" | "contact" | "collection" | "article" | "event" | "place" | "ministry" | "legal" | "page";

export interface PageDoc {
  path: string;
  /** <title> */
  title: string;
  /** meta description, ≤ ~160 chars */
  description: string;
  h1: string;
  lead?: string;
  blocks: Block[];
  kind: PageKind;
  /** Extra schema.org nodes for this page (Event, BlogPosting, …). */
  schema?: Record<string, unknown>[];
  image?: string | null;
  lastmod?: string;
  priority: number;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  /** Where the page sits in the site, for breadcrumbs. */
  parent?: { name: string; path: string };
  /** Events only: still to come (or happening now). */
  upcoming?: boolean;
  /** Events only: start date, for ordering. */
  start?: string;
}

/* ------------------------------------------------------------- helpers */

const oneLine = (s: string) => s.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim();
const rich = (r: RichText) => r.map((x) => (typeof x === "string" ? x : `**${x.strong}**`)).join("");
const runs = (r: Run[]) => r.map((x) => (x.strong ? `**${x.text}**` : x.text)).join("");
const clip = (s: string, n = 158) => {
  const t = oneLine(s.replace(/\*\*|__|_(?=\S)|(?<=\S)_/g, ""));
  return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : t;
};
export const absolute = (path: string) => (/^https?:/.test(path) ? path : `${SITE.url}${path}`);

/* ----------------------------------------------------------- static pages */

export function staticPages(): PageDoc[] {
  const ministries = ABOUT_MINISTRIES.items;

  const home: PageDoc = {
    path: "/",
    kind: "home",
    title: `${SITE.name} — ${SITE.tagline}`,
    description: clip(HOME_ABOUT.statement),
    h1: `${SITE.name}: a creative arts ministry where faith becomes expression`,
    lead: HOME_ABOUT.statement,
    priority: 1,
    changefreq: "weekly",
    blocks: [
      {
        heading: HOME_ABOUT.title,
        paragraphs: [
          ...ABOUT_WHO.paragraphs.slice(1, 3),
          `There are also Scribes communities beyond Ghana: ${ABOUT_WORLD.items.map((w) => w.name).join(", ")}.`,
          `Our values: ${HOME_VALUES.join(", ")}.`,
        ],
      },
      {
        heading: "Our mission",
        paragraphs: [ABOUT_DIRECTION.mission.lead],
        links: [{ label: "Read our full story", href: "/about" }],
      },
      {
        heading: "Our ministries",
        list: ministries.map((m) => `[${m.title}](${m.to}) — ${m.description}`),
      },
      {
        heading: "Outreach initiatives",
        list: [
          `[Project H.E.A.L](/project-heal) — Help, Educate And Love: outreach to children's homes, schools and communities in need.`,
          `[Project MOVE](/project-move) — Ministry, Outreach, Voice, Equipment: equipping the ministry with sound gear for meetings and outreach.`,
        ],
      },
      {
        heading: "Get involved",
        list: [
          "[Find a chapter](/chapters)",
          "[Upcoming events](/events)",
          "[Volunteer](/volunteer)",
          "[Invite Scribes Global to your event](/invite-us)",
          "[Stories from the blog](/blog)",
          "[Watch and listen](/media)",
        ],
      },
      { heading: HOME_NEWSLETTER.title, paragraphs: [HOME_NEWSLETTER.copy] },
    ],
  };

  const about: PageDoc = {
    path: "/about",
    kind: "about",
    title: `About ${SITE.name} — mission, vision and story`,
    description: clip(ABOUT_HERO.description + " Founded 22 May 2017."),
    h1: `About ${SITE.name}`,
    lead: `${ABOUT_HERO.description} ${ABOUT_HERO.established}.`,
    priority: 0.9,
    changefreq: "monthly",
    blocks: [
      {
        heading: "What SCRIBES stands for",
        paragraphs: [ABOUT_HERO.acronym.map(([a, b]) => `**${a}**${b}`).join("")],
        list: [...ABOUT_HERO.identities],
      },
      { heading: "Who we are", paragraphs: [...ABOUT_WHO.paragraphs] },
      {
        heading: `Biblical perspective (${ABOUT_BIBLICAL.kicker})`,
        paragraphs: ABOUT_BIBLICAL.paragraphs.map((p) => p.text),
        quote: { text: ABOUT_BIBLICAL.quote.replace(/^"|"$/g, ""), cite: ABOUT_BIBLICAL.cite.replace(/^—\s*/, "") },
      },
      {
        heading: `Mission (${ABOUT_DIRECTION.mission.refs})`,
        paragraphs: [ABOUT_DIRECTION.mission.lead, ...ABOUT_DIRECTION.mission.points.map((p) => `**${p.label}.** ${p.copy}`)],
      },
      {
        heading: `Vision (${ABOUT_DIRECTION.vision.refs})`,
        paragraphs: [ABOUT_DIRECTION.vision.lead, ABOUT_DIRECTION.vision.copy],
      },
      {
        heading: "Our ministries",
        paragraphs: [ABOUT_MINISTRIES.intro],
        list: ministries.map((m) => `[${m.title}](${m.to}) — ${m.description}`),
      },
      {
        heading: "Campus chapters",
        paragraphs: [ABOUT_CHAPTERS.intro, ABOUT_CHAPTERS.note],
        links: [{ label: "View all chapters", href: "/chapters" }],
      },
      {
        heading: "Scribes around the world",
        list: ABOUT_WORLD.items.map((w) => `**${w.name}** — ${w.country}`),
      },
      {
        heading: oneLine(ABOUT_FINAL.title.join(" ")),
        paragraphs: [ABOUT_FINAL.copy],
        links: [
          { label: ABOUT_FINAL.primary.label, href: ABOUT_FINAL.primary.to },
          { label: ABOUT_FINAL.secondary.label, href: ABOUT_FINAL.secondary.to },
        ],
      },
    ],
  };

  const ministriesPage: PageDoc = {
    path: "/ministries",
    kind: "collection",
    title: `Ministries — ${SITE.name}`,
    description: clip(`${MINISTRIES_HERO.intro} Scribes Poetry, Scribes Worship and Scribes Khoros.`),
    h1: "Ministries of Scribes Global",
    lead: MINISTRIES_HERO.intro,
    priority: 0.8,
    changefreq: "monthly",
    blocks: [
      { heading: MINISTRIES_MANIFESTO.label, paragraphs: [MINISTRIES_MANIFESTO.lines.join(" ")] },
      ...MINISTRIES.map((m) => ({
        heading: `${m.name} — ${m.discipline}`,
        paragraphs: [m.statement, m.description],
        links: [{ label: `Explore ${m.short}`, href: m.to }],
      })),
      {
        heading: oneLine(MINISTRIES_CALLING.title.join(" ")),
        paragraphs: [MINISTRIES_CALLING.copy],
        links: [
          { label: MINISTRIES_CALLING.primary.label, href: MINISTRIES_CALLING.primary.to },
          { label: MINISTRIES_CALLING.secondary.label, href: MINISTRIES_CALLING.secondary.to },
        ],
      },
    ],
  };

  const heal: PageDoc = {
    path: "/project-heal",
    kind: "page",
    title: `Project H.E.A.L (Help, Educate And Love) — ${SITE.name}`,
    description: clip(rich(HEAL_HERO.description)),
    h1: "Project H.E.A.L — Help, Educate And Love",
    lead: rich(HEAL_HERO.description),
    priority: 0.7,
    changefreq: "yearly",
    parent: { name: "About", path: "/about" },
    blocks: [
      { heading: "The four pillars", list: HEAL_PILLARS.map((p) => `**${p.word}** — ${p.description}`) },
      { heading: HEAL_INITIATIVE.title, paragraphs: [HEAL_INITIATIVE.statement, ...HEAL_INITIATIVE.paragraphs] },
      { heading: HEAL_PROJECTS_HEAD.title.replace(/\.$/, ""), paragraphs: [HEAL_PROJECTS_HEAD.copy] },
      ...HEAL_PROJECTS.map((p) => ({
        heading: `${p.label} (${p.year}) — ${p.location}`,
        paragraphs: p.paragraphs.map(rich),
        quote: p.quote ? { text: p.quote } : undefined,
      })),
      {
        heading: oneLine(HEAL_CTA.titleLines.join(" ")),
        paragraphs: [HEAL_CTA.description],
        links: [{ label: "Volunteer", href: "/volunteer" }, { label: "Contact us to give", href: "/contact" }],
      },
    ],
  };

  const move: PageDoc = {
    path: "/project-move",
    kind: "page",
    title: `Project MOVE (Ministry, Outreach, Voice, Equipment) — ${SITE.name}`,
    description: clip(`${MOVE_HERO.description} Help Scribes Global buy microphones and a PA system for meetings and outreach.`),
    h1: "Project MOVE — Ministry, Outreach, Voice, Equipment",
    lead: MOVE_HERO.description,
    priority: 0.7,
    changefreq: "monthly",
    parent: { name: "About", path: "/about" },
    blocks: [
      { heading: "What MOVE means", list: MOVE_MEANING.pillars.map((p) => `**${p.word}** — ${p.description}`) },
      {
        heading: `${MOVE_WHY.titleLead} ${MOVE_WHY.titleAccent}`,
        paragraphs: MOVE_WHY.paragraphs.map(runs),
        quote: { text: MOVE_WHY.quote.replace(/[“”]/g, ""), cite: MOVE_WHY.quoteCite.replace(/^—\s*/, "") },
      },
      {
        heading: `${MOVE_VIDEO_SECTION.aboutTitleLead} ${MOVE_VIDEO_SECTION.aboutTitleAccent}`,
        paragraphs: [runs(MOVE_VIDEO_SECTION.intro), ...MOVE_VIDEO_SECTION.body.map(runs)],
        quote: { text: MOVE_VIDEO_SECTION.quote.replace(/[“”]/g, ""), cite: MOVE_VIDEO_SECTION.quoteCite.replace(/^—\s*/, "") },
        links: [{ label: "Watch the Project MOVE film on YouTube", href: "https://www.youtube.com/watch?v=r7ou9YEnv44" }],
      },
      {
        heading: "How to give",
        list: MOVE_GIVE.steps.map((s) => `**${s.title}** — ${s.description}`),
        links: [{ label: MOVE_GIVE.cta, href: MOVE_DONATION_URL }],
      },
      { heading: oneLine(MOVE_FINAL.titleLines.join(" ")), paragraphs: [MOVE_FINAL.description] },
    ],
  };

  const volunteer: PageDoc = {
    path: "/volunteer",
    kind: "page",
    title: `Volunteer with ${SITE.name}`,
    description: clip(`${VOLUNTEER_HERO.intro} ${VOLUNTEER_PURPOSE.copy}`),
    h1: `Volunteer with ${SITE.name}`,
    lead: VOLUNTEER_HERO.intro,
    priority: 0.7,
    changefreq: "weekly",
    blocks: [
      {
        heading: VOLUNTEER_PURPOSE.title,
        paragraphs: [VOLUNTEER_PURPOSE.copy],
        list: VOLUNTEER_PURPOSE.principles.map((p) => `**${p.title}** — ${p.copy}`),
      },
      {
        heading: "How to apply",
        paragraphs: [
          `${VOLUNTEER_FINAL.copy} Applications are made with the form on this page (name, email, phone, chapter, availability, skills and motivation). Open roles are listed on the page when available.`,
        ],
      },
    ],
  };

  const invite: PageDoc = {
    path: "/invite-us",
    kind: "page",
    title: `Invite ${SITE.name} to your event`,
    description: clip(INVITE_HERO.intro),
    h1: `Invite ${SITE.name} to your event`,
    lead: INVITE_HERO.intro,
    priority: 0.7,
    changefreq: "monthly",
    blocks: [
      { heading: "How it works", list: INVITE_STEPS.map((s, i) => `${i + 1}. ${s}`) },
      { heading: INVITE_INTRO.title, paragraphs: [INVITE_INTRO.copy] },
      { heading: "Events we serve", list: [...EVENT_TYPES] },
      { heading: "Experiences we bring", list: [...PERFORMANCE_TYPES] },
      { heading: oneLine(INVITE_FINAL.title), paragraphs: [INVITE_FINAL.copy] },
    ],
  };

  const contact: PageDoc = {
    path: "/contact",
    kind: "contact",
    title: `Contact ${SITE.name}`,
    description: clip(`Email ${SITE.email} or call ${SITE.phones.map((p) => p.display).join(" / ")}. ${CONTACT_PAGE.intro}`),
    h1: `Contact ${SITE.name}`,
    lead: CONTACT_PAGE.intro,
    priority: 0.6,
    changefreq: "yearly",
    blocks: [
      {
        heading: CONTACT_PAGE.channelsTitle,
        list: [
          `Email: [${SITE.email}](mailto:${SITE.email})`,
          ...SITE.phones.map((p) => `Phone: [${p.display}](tel:${p.e164})`),
        ],
      },
      { heading: CONTACT_PAGE.socialTitle, list: SITE.sameAs.map((u) => `[${socialLabel(u)}](${u})`) },
      {
        heading: CONTACT_PAGE.routesTitle,
        list: CONTACT_PAGE.routes.map((r) => `[${r.label}](${"to" in r && r.to ? r.to : r.href})`),
      },
    ],
  };

  const legal = (doc: typeof PRIVACY_PAGE, path: string, title: string): PageDoc => ({
    path,
    kind: "legal",
    title: `${title} — ${SITE.name}`,
    description: clip(doc.sections.map((s) => s.body.join(" ")).join(" ")),
    h1: title,
    lead: `Last updated ${doc.updated}.`,
    lastmod: doc.updated,
    priority: 0.2,
    changefreq: "yearly",
    blocks: doc.sections.map((s) => ({ heading: s.heading, paragraphs: [...s.body] })),
  });

  return [
    home,
    about,
    ministriesPage,
    heal,
    move,
    volunteer,
    invite,
    {
      path: "/events",
      kind: "collection",
      title: `Events — ${SITE.name}`,
      description: clip(`${EVENTS_HERO.intro} ${EVENTS_CTA.copy}`),
      h1: "Scribes Global events",
      lead: EVENTS_HERO.intro,
      priority: 0.8,
      changefreq: "daily",
      blocks: [
        ...SIGNATURE_EVENTS.map((e) => ({
          heading: `${e.title} — ${e.label} (${e.timing})`,
          paragraphs: [e.description],
        })),
        { paragraphs: [EVENTS_CTA.copy] },
      ],
    },
    {
      path: "/chapters",
      kind: "collection",
      title: `Chapters — ${SITE.name}`,
      description: clip(`${CHAPTERS_HERO.intro} Campus chapters at KNUST, University of Cape Coast and University of Ghana.`),
      h1: "Scribes Global chapters",
      lead: CHAPTERS_HERO.intro,
      priority: 0.8,
      changefreq: "weekly",
      blocks: [{ heading: oneLine(`${CHAPTERS_CTA.titleTop} ${CHAPTERS_CTA.titleBottom}`), paragraphs: [CHAPTERS_CTA.copy] }],
    },
    {
      path: "/blog",
      kind: "collection",
      title: `Stories — ${SITE.name} blog`,
      description: clip(BLOG_INDEX.intro),
      h1: `${BLOG_INDEX.title} ${BLOG_INDEX.titleAccent}`.replace(/\.$/, ""),
      lead: BLOG_INDEX.intro,
      priority: 0.7,
      changefreq: "weekly",
      blocks: [],
    },
    {
      path: "/media",
      kind: "collection",
      title: `Media — ${SITE.name}`,
      description: clip(MEDIA_HERO.intro),
      h1: "Scribes Global media",
      lead: MEDIA_HERO.intro,
      priority: 0.6,
      changefreq: "weekly",
      blocks: [{ heading: "Watch and follow", list: SITE.sameAs.map((u) => `[${socialLabel(u)}](${u})`) }],
    },
    contact,
    legal(PRIVACY_PAGE, "/privacy", "Privacy notice"),
    legal(TERMS_PAGE, "/terms", "Terms of use"),
  ];
}

/* ------------------------------------------------- data-driven pages */

// Rows straight from the Supabase REST API (shapes vary with migrations).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export interface Data {
  /** e.g. https://<ref>.supabase.co — turns stored image paths into public URLs. */
  storageBase?: string;
  events: Row[];
  chapters: Row[];
  posts: Row[];
  ministries: Row[];
}

const paras = (text?: string | null) =>
  String(text ?? "")
    .replace(/<\/(p|div|h\d|li)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .split(/\n\s*\n/)
    .map((p) => oneLine(p))
    .filter(Boolean);

const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Accra" }) : "";

export function dataPages(data: Data): PageDoc[] {
  const out: PageDoc[] = [];
  const img = (bucket: string, path?: string | null) =>
    !path ? null
    : /^https?:/.test(path) ? path
    : data.storageBase && !path.startsWith("/") ? `${data.storageBase}/storage/v1/object/public/${bucket}/${path}`
    : null;

  /* Ministries: admin-managed when the table has them, else the built-in three. */
  const ministryRows: Row[] = data.ministries.length
    ? data.ministries
    : MINISTRIES.map((m) => ({
        ministry_name: m.name,
        slug: m.to.split("/").pop(),
        discipline: m.discipline,
        tagline: m.statement,
        description: ABOUT_MINISTRIES.items.find((a) => a.to === m.to)?.description ?? m.description,
      }));
  for (const m of ministryRows) {
    out.push({
      path: `/ministries/${m.slug}`,
      kind: "ministry",
      title: `${m.ministry_name} — ${SITE.name}`,
      description: clip(`${m.tagline ?? ""} ${m.description ?? ""}`),
      h1: m.ministry_name,
      lead: [m.discipline, m.tagline].filter(Boolean).join(" — "),
      priority: 0.7,
      changefreq: "monthly",
      parent: { name: "Ministries", path: "/ministries" },
      image: img("ministry-media", m.image),
      lastmod: m.updated_at ?? undefined,
      blocks: [
        { paragraphs: paras(m.description) },
        ...(m.story ? [{ heading: "Our story", paragraphs: paras(m.story) }] : []),
        { links: [{ label: "Join / Volunteer", href: "/volunteer" }, { label: "Invite Scribes Global", href: "/invite-us" }] },
      ],
      schema: [
        {
          "@type": "Organization",
          "@id": `${absolute(`/ministries/${m.slug}`)}#ministry`,
          name: m.ministry_name,
          description: oneLine(m.description ?? ""),
          url: absolute(`/ministries/${m.slug}`),
          parentOrganization: { "@id": `${SITE.url}/#organization` },
        },
      ],
    });
  }

  for (const e of data.events) {
    const path = `/events/${e.slug}`;
    const attendance =
      e.event_type === "virtual" ? "OnlineEventAttendanceMode"
      : e.event_type === "hybrid" ? "MixedEventAttendanceMode"
      : "OfflineEventAttendanceMode";
    const facts = [
      `**When:** ${fmtDate(e.start_date)}${e.end_date ? ` – ${fmtDate(e.end_date)}` : ""} (Ghana time)`,
      e.location ? `**Where:** ${e.location}` : null,
      `**Format:** ${e.event_type ?? "physical"}`,
      `**Status:** ${e.status}`,
      e.registration_enabled ? "**Registration:** open on this page" : null,
      e.rsvp_enabled ? "**RSVP:** available on this page" : null,
    ].filter(Boolean) as string[];
    out.push({
      path,
      kind: "event",
      title: `${e.title} — ${SITE.name} event`,
      description: clip(
        [`${fmtDate(e.start_date)}${e.location ? `, ${e.location}` : ""}.`, paras(e.description)[0] ?? e.title].join(" "),
      ),
      h1: e.title,
      lead: [facts[0]?.replace(/\*\*/g, "").replace(/^When: /, ""), e.location].filter(Boolean).join(" · "),
      start: e.start_date,
      upcoming: new Date(e.end_date ?? e.start_date).getTime() >= Date.now() && e.status !== "cancelled",
      priority: e.status === "upcoming" ? 0.8 : 0.4,
      changefreq: e.status === "past" ? "yearly" : "daily",
      parent: { name: "Events", path: "/events" },
      image: img("event-media", e.hero_image),
      lastmod: e.updated_at ?? undefined,
      blocks: [{ list: facts }, { heading: "About the event", paragraphs: paras(e.description) }],
      schema: [
        {
          "@type": "Event",
          "@id": `${absolute(path)}#event`,
          name: e.title,
          description: clip(paras(e.description).join(" "), 500),
          startDate: e.start_date,
          ...(e.end_date ? { endDate: e.end_date } : {}),
          eventStatus: `https://schema.org/${e.status === "cancelled" ? "EventCancelled" : "EventScheduled"}`,
          eventAttendanceMode: `https://schema.org/${attendance}`,
          location:
            e.event_type === "virtual"
              ? { "@type": "VirtualLocation", url: e.virtual_link || absolute(path) }
              : {
                  "@type": "Place",
                  name: e.location || "To be announced",
                  address: {
                    "@type": "PostalAddress",
                    ...(e.location ? { streetAddress: e.location } : {}),
                    addressCountry: SITE.country,
                  },
                  ...(e.latitude != null && e.longitude != null
                    ? { geo: { "@type": "GeoCoordinates", latitude: e.latitude, longitude: e.longitude } }
                    : {}),
                },
          organizer: { "@id": `${SITE.url}/#organization` },
          ...(e.registration_enabled || e.rsvp_enabled
            ? { offers: { "@type": "Offer", url: absolute(path), price: 0, priceCurrency: "GHS", availability: "https://schema.org/InStock" } }
            : {}),
          url: absolute(path),
          ...(img("event-media", e.hero_image) ? { image: img("event-media", e.hero_image) } : {}),
        },
      ],
    });
  }

  for (const c of data.chapters) {
    const path = `/chapters/${c.slug}`;
    out.push({
      path,
      kind: "place",
      title: `${c.name} — ${SITE.name} chapter`,
      description: clip(c.description || `${c.name}, a ${SITE.name} chapter in ${c.location}.`),
      h1: c.name,
      lead: [c.is_campus ? `Campus chapter${c.campus_university ? ` at ${c.campus_university}` : ""}` : "International chapter", c.location].filter(Boolean).join(" · "),
      priority: 0.6,
      changefreq: "monthly",
      parent: { name: "Chapters", path: "/chapters" },
      lastmod: c.updated_at ?? undefined,
      blocks: [
        { paragraphs: paras(c.about_text || c.description) },
        {
          heading: "Meet the chapter",
          list: [
            c.location ? `**Location:** ${c.location}` : null,
            c.meeting_schedule ? `**Meetings:** ${c.meeting_schedule}` : null,
            c.contact_person ? `**Contact:** ${c.contact_person}` : null,
            c.contact_email ? `**Email:** [${c.contact_email}](mailto:${c.contact_email})` : null,
            c.contact_phone ? `**Phone:** [${c.contact_phone}](tel:${String(c.contact_phone).replace(/\s+/g, "")})` : null,
          ].filter(Boolean) as string[],
        },
      ],
      schema: [
        {
          "@type": "Organization",
          "@id": `${absolute(path)}#chapter`,
          name: c.name,
          url: absolute(path),
          ...(c.description ? { description: oneLine(c.description) } : {}),
          ...(c.location ? { location: { "@type": "Place", name: c.location, address: c.location } } : {}),
          ...(c.contact_email ? { email: c.contact_email } : {}),
          ...(c.contact_phone ? { telephone: c.contact_phone } : {}),
          parentOrganization: { "@id": `${SITE.url}/#organization` },
        },
      ],
    });
  }

  for (const p of data.posts) {
    const path = `/blog/${p.slug}`;
    out.push({
      path,
      kind: "article",
      title: `${p.title} — ${SITE.name}`,
      description: clip(p.excerpt || paras(p.content)[0] || p.title),
      h1: p.title,
      lead: [p.author_name ? `By ${p.author_name}` : null, p.published_at ? new Date(p.published_at).toDateString() : null, p.category].filter(Boolean).join(" · "),
      priority: 0.6,
      changefreq: "monthly",
      parent: { name: "Stories", path: "/blog" },
      image: img("blog-media", p.featured_image),
      lastmod: p.updated_at ?? p.published_at ?? undefined,
      blocks: [{ paragraphs: paras(p.content) }],
      schema: [
        {
          "@type": "BlogPosting",
          "@id": `${absolute(path)}#article`,
          headline: p.title,
          description: clip(p.excerpt || paras(p.content)[0] || p.title, 300),
          datePublished: p.published_at,
          dateModified: p.updated_at ?? p.published_at,
          author: p.author_name ? { "@type": "Person", name: p.author_name } : { "@id": `${SITE.url}/#organization` },
          publisher: { "@id": `${SITE.url}/#organization` },
          mainEntityOfPage: absolute(path),
          ...(p.category ? { articleSection: p.category } : {}),
          ...(img("blog-media", p.featured_image) ? { image: img("blog-media", p.featured_image) } : {}),
        },
      ],
    });
  }

  return out;
}

/** Adds the data-driven items as lists on the collection pages. */
export function linkCollections(pages: PageDoc[], data: PageDoc[]) {
  const byPrefix = (prefix: string) => data.filter((d) => d.path.startsWith(prefix));
  const attach = (path: string, heading: string, prefix: string, empty: string) => {
    const page = pages.find((p) => p.path === path);
    if (!page) return;
    const items = byPrefix(prefix);
    page.blocks.unshift({
      heading,
      ...(items.length
        ? { list: items.map((d) => `[${d.h1}](${d.path})${d.lead ? ` — ${d.lead.replace(/\*\*/g, "")}` : ""}`) }
        : { paragraphs: [empty] }),
    });
  };
  // Events: upcoming ones first under their own heading, each with date and place.
  const events = pages.find((p) => p.path === "/events");
  if (events) {
    const all = byPrefix("/events/");
    const line = (d: PageDoc) => `[${d.h1}](${d.path})${d.lead ? ` — ${d.lead}` : ""}`;
    const upcoming = all.filter((d) => d.upcoming).sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));
    const past = all.filter((d) => !d.upcoming);
    events.blocks.unshift(
      { heading: "Upcoming events", ...(upcoming.length ? { list: upcoming.map(line) } : { paragraphs: ["No upcoming events are listed right now. New gatherings appear here when they are announced."] }) },
      ...(past.length ? [{ heading: "Past events", list: past.map(line) }] : []),
    );
    if (upcoming.length) {
      events.schema = [
        ...(events.schema ?? []),
        {
          "@type": "ItemList",
          name: "Upcoming Scribes Global events",
          itemListElement: upcoming.map((d, i) => ({ "@type": "ListItem", position: i + 1, url: absolute(d.path) })),
        },
      ];
    }
  }
  attach("/chapters", "Active chapters", "/chapters/", "Chapter listings are being updated.");
  attach("/blog", "Latest stories", "/blog/", "No stories have been published yet.");
}
