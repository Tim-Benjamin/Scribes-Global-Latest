import { PageHero, RollButton } from "../../../fx";
import { ABOUT_HERO, ABOUT_IMAGES } from "../../../content/about";

/** Title knocked out of the gathering photo; the acronym spells itself out underneath. */
export default function AboutHero() {
  return (
    <PageHero
      variant="mask"
      className="ab-hero"
      title={ABOUT_HERO.title}
      kicker={ABOUT_HERO.label}
      image={ABOUT_IMAGES.hero}
      imageAlt={ABOUT_HERO.imageAlt}
      intro={<p>{ABOUT_HERO.description}</p>}
      actions={<RollButton to={ABOUT_HERO.cta.to} size="lg" cursor="Join">{ABOUT_HERO.cta.label}</RollButton>}
    >
      <div className="ab-hero-meta">
        <p className="ab-hero-est nums">{ABOUT_HERO.established}</p>
        <p className="ab-acronym">
          {ABOUT_HERO.acronym.map(([initial, rest], i) => (
            <span key={i} className="ab-acronym-part">
              <strong>{initial}</strong>{rest}
            </span>
          ))}
        </p>
        <ul className="ab-identities">
          {ABOUT_HERO.identities.map((id) => <li key={id}>{id}</li>)}
        </ul>
      </div>
    </PageHero>
  );
}
