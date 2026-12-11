/**
 * The Scribes logo, drawn as a CSS mask so it takes the colour of the text
 * around it (white over dark sections, ink over light ones) and switches
 * automatically as the page theme changes while scrolling.
 *
 *  "wordmark" — "Scribes" + microphone (navbar: the tagline is too small to read there)
 *  "full"     — with "Speaking Christ's Redemption In Biblically Edified Speech"
 *
 * Source artwork: brand/scribes-logo-original.png (3300 px).
 */
export default function Logo({ variant = "wordmark", className, label = "Scribes Global" }: {
  variant?: "wordmark" | "full";
  className?: string;
  label?: string;
}) {
  return <span className={`logo logo--${variant} ${className ?? ""}`} role="img" aria-label={label} />;
}
