import { Marquee } from "../../../fx";
import { MINISTRIES_INTERLUDE } from "../../../content/ministries";

function Words({ outline }: { outline?: boolean }) {
  return (
    <>
      {MINISTRIES_INTERLUDE.map((w, i) => (
        <span key={w} className={`mi-int-word ${outline && i % 2 === 0 ? "t-outline" : ""}`}>
          {w}
          <span className="mi-int-star" aria-hidden="true">✦</span>
        </span>
      ))}
    </>
  );
}

/** Night interlude: two bands crossing, dragged by scroll speed. */
export default function MinistriesInterlude() {
  return (
    <section className="mi-int" data-theme="night" aria-label={MINISTRIES_INTERLUDE.join(", ")}>
      <div className="mi-int-band mi-int-band--a">
        <Marquee speed={70}><Words outline /></Marquee>
      </div>
      <div className="mi-int-band mi-int-band--b">
        <Marquee speed={50} reverse><Words /></Marquee>
      </div>
    </section>
  );
}
