import { ImageTrail, Reveal, Section, Split } from "../../../fx";
import { MINISTRIES, MINISTRIES_MANIFESTO } from "../../../content/ministries";

const TRAIL = [...MINISTRIES, ...MINISTRIES, ...MINISTRIES].map((m) => m.image);

/** Night manifesto. Move the pointer and ministry photos drop in its wake. */
export default function MinistriesManifesto() {
  const [a, b, c] = MINISTRIES_MANIFESTO.lines;
  return (
    <Section theme="night" flush className="mi-man" ariaLabel={MINISTRIES_MANIFESTO.label}>
      <ImageTrail images={TRAIL} className="mi-man-trail" threshold={110}>
        <div className="wrap mi-man-inner">
          <Reveal><p className="kicker">{MINISTRIES_MANIFESTO.label}</p></Reveal>
          <p className="mi-man-statement">
            <Split as="span" text={a} effect="tilt" className="mi-man-line" />
            <Split as="span" text={b} effect="tilt" delay={0.1} className="mi-man-line mi-man-line--alt" />
            <Split as="span" text={c} effect="tilt" delay={0.2} className="mi-man-line" />
          </p>
        </div>
      </ImageTrail>
    </Section>
  );
}
