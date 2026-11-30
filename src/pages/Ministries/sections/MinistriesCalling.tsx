import { GradientField, Reveal, RollButton, Section, Split } from "../../../fx";
import { MINISTRIES_CALLING } from "../../../content/ministries";

/** Closing invitation on a living brand-liquid panel. */
export default function MinistriesCalling() {
  return (
    <Section theme="paper" className="mi-call" ariaLabelledby="mi-call-title">
      <div className="wrap">
        <div className="mi-call-panel theme-night">
          <GradientField tone="ink" interactive />
          <div className="mi-call-inner">
            <Reveal><p className="kicker">{MINISTRIES_CALLING.label}</p></Reveal>
            <h2 id="mi-call-title" className="mi-call-title">
              <Split as="span" text={MINISTRIES_CALLING.title[0]} by="chars" effect="rise" className="mi-call-line" />
              <Split as="span" text={MINISTRIES_CALLING.title[1]} by="chars" effect="rise" delay={0.12} className="mi-call-line mi-call-line--alt" />
            </h2>
            <div className="mi-call-row">
              <Reveal as="p" className="t-lead mi-call-copy">{MINISTRIES_CALLING.copy}</Reveal>
              <Reveal className="mi-call-actions" stagger={0.08}>
                <RollButton to={MINISTRIES_CALLING.primary.to} size="lg" variant="light" cursor="Join">{MINISTRIES_CALLING.primary.label}</RollButton>
                <RollButton to={MINISTRIES_CALLING.secondary.to} size="lg" variant="outline" cursor="Find">{MINISTRIES_CALLING.secondary.label}</RollButton>
              </Reveal>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
