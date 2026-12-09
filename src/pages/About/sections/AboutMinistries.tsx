import { Link } from "react-router-dom";
import { HorizontalScroll, Marquee, Media, Section, Split } from "../../../fx";
import { ABOUT_MINISTRIES } from "../../../content/about";

/**
 * Purple. A velocity band of the three disciplines, then the section
 * pins and the ministries travel sideways as tall photo cards.
 */
export default function AboutMinistries() {
  const { items } = ABOUT_MINISTRIES;

  return (
    <Section theme="purple" flush className="ab-min" ariaLabelledby="ab-min-title">
      <div className="ab-min-band">
        <Marquee speed={90} skew>
          {items.map((m) => (
            <span key={m.symbol} className="ab-min-band-word">
              <span className="t-outline">{m.symbol}</span>
              <span className="ab-min-band-dot" aria-hidden="true" />
            </span>
          ))}
        </Marquee>
      </div>

      <HorizontalScroll className="ab-min-hs">
        <div className="ab-min-intro">
          <p className="kicker">{ABOUT_MINISTRIES.kicker}</p>
          <h2 id="ab-min-title" className="t-display ab-min-title">
            <Split as="span" text={ABOUT_MINISTRIES.title[0]} effect="tilt" className="ab-line" />
            <Split as="span" text={ABOUT_MINISTRIES.title[1]} effect="tilt" delay={0.1} className="ab-line t-italic" />
          </h2>
          <p className="t-lead ab-min-lead">{ABOUT_MINISTRIES.intro}</p>
          <p className="ab-min-hint" aria-hidden="true">
            <span className="ab-min-hint-line" />
            {items.length} ministries
          </p>
        </div>

        {items.map((m, i) => (
          <article className={`ab-min-card ab-min-card--${i}`} key={m.title} data-hs-card>
            <Media src={m.image} alt={m.title} reveal="none" parallax={0} className="ab-min-media" />
            <span className="ab-min-symbol" aria-hidden="true">{m.symbol}</span>
            <div className="ab-min-body theme-night">
              <h3 className="t-h2">{m.title}</h3>
              <p className="t-body ab-min-desc">{m.description}</p>
              <Link to={m.to} className="ab-min-link" data-cursor="View">
                <span className="roll" data-text={m.symbol}>{m.symbol}</span>
                <span className="ab-min-link-arrow" aria-hidden="true">↗</span>
              </Link>
            </div>
          </article>
        ))}
      </HorizontalScroll>
    </Section>
  );
}
