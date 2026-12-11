/** Turns pasted Instagram / TikTok links into their official embed players. */

/** instagram.com/p/<code>/, /reel/<code>/ or /tv/<code>/ → embeddable URL. */
export function instagramEmbed(url: string | null | undefined) {
  const m = url?.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
  if (!m) return null;
  const kind = m[1].toLowerCase() === "reels" ? "reel" : m[1].toLowerCase();
  return `https://www.instagram.com/${kind}/${m[2]}/embed/`;
}

/** tiktok.com/@user/video/<id> → TikTok's embed player. */
export function tiktokEmbed(url: string | null | undefined) {
  const m = url?.match(/tiktok\.com\/.*\/video\/(\d+)/i);
  return m ? `https://www.tiktok.com/player/v1/${m[1]}?description=1&music_info=1&rel=0` : null;
}

