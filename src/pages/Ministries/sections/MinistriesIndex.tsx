import { HoverList, Section } from "../../../fx";
import type { Ministry } from "../../../content/ministries";

/** Editorial index; each row floats its photo and opens that ministry's own page. */
export default function MinistriesIndex({ ministries }: { ministries: Ministry[] }) {
  return (
    <Section theme="paper" className="mi-index" ariaLabel="Ministries index">
      <div className="wrap">
        <HoverList
          cursor="Open"
          className="mi-hl"
          items={ministries.map((m) => ({
            key: m.id,
            title: m.name,
            to: m.to,
            image: m.image,
            meta: m.discipline,
            aside: <span className="nums">{m.number}</span>,
          }))}
        />
      </div>
    </Section>
  );
}
