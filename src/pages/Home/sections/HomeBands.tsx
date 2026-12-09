import Marquee from "../../../fx/Marquee";
import { HOME_VALUES } from "../../../content/home";

function Values({ outline = false }: { outline?: boolean }) {
  return (
    <>
      {HOME_VALUES.map((v, i) => (
        <span key={v} className={`hb-word ${outline && i % 2 === 1 ? "t-outline" : ""}`}>
          {v}
          <svg className="hb-star" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
          </svg>
        </span>
      ))}
    </>
  );
}

/** Two bands crossing in an X; both react to scroll speed and direction. */
export default function HomeBands() {
  return (
    <section className="hb" data-theme="paper" aria-label="Faith, Creativity, Purpose, Community">
      <div className="hb-band hb-band--a">
        <Marquee speed={70}><Values outline /></Marquee>
      </div>
      <div className="hb-band hb-band--b">
        <Marquee speed={55} reverse><Values /></Marquee>
      </div>
    </section>
  );
}
