import { Reveal, Section, Split } from "../../../fx";
import { ABOUT_WORLD } from "../../../content/about";

/** Beyond the Ghanaian campuses: Scribes communities abroad. */
export default function AboutWorld() {
  return (
    <Section theme="night" className="ab-world" ariaLabelledby="ab-world-title">
      <div className="wrap">
        <Reveal><p className="kicker">{ABOUT_WORLD.kicker}</p></Reveal>
        <h2 id="ab-world-title" className="t-display ab-world-title">
          <Split as="span" text={ABOUT_WORLD.title[0]} effect="tilt" className="ab-line" />
          <Split as="span" text={ABOUT_WORLD.title[1]} effect="tilt" delay={0.12} className="ab-line ab-line--indent t-outline" />
        </h2>
        <Reveal as="ul" className="ab-world-list" stagger={0.1}>
          {ABOUT_WORLD.items.map((c) => (
            <li key={c.name} className="ab-world-item">
              <span className="ab-world-code" aria-hidden="true">{c.code}</span>
              <span className="ab-world-name">{c.name}</span>
              <span className="ab-world-country">{c.country}</span>
            </li>
          ))}
        </Reveal>
      </div>
    </Section>
  );
}
