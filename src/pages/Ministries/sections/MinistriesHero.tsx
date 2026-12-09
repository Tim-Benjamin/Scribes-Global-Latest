import { PageHero } from "../../../fx";
import { MINISTRIES_HERO } from "../../../content/ministries";

export default function MinistriesHero() {
  return (
    <PageHero
      variant="split"
      className="mi-hero"
      kicker={MINISTRIES_HERO.eyebrow}
      title={MINISTRIES_HERO.title}
      intro={<p>{MINISTRIES_HERO.intro}</p>}
      image={MINISTRIES_HERO.image}
      imageAlt={MINISTRIES_HERO.imageAlt}
      badge={`${MINISTRIES_HERO.scroll} ✦ ${MINISTRIES_HERO.scroll} ✦ `}
    >
      <ul className="mi-hero-meta">
        {MINISTRIES_HERO.meta.map((m) => <li key={m} className="nums">{m}</li>)}
      </ul>
    </PageHero>
  );
}
