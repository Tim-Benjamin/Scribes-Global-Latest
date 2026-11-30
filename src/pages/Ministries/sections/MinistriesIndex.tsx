import { HoverList, Section } from "../../../fx";
import { MINISTRIES } from "../../../content/ministries";

/** Editorial index; each row floats its photo and jumps to that ministry's chapter. */
export default function MinistriesIndex() {
  return (
    <Section theme="paper" className="mi-index" ariaLabel="Ministries index">
      <div className="wrap">
        <HoverList
          cursor="Open"
          className="mi-hl"
          items={MINISTRIES.map((m) => ({
            key: m.id,
            title: m.name,
            to: `#mi-${m.id}`,
            image: m.image,
            meta: m.discipline,
            aside: <span className="nums">{m.number}</span>,
          }))}
        />
      </div>
    </Section>
  );
}
