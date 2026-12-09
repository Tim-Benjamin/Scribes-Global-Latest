import { useCallback, useState } from "react";
import { Marquee, Section, SectionHead, type Theme } from "../../fx";
import { HEAL_PROJECTS, HEAL_PROJECTS_HEAD } from "../../content/project-heal";
import HealHero from "./HealHero";
import HealPillars from "./HealPillars";
import HealStory from "./HealStory";
import HealTimeline from "./HealTimeline";
import HealChapter from "./HealChapter";
import HealGallery from "./HealGallery";
import HealCTA from "./HealCTA";
import HealLightbox, { type LightboxImage } from "./HealLightbox";
import "./project-heal.css";

const CHAPTER_THEMES: Theme[] = ["magenta", "cyan", "night", "purple"];

export default function ProjectHeal() {
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);
  const close = useCallback(() => setLightbox(null), []);

  return (
    <div className="page-heal">
      <HealHero />
      <HealPillars />
      <HealStory />
      <HealTimeline />

      <Section theme="paper" id="projects" className="heal-intro" ariaLabelledby="heal-intro-title">
        <div className="wrap">
          <SectionHead
            id="heal-intro-title"
            kicker={HEAL_PROJECTS_HEAD.kicker}
            title={HEAL_PROJECTS_HEAD.title}
            intro={HEAL_PROJECTS_HEAD.copy}
            size="xl"
          />
        </div>
        <Marquee className="heal-intro-band" speed={70}>
          {HEAL_PROJECTS.map((p) => (
            <span className="heal-intro-word" key={p.id}>
              {p.label}
              <span className="heal-intro-year nums">{p.year}</span>
              <span className="heal-intro-star" aria-hidden="true">✦</span>
            </span>
          ))}
        </Marquee>
      </Section>

      {HEAL_PROJECTS.map((project, i) => (
        <HealChapter
          key={project.id}
          project={project}
          theme={CHAPTER_THEMES[i % CHAPTER_THEMES.length]}
          total={HEAL_PROJECTS.length}
          onOpen={setLightbox}
        />
      ))}

      <HealGallery onOpen={setLightbox} />
      <HealCTA />
      <HealLightbox image={lightbox} onClose={close} />
    </div>
  );
}
