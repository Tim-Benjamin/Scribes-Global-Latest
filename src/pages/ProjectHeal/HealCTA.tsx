import { Badge, GradientField, Reveal, RollButton, Section, Split } from "../../fx";
import { HEAL_CTA } from "../../content/project-heal";

/** Closing panel over the brand liquid: give or volunteer. */
export default function HealCTA() {
  return (
    <Section theme="night" className="heal-cta" ariaLabelledby="heal-cta-title">
      <GradientField className="heal-cta-field" tone="ink" interactive />
      <div className="wrap heal-cta-inner">
        <Reveal><p className="kicker">{HEAL_CTA.eyebrow}</p></Reveal>
        <h2 id="heal-cta-title" className="heal-cta-title">
          <span className="sr-only">{`${HEAL_CTA.titleTop} ${HEAL_CTA.titleLines.join(" ")}`}</span>
          <span aria-hidden="true">
            <Split as="span" text={HEAL_CTA.titleTop} by="chars" className="heal-cta-top" effect="rise" />
            {HEAL_CTA.titleLines.map((line, i) => (
              <Split key={line} as="span" text={line} className="heal-cta-line" effect="tilt" delay={0.15 + i * 0.12} />
            ))}
          </span>
        </h2>
        <div className="heal-cta-row">
          <Reveal className="heal-cta-side" stagger={0.1}>
            <p className="heal-cta-desc t-lead">{HEAL_CTA.description}</p>
            <div className="heal-cta-actions">
              <RollButton to={HEAL_CTA.give.to} variant="light" size="lg" cursor="Give">{HEAL_CTA.give.label}</RollButton>
              <RollButton to={HEAL_CTA.volunteer.to} variant="outline" size="lg" cursor="Join">{HEAL_CTA.volunteer.label}</RollButton>
            </div>
          </Reveal>
          <Badge text={`${HEAL_CTA.eyebrow} ✦ ${HEAL_CTA.eyebrow} ✦ `} className="heal-cta-badge">
            <span aria-hidden="true">♥</span>
          </Badge>
        </div>
      </div>
    </Section>
  );
}
