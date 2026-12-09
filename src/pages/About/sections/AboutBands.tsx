import { Marquee } from "../../../fx";
import { ABOUT_IDENTITY_LINES } from "../../../content/about";

function Star() {
  return (
    <svg className="ab-band-star" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
    </svg>
  );
}

/** Two identity bands crossing; both drag with scroll speed and flip with direction. */
export default function AboutBands() {
  return (
    <section className="ab-bands" data-theme="paper" aria-label={ABOUT_IDENTITY_LINES.join(", ")}>
      <div className="ab-band ab-band--a">
        <Marquee speed={60}>
          {ABOUT_IDENTITY_LINES.map((l) => (
            <span className="ab-band-word" key={l}>{l}<Star /></span>
          ))}
        </Marquee>
      </div>
      <div className="ab-band ab-band--b">
        <Marquee speed={45} reverse>
          {ABOUT_IDENTITY_LINES.map((l) => (
            <span className="ab-band-word" key={l}>{l}<Star /></span>
          ))}
        </Marquee>
      </div>
    </section>
  );
}
