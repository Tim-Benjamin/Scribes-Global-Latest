import { Section, Media, Split, ScrubWords, Reveal } from "../../fx";
import { HEAL_IMAGES, HEAL_INITIATIVE } from "../../content/project-heal";

const MARKS = HEAL_INITIATIVE.statementStrong.join(" ").split(/[\s,]+/).filter((w) => w.length > 2);

/** Founder + initiative: portrait irises open, the statement inks in. */
export default function HealStory() {
  return (
    <Section theme="paper" className="heal-story" ariaLabelledby="heal-story-title">
      <div className="wrap heal-story-grid">
        <div className="heal-story-visual">
          <Media
            src={HEAL_IMAGES.founder}
            alt={HEAL_INITIATIVE.imageAlt}
            reveal="iris"
            ratio="4 / 5"
            parallax={14}
            className="heal-story-media"
          >
            <div className="heal-story-index nums">
              {HEAL_INITIATIVE.imageIndex.map((s) => <span key={s}>{s}</span>)}
            </div>
            <div className="heal-story-founder">
              <span className="heal-story-mark" aria-hidden="true">✦</span>
              <div>
                <strong>{HEAL_INITIATIVE.founderName}</strong>
                <span>{HEAL_INITIATIVE.founderRole}</span>
              </div>
            </div>
          </Media>
        </div>

        <div className="heal-story-copy">
          <Reveal><p className="kicker">{HEAL_INITIATIVE.kicker}</p></Reveal>
          <Split as="h2" id="heal-story-title" text={HEAL_INITIATIVE.title} className="t-display heal-story-title" effect="tilt" />
          <ScrubWords text={HEAL_INITIATIVE.statement} className="heal-story-statement" highlight={MARKS} />
          <Reveal className="heal-story-paras" stagger={0.12}>
            {HEAL_INITIATIVE.paragraphs.map((p) => <p key={p} className="t-lead">{p}</p>)}
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
