import { Section, SectionHead, StackCards, Split } from "../../fx";
import { HEAL_PILLARS, HEAL_PILLARS_HEAD } from "../../content/project-heal";

const PALETTE = ["theme-purple", "theme-magenta", "theme-cyan", "theme-paper"];

/** The four pillars dealt as a deck — one brand colour per letter. */
export default function HealPillars() {
  return (
    <Section theme="night" className="heal-pillars" ariaLabelledby="heal-pillars-title">
      <div className="wrap">
        <SectionHead id="heal-pillars-title" kicker={HEAL_PILLARS_HEAD.kicker} title={HEAL_PILLARS_HEAD.title} size="xl" />
        <StackCards className="heal-deck" top="11vh">
          {HEAL_PILLARS.map((p, i) => (
            <article key={p.word} className={`heal-pillar ${PALETTE[i]}`}>
              <span className="heal-pillar-ghost" aria-hidden="true">{p.letter}</span>
              <div className="heal-pillar-letter" aria-hidden="true">{p.letter}</div>
              <div className="heal-pillar-body">
                <Split as="h3" text={p.word} className="heal-pillar-word" effect="tilt" />
                <p className="heal-pillar-copy">{p.description}</p>
              </div>
            </article>
          ))}
        </StackCards>
      </div>
    </Section>
  );
}
