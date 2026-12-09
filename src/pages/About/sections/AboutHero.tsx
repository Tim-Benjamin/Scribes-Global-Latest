import { PageHero, RollButton } from "../../../fx";
import { ABOUT_HERO, ABOUT_IMAGES } from "../../../content/about";

/**
 * The gathering photo fills the hero behind a dark scrim, with the title,
 * the brief write-up and the three identities on top of it. The acronym and
 * founding date follow directly underneath.
 */
export default function AboutHero() {
  return (
    <>
      <PageHero
        variant="cover"
        className="ab-hero"
        title={ABOUT_HERO.title}
        kicker={ABOUT_HERO.label}
        image={ABOUT_IMAGES.hero}
        imageAlt={ABOUT_HERO.imageAlt}
        intro={<p>{ABOUT_HERO.description}</p>}
        tags={ABOUT_HERO.identities}
        actions={<RollButton to={ABOUT_HERO.cta.to} variant="light" size="lg" cursor="Join">{ABOUT_HERO.cta.label}</RollButton>}
      />
      <div className="wrap ab-hero-meta" data-theme="paper">
        <p className="ab-hero-est nums">{ABOUT_HERO.established}</p>
        <p className="ab-acronym">
          {ABOUT_HERO.acronym.map(([initial, rest], i) => (
            <span key={i} className="ab-acronym-part">
              <strong>{initial}</strong>{rest}
            </span>
          ))}
        </p>
      </div>
    </>
  );
}
