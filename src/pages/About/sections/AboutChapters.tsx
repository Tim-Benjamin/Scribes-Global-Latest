import { useState } from "react";
import { ExpandMedia, Reveal, RollButton, Section, Split } from "../../../fx";
import { ABOUT_CHAPTERS, ABOUT_IMAGES } from "../../../content/about";

function ChapterLogo({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const short = name.replace(/^Scribes\s+/i, "");
  return (
    <span className="ab-ch-logo">
      {failed ? (
        <span className="ab-ch-logo-fallback" aria-hidden="true">{short}</span>
      ) : (
        <img src={src} alt={`${name} logo`} loading="lazy" onError={() => setFailed(true)} />
      )}
    </span>
  );
}

/**
 * The chapters photograph grows from a framed card to full-bleed
 * while pinned; the call to action rises over it. The campus list
 * follows on night.
 */
export default function AboutChapters() {
  return (
    <Section theme="night" flush className="ab-ch" ariaLabelledby="ab-ch-title">
      <ExpandMedia src={ABOUT_IMAGES.chapters} alt="" className="ab-ch-xm" length={1.3}>
        <div className="ab-ch-over">
          <p className="kicker">{ABOUT_CHAPTERS.kicker}</p>
          <h2 id="ab-ch-title" className="t-mega ab-ch-title">
            <span className="ab-line">{ABOUT_CHAPTERS.title[0]}</span>
            <span className="ab-line ab-line--indent t-outline">{ABOUT_CHAPTERS.title[1]}</span>
          </h2>
          <p className="t-lead ab-ch-intro">{ABOUT_CHAPTERS.intro}</p>
        </div>
      </ExpandMedia>

      <div className="wrap ab-ch-list section">
        <Reveal as="ul" className="ab-ch-grid" stagger={0.08}>
          {ABOUT_CHAPTERS.items.map((c) => (
            <li className="ab-ch-card" key={c.name}>
              <ChapterLogo src={c.logo} name={c.name} />
              <h3 className="t-h3">{c.name}</h3>
              <p className="t-small ab-ch-school">{c.school}</p>
            </li>
          ))}
        </Reveal>
        <div className="ab-ch-foot">
          <Split as="p" text={ABOUT_CHAPTERS.note} className="t-h2 ab-ch-note" />
          <Reveal>
            <RollButton to={ABOUT_CHAPTERS.cta.to} size="lg" variant="light" cursor="View">{ABOUT_CHAPTERS.cta.label}</RollButton>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
