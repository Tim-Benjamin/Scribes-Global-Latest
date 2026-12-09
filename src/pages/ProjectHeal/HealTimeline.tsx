import { HorizontalScroll, Media } from "../../fx";
import { HEAL_INITIATIVE, HEAL_PROJECTS, HEAL_TIMELINE, HEAL_UI } from "../../content/project-heal";

/**
 * 2017 → 2023 as a pinned sideways journey. Each stop is a giant year,
 * the project it belongs to, and a link down to that project's chapter.
 */
export default function HealTimeline() {
  const [mark, span] = HEAL_INITIATIVE.imageIndex;
  return (
    <div data-theme="purple" className="heal-tl-wrap">
      <HorizontalScroll
        className="heal-tl"
        header={(
          <div className="heal-tl-head">
            <p className="heal-tl-mark">{mark}</p>
            <h2 className="heal-tl-title nums">{span}</h2>
          </div>
        )}
      >
        {HEAL_TIMELINE.map((item, i) => {
          const project = HEAL_PROJECTS.find((p) => p.label === item.label);
          return (
            <a
              key={item.label}
              href={project ? `#${project.id}` : "#projects"}
              className="heal-year"
              data-hs-card
              data-cursor="Read"
            >
              <span className="heal-year-node" aria-hidden="true" />
              <span className="heal-year-i nums">{String(i + 1).padStart(2, "0")}</span>
              <span className="heal-year-n nums" aria-hidden="true">{item.year}</span>
              <span className="heal-year-row">
                <span className="heal-year-label">
                  <span className="sr-only">{item.year} </span>{item.label}
                </span>
                <span className="heal-year-go">
                  <span className="roll" data-text={HEAL_UI.readChapter}>{HEAL_UI.readChapter}</span>
                </span>
              </span>
              <Media src={project?.images[0]} alt={item.label} reveal="none" parallax={0} className="heal-year-pic" />
            </a>
          );
        })}
      </HorizontalScroll>
    </div>
  );
}
