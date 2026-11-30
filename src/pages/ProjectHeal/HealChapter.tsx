import { ExpandMedia, Media, Reveal, Section, Split, type Theme } from "../../fx";
import { HEAL_UI, type HealProject } from "../../content/project-heal";
import Rich from "./Rich";
import type { LightboxImage } from "./HealLightbox";

interface HealChapterProps {
  project: HealProject;
  theme: Theme;
  total: number;
  onOpen: (image: LightboxImage) => void;
}

/**
 * One sub-project told as a chapter: an opening shot grows to full
 * bleed with the project's name on it, then the story, the quote and
 * the photographs (each opens in the lightbox).
 */
export default function HealChapter({ project, theme, total, onOpen }: HealChapterProps) {
  const single = project.images.length === 1;
  const altFor = (i: number) => (single ? project.location : `${project.label} ${i + 1}`);

  return (
    <article id={project.id} className={`heal-ch heal-ch--${theme}`} aria-labelledby={`${project.id}-title`}>
      <div data-theme={theme}>
        <ExpandMedia src={project.images[0]} alt={project.location} className="heal-ch-open" length={1}>
          <div className="heal-ch-cover">
            <span className="heal-ch-count nums">{project.number}/{String(total).padStart(2, "0")}</span>
            <p className="heal-ch-name">{project.label}</p>
            <span className="heal-ch-year nums">{project.year}</span>
          </div>
        </ExpandMedia>
      </div>

      <Section theme={theme} className="heal-ch-body">
        <div className="wrap heal-ch-grid">
          <header className="heal-ch-head">
            <Reveal className="heal-ch-meta nums" stagger={0.06}>
              <span>{project.number}</span>
              <span>{project.year}</span>
              <span>{project.label}</span>
            </Reveal>
            <Split as="h3" id={`${project.id}-title`} text={project.location} className="heal-ch-title" effect="tilt" />
            <Reveal as="ul" className="heal-ch-tags" stagger={0.05}>
              {project.tags.map((tag) => (
                <li key={tag}><span aria-hidden="true">✓</span>{tag}</li>
              ))}
            </Reveal>
          </header>

          <div className="heal-ch-story">
            <Reveal className="heal-ch-copy" stagger={0.1}>
              {project.paragraphs.map((p, i) => <p key={i}><Rich text={p} /></p>)}
            </Reveal>

            {project.quote ? (
              <figure className="heal-ch-quote">
                <Split as="blockquote" text={`“${project.quote}”`} effect="blur" stagger={0.03} />
              </figure>
            ) : null}

            <div className={`heal-ch-photos heal-ch-photos--${project.images.length}`}>
              {project.images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  className="heal-ch-photo"
                  onClick={() => onOpen({ src, alt: altFor(i) })}
                  data-cursor={HEAL_UI.view}
                >
                  <Media src={src} alt={altFor(i)} reveal={i % 2 ? "left" : "up"} parallax={8} />
                  <span className="heal-ch-photo-tag">{single ? HEAL_UI.viewImage : HEAL_UI.view}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Section>
    </article>
  );
}
