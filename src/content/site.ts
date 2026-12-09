/**
 * Facts about Scribes Global as an organisation. One source for the
 * footer, the Contact/Privacy/Terms pages, the structured data (JSON-LD),
 * llms.txt, the sitemap and the MCP server card generated at build time.
 *
 * Contact details confirmed by the ministry (Dec 2026). Social profiles
 * are the ones linked from the legacy Scribes Global site.
 */

export const SITE = {
  name: "Scribes Global",
  legalName: "Scribes Global",
  alternateName: "SCRIBES (Speaking Christ's Redemption In Biblically-Edified Speech)",
  url: "https://scribesglobal.org",
  tagline: "Creative Arts Ministry",
  description:
    "Scribes Global is a non-profit, non-denominational evangelistic ministry preaching the gospel through creative arts — poetry, music, and spoken word. Founded in Ghana on 22 May 2017, with campus chapters and communities around the world.",
  foundingDate: "2017-05-22",
  foundingLocation: "Ghana",
  logo: "/favicon.svg",
  locale: "en",
  country: "GH",
  email: "info@scribesglobal.org",
  phones: [
    { display: "054 629 6188", e164: "+233546296188" },
    { display: "020 931 5447", e164: "+233209315447" },
  ],
  sameAs: [
    "https://www.instagram.com/scribes_poetry/",
    "https://www.youtube.com/@scribes_poetry",
    "https://www.tiktok.com/@scribes_poetry",
    "https://www.facebook.com/scribespoetry",
    "https://x.com/scribes_global",
    "https://www.threads.com/@scribes_poetry",
    "https://www.linkedin.com/company/scribes-global/",
  ],
  donateUrl: "https://donate.changoapp.com/campaign/6728c4e07586d",
} as const;

export const SOCIAL_LABELS: Record<string, string> = {
  "instagram.com": "Instagram",
  "youtube.com": "YouTube",
  "tiktok.com": "TikTok",
  "facebook.com": "Facebook",
  "x.com": "X (Twitter)",
  "threads.com": "Threads",
  "linkedin.com": "LinkedIn",
};

export function socialLabel(url: string) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return SOCIAL_LABELS[host] ?? host;
}

export const CONTACT_PAGE = {
  kicker: "Contact",
  title: "Talk to\nScribes Global.",
  intro:
    "Questions about the ministry, a chapter, an event or a partnership? Reach the team directly — we read every message.",
  channelsTitle: "Reach us",
  emailLabel: "Email",
  phoneLabel: "Phone",
  socialTitle: "Follow the movement",
  routesTitle: "Looking for something specific?",
  routes: [
    { label: "Invite Scribes Global to your event", to: "/invite-us" },
    { label: "Volunteer or join the team", to: "/volunteer" },
    { label: "Find or join a chapter", to: "/chapters" },
    { label: "Give to Project MOVE", href: SITE.donateUrl },
  ],
};

/**
 * Plain-language privacy notice describing what this site actually does
 * (forms → Supabase, emails via Resend, anonymous device id for likes).
 * The ministry should review it before relying on it.
 */
export const PRIVACY_PAGE = {
  kicker: "Privacy",
  title: "Privacy notice.",
  updated: "2026-12-04",
  sections: [
    {
      heading: "Who we are",
      body: [
        `This website is run by ${SITE.name}, a non-profit creative arts ministry founded in Ghana. You can contact us about this notice at ${SITE.email}.`,
      ],
    },
    {
      heading: "What we collect",
      body: [
        "We only collect what you choose to send us through the forms on this site: volunteer applications, event invitations, event registrations and RSVPs, chapter join requests, prayer requests, comments, media submissions and newsletter sign-ups. Depending on the form this can include your name, email address, phone number, chapter and the message you write.",
        "To count likes and prayers without an account, your browser stores a random identifier. We keep only a one-way hash of it, which cannot be traced back to you.",
      ],
    },
    {
      heading: "How we use it",
      body: [
        "We use your details to respond to you, organise the event or role you asked about, and — only if you subscribed — send you our newsletter. We do not sell or rent your information.",
      ],
    },
    {
      heading: "Where it is stored",
      body: [
        "Form submissions are stored in our database hosted by Supabase. Confirmation and newsletter emails are sent through Resend. Videos and posts embedded from YouTube, Instagram and TikTok are governed by those platforms' own privacy policies.",
      ],
    },
    {
      heading: "Your choices",
      body: [
        `You can ask us to see, correct or delete the information you have sent us, or unsubscribe from the newsletter at any time, by emailing ${SITE.email}.`,
      ],
    },
  ],
};

export const TERMS_PAGE = {
  kicker: "Terms",
  title: "Terms of use.",
  updated: "2026-12-04",
  sections: [
    {
      heading: "Using this site",
      body: [
        `This website shares the work of ${SITE.name}: our ministries, chapters, events, stories and media. You are welcome to read, watch and share links to it.`,
      ],
    },
    {
      heading: "Our content",
      body: [
        "Poems, recordings, photographs, videos and writing on this site belong to Scribes Global or to the artists who created them. Please do not republish them in full, sell them or use them to train AI models without written permission. Short quotations with a link back are fine.",
      ],
    },
    {
      heading: "What you send us",
      body: [
        "When you submit a comment, prayer request or media, you confirm it is yours to share and give us permission to display it on this site. We may decline or remove anything that is unkind, unlawful or off-topic.",
      ],
    },
    {
      heading: "Giving",
      body: [
        "Donations are processed by Chango (donate.changoapp.com) under their terms. Gifts support the ministry's projects such as Project MOVE and Project H.E.A.L.",
      ],
    },
    {
      heading: "Contact",
      body: [`Questions about these terms: ${SITE.email}.`],
    },
  ],
};
