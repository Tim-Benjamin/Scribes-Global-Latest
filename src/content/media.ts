/**
 * Media page copy — preserved verbatim from the previous Media.tsx.
 * The old markup set the big headings in literal capitals
 * ("STORIES WORTH SHARING.", "PRESS PLAY." …); the words are kept
 * exactly and the hero still renders in capitals via the type style.
 * Old section numbers ("01", "02", …) were ornament and are dropped.
 */

export const MEDIA_HERO = {
  brand: "Scribes Global",
  tagline: "Watch · Listen · Read · Experience",
  kicker: "Media",
  /** "\n" = line break in the kinetic title */
  title: "Stories\nworth\nsharing.",
  intro:
    "Poetry, worship, spoken word, testimonies, photographs and moments from the Scribes Global community.",
  share: "Share your creative work",
};

export const MEDIA_STATES = {
  loadingLabel: "Loading media",
  errorKicker: "Connection issue",
  errorTitle: "Media couldn't be loaded.",
  retry: "Try again",
  emptyKicker: "Media archive",
  emptyTitle: "New stories are coming.",
  emptyCopy: "There is currently no public media available.",
};

export const MEDIA_FEATURED = {
  kicker: "Featured",
  title: "Press play.",
  label: "Featured Film",
  fallbackTitle: "Scribes Global",
  fallbackAlt: "Featured Scribes Global video",
  cta: "Watch",
};

export const MEDIA_YOUTUBE = {
  kicker: "YouTube",
  title: "Watch the archive.",
  tag: "YouTube",
  views: "views",
  likes: "likes",
};

export const MEDIA_ARCHIVE = {
  kicker: "Archive",
  title: "Creative expressions.",
  all: "All",
  /** Filter order; only types present in the data are shown. */
  types: ["image", "video", "audio", "written"] as const,
  videoTag: "Video",
  featured: "Featured",
  views: "views",
};

export const MEDIA_SOCIAL = {
  kicker: "On our socials",
  title: "Watch it here.",
  instagram: "Instagram",
  instagramFallback: (slot: number) => `Post ${slot}`,
  tiktok: "TikTok",
  tiktokLabel: (slot: number) => `Video ${slot}`,
  tapToPlay: "Tap to play",
  follow: "Follow",
  openOn: (platform: string) => `Open on ${platform}`,
};

export const MEDIA_MODAL = {
  videoTitle: "Scribes Global video",
};

export const MEDIA_SHARE = {
  kicker: "Share your creative work",
  title: "Your gift\nbelongs here.",
  intro:
    "Poems, songs, spoken word, photographs, films — send us what you've made for His glory. Our team reviews every piece, and approved work is featured on this page with your name on it.",
  steps: [
    { n: "01", title: "Send it", copy: "Upload a file or paste your piece. It takes two minutes." },
    { n: "02", title: "We review", copy: "Our media team reads, watches and listens to every submission." },
    { n: "03", title: "It goes live", copy: "Approved work appears in the archive, credited to you." },
  ],
  typeLegend: "What are you sharing?",
  steps2: [
    { short: "Type", title: "What are you sharing?" },
    { short: "Your work", title: "Add your work" },
    { short: "About you", title: "Who should we credit?" },
    { short: "Send", title: "Check and send" },
  ],
  next: "Next",
  back: "Back",
  types: {
    written: { label: "Written", hint: "Poem, spoken word, story" },
    image: { label: "Image", hint: "Photo, artwork, design" },
    video: { label: "Video", hint: "Performance, short film" },
    audio: { label: "Audio", hint: "Song, recording, podcast" },
  },
  labels: {
    title: "Title *",
    piece: "Your piece *",
    pieceHint: "Paste the full text. Line breaks are kept.",
    pdf: "…or attach a PDF instead",
    file: "Your file *",
    caption: "Tell us about it",
    captionHint: "Optional — the story behind it, credits, scripture it draws from.",
    name: "Your name *",
    namePlaceholder: "Or the name you create under",
    email: "Email *",
    emailHint: "Only used to contact you about this piece. Never shown publicly.",
    consent: "I made this (or have permission to share it), and I'm happy for Scribes Global to feature it on the website and socials with credit.",
  },
  drop: {
    idle: "Drag a file here, or",
    browse: "browse",
    over: "Drop it!",
    limit: (mb: number) => `Up to ${mb} MB`,
    remove: "Remove file",
  },
  submit: "Send my work",
  stages: {
    uploading: "Uploading your file…",
    submitting: "Sending your details…",
  },
  success: {
    title: (name: string) => `Thank you, ${name}!`,
    copy: "Your work is with our media team. We'll be in touch by email, and once it's approved it will appear in the archive on this page.",
    again: "Share another piece",
  },
  errors: {
    consent: "Please confirm you're happy for us to share it.",
    file: "Please choose a file to upload.",
    piece: "Paste your piece, or attach a PDF.",
  },
};
