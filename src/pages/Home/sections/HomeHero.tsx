import { useMemo, useRef, useState } from "react";
import { gsap } from "../../../fx/gsap";
import { useGsap } from "../../../fx/useGsap";
import { onPageReady } from "../../../fx/ready";
import RollButton from "../../../fx/RollButton";
import Badge from "../../../fx/Badge";
import { getHeroVideoSettings } from "../../../lib/supabase/home";

const WORD = "SCRIBES";

/**
 * The opening: SCRIBES is cut out of the page and the brand's liquid
 * colour (or the hero film, when one is set) moves inside the letters.
 * Scrolling dives through the I until the colour fills the screen, and
 * the mission line surfaces on top of it.
 */
export default function HomeHero({ settings }: { settings?: unknown }) {
  const ref = useRef<HTMLElement>(null);
  const { videoUrl, posterUrl } = useMemo(() => getHeroVideoSettings(settings), [settings]);
  // A configured-but-missing file (404) must not blank the hero: fall back to the glow.
  const [failedVideo, setFailedVideo] = useState<string | null>(null);
  const showVideo = Boolean(videoUrl) && failedVideo !== videoUrl;

  useGsap(({ reduced, scope }) => {
    const knock = scope.querySelector<HTMLElement>(".hh-knock");
    const word = scope.querySelector<HTMLElement>(".hh-word");
    const pivot = scope.querySelector<HTMLElement>(".hh-pivot");
    const chars = scope.querySelectorAll<HTMLElement>(".hh-word .sc");
    const ui = scope.querySelectorAll<HTMLElement>(".hh-ui");
    // Intro animates the children, scroll animates the wrappers — two
    // tweens on the same element fought each other and could leave the
    // lede on screen under the finale (doubled tagline).
    const uiKids = scope.querySelectorAll<HTMLElement>(".hh-ui > *");
    const finale = scope.querySelector<HTMLElement>(".hh-finale");
    const finaleBits = scope.querySelectorAll<HTMLElement>(".hh-finale-fade");
    const media = scope.querySelector<HTMLElement>(".hh-media");
    if (!knock || !word || !pivot || reduced) return undefined;

    gsap.set(chars, { yPercent: 105 });
    gsap.set(uiKids, { opacity: 0, y: 24 });
    gsap.set(finaleBits, { opacity: 0, y: 40 });

    const stop = onPageReady(() => {
      gsap.timeline()
        .to(chars, { yPercent: 0, duration: 1.4, stagger: 0.07, ease: "sg.out" })
        .to(uiKids, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 0.6)
        .fromTo(media, { scale: 1.25 }, { scale: 1, duration: 2.4, ease: "sg.out" }, 0);
    });

    // Zoom origin = centre of the I's stem, measured live so it follows font loading/resizes.
    const setOrigin = () => {
      const kr = knock.getBoundingClientRect();
      const pr = pivot.getBoundingClientRect();
      const x = pr.left - kr.left + pr.width / 2;
      const y = pr.top - kr.top + pr.height * 0.52;
      gsap.set(knock, { transformOrigin: `${x}px ${y}px` });
    };

    const mm = gsap.matchMedia();
    mm.add("(min-width: 0px)", () => {
      setOrigin();
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scope,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          onRefresh: setOrigin,
        },
      });
      tl.to(ui, { autoAlpha: 0, y: -30, duration: 0.12, stagger: 0 }, 0)
        .to(knock, { scale: 60, duration: 0.62, ease: "power3.in" }, 0.02)
        .to(knock, { opacity: 0, duration: 0.06 }, 0.58)
        .fromTo(media, { filter: "brightness(1)" }, { filter: "brightness(0.62)", duration: 0.25, immediateRender: false }, 0.6)
        .to(finale, { autoAlpha: 1, duration: 0.01 }, 0.62)
        .to(finaleBits, { opacity: 1, y: 0, stagger: 0.04, duration: 0.2 }, 0.64)
        .to({}, { duration: 0.12 });
    });

    return () => {
      stop();
      mm.revert();
    };
  }, [showVideo], ref);

  return (
    <section ref={ref} className="hh" data-theme="paper" aria-labelledby="hh-title">
      <div className="hh-stage">
        <div className="hh-media" aria-hidden="true">
          {/* CSS brand glow: always there, so the letters are never empty
              (the old WebGL field sometimes failed to draw → black SCRIBES). */}
          <div className="hh-field">
            <span className="hh-blob hh-blob--1" />
            <span className="hh-blob hh-blob--2" />
            <span className="hh-blob hh-blob--3" />
          </div>
          {showVideo && videoUrl ? (
            <video
              src={videoUrl}
              poster={posterUrl ?? undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              onError={() => setFailedVideo(videoUrl)}
            />
          ) : null}
          <div className="hh-scrim" />
        </div>

        <div className="hh-knock" aria-hidden="true">
          <div className="hh-word">
            {Array.from(WORD).map((c, i) => (
              <span className="sw" key={i}>
                <span className={i === 3 ? "sc hh-pivot" : "sc"}>{c}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="hh-ui hh-top wrap">
          <p className="hh-tag">Creative Arts Ministry</p>
          <ul className="hh-values" aria-label="Our values">
            <li>Faith</li>
            <li>Creativity</li>
            <li>Purpose</li>
            <li>Community</li>
          </ul>
        </div>

        <div className="hh-ui hh-bottom wrap">
          <p className="hh-lede">A creative arts ministry where faith becomes expression.</p>
          <Badge text="Scroll to explore ✦ Scroll to explore ✦ " className="hh-badge">
            <span aria-hidden="true">↓</span>
          </Badge>
        </div>

        <div className="hh-finale wrap">
          <h1 id="hh-title" className="hh-finale-title">
            <span className="hh-finale-fade">Create</span>{" "}
            <span className="hh-finale-fade hh-finale-alt">with purpose.</span>
          </h1>
          <div className="hh-finale-row">
            <p className="hh-finale-fade hh-finale-copy">
              A creative arts ministry where faith becomes expression.
            </p>
            <div className="hh-finale-fade hh-finale-actions">
              <RollButton to="/about" variant="light" size="lg" cursor="Story">Discover our story</RollButton>
              <RollButton to="/chapters" variant="outline" size="lg">Find a chapter</RollButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
