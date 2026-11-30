import { Fragment, useRef } from "react";
import { gsap, useGsap, onPageReady, Media, RollButton, Split } from "../../fx";
import { HEAL_HERO, HEAL_IMAGES } from "../../content/project-heal";
import Rich from "./Rich";

/**
 * The acronym is the hero. H . E . A . L sits across the screen; as you
 * scroll each letter in turn unfolds into its word (Help, Educate, And,
 * Love) while the row rescales to keep the whole line in frame, then
 * everything folds back to the four letters.
 */
export default function HealHero() {
  const ref = useRef<HTMLElement>(null);

  useGsap(({ reduced, scope }) => {
    const row = scope.querySelector<HTMLElement>(".heal-row");
    const stage = scope.querySelector<HTMLElement>(".heal-hero-stage");
    const cells = Array.from(scope.querySelectorAll<HTMLElement>(".heal-cell"));
    const letters = scope.querySelectorAll<HTMLElement>(".heal-letter");
    const dots = scope.querySelectorAll<HTMLElement>(".heal-dot");
    const rests = cells.map((c) => c.querySelector<HTMLElement>(".heal-rest"));
    const ui = scope.querySelectorAll<HTMLElement>(".heal-hero-ui");
    if (!row || !stage || reduced) return undefined;

    gsap.set([letters, dots], { yPercent: 110 });
    gsap.set(ui, { opacity: 0, y: 28 });

    const stop = onPageReady(() => {
      gsap.timeline({ delay: 0.1 })
        .to(letters, { yPercent: 0, duration: 1.5, stagger: 0.09, ease: "sg.out" }, 0)
        .to(dots, { yPercent: 0, duration: 1.2, stagger: 0.09, ease: "sg.out" }, 0.25)
        .to(ui, { opacity: 1, y: 0, duration: 1, stagger: 0.08 }, 0.6);
    });

    // Live measurements so the fit survives font loading and resizes.
    const restWidth = (i: number) => rests[i]?.querySelector<HTMLElement>(".heal-rest-i")?.offsetWidth ?? 0;
    const baseWidth = () => {
      let w = 0;
      letters.forEach((l) => { w += l.offsetWidth; });
      dots.forEach((d) => { w += d.offsetWidth; });
      return w;
    };
    const fit = (i: number) => Math.min(1, (stage.clientWidth * 0.92) / (baseWidth() + restWidth(i)));

    const tl = gsap.timeline({
      defaults: { ease: "sg.inOut" },
      scrollTrigger: {
        trigger: scope,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.9,
        invalidateOnRefresh: true,
      },
    });

    tl.to(ui, { opacity: 0, y: -24, duration: 0.3, stagger: 0, ease: "power2.in" }, 0);

    cells.forEach((cell, i) => {
      const rest = rests[i];
      if (!rest) return;
      const t = 0.35 + i * 1.1;
      const others = cells.filter((_, j) => j !== i);
      tl.to(rest, { width: () => restWidth(i), duration: 0.55 }, t)
        .to(row, { scale: () => fit(i), duration: 0.55 }, t)
        .to(others, { opacity: 0.16, duration: 0.4 }, t)
        .to(dots, { opacity: 0.16, duration: 0.4 }, t)
        .to(cell, { opacity: 1, duration: 0.4 }, t)
        // fold it back before the next letter opens
        .to(rest, { width: 0, duration: 0.5 }, t + 0.75);
    });

    const end = 0.35 + cells.length * 1.1;
    tl.to(row, { scale: 1, duration: 0.5 }, end - 0.35)
      .to([cells, dots], { opacity: 1, duration: 0.4 }, end - 0.3)
      .to(ui, { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: "sg.out" }, end)
      .to({}, { duration: 0.2 });

    return stop;
  }, [], ref);

  return (
    <section ref={ref} className="heal-hero" data-theme="paper" aria-labelledby="heal-title">
      <div className="heal-hero-stage">
        <div className="heal-hero-top wrap heal-hero-ui">
          <p className="heal-hero-badge">
            <span aria-hidden="true">♥</span> {HEAL_HERO.badge}
          </p>
          <ul className="heal-hero-meta">
            {HEAL_HERO.meta.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </div>

        <h1 id="heal-title" className="heal-hero-title">
          <Split as="span" text={HEAL_HERO.titleTop} by="chars" trigger="load" className="heal-hero-project" />
          <span className="sr-only">{HEAL_HERO.titleAccent}</span>
          <span className="heal-row" aria-hidden="true">
            {HEAL_HERO.meaning.map((m, i) => (
              <Fragment key={m.letter}>
                <span className={`heal-cell heal-cell--${i}`}>
                  <span className="heal-mask"><span className="heal-letter">{m.letter}</span></span>
                  <span className="heal-rest"><span className="heal-rest-i">{m.rest}</span></span>
                </span>
                {i < HEAL_HERO.meaning.length - 1 ? (
                  <span className="heal-mask heal-mask--dot"><span className="heal-dot">.</span></span>
                ) : null}
              </Fragment>
            ))}
          </span>
        </h1>

        <div className="heal-hero-bottom wrap">
          <div className="heal-hero-copy heal-hero-ui">
            <ul className="heal-meaning" aria-label="H.E.A.L">
              {HEAL_HERO.meaning.map((m, i) => (
                <li key={m.letter} className={`heal-meaning--${i}`}><strong>{m.letter}</strong>{m.rest}</li>
              ))}
            </ul>
            <p className="heal-hero-desc"><Rich text={HEAL_HERO.description} /></p>
            <div className="heal-hero-actions">
              <RollButton to={HEAL_HERO.give.to} size="lg" cursor="Give">{HEAL_HERO.give.label}</RollButton>
              <RollButton href={HEAL_HERO.projects.href} external={false} variant="outline" size="lg" cursor="Explore">
                {HEAL_HERO.projects.label}
              </RollButton>
            </div>
          </div>
          <div className="heal-hero-pic heal-hero-ui">
            <Media src={HEAL_IMAGES.hero} alt="Project H.E.A.L" reveal="iris" parallax={10} eager />
            <span className="heal-hero-scroll" aria-hidden="true">
              {HEAL_HERO.scroll}
              <span className="heal-hero-scroll-line" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
