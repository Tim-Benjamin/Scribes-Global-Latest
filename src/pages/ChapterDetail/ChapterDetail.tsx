import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import ChapterHero from "../../components/chapters/detail/ChapterHero";
import ChapterInfo from "../../components/chapters/detail/ChapterInfo";
import ChapterContact from "../../components/chapters/detail/ChapterContact";
import ChapterLocation from "../../components/chapters/detail/ChapterLocation";
import ChapterGallery from "../../components/chapters/detail/ChapterGallery";
import JoinChapterModal from "../../components/chapters/detail/JoinChapterModal";
import ChapterNotFound from "../../components/chapters/detail/ChapterNotFound";
import { useChapter } from "../../hooks/useChapter";
import { Badge, Magnetic, Reveal, RollButton, Section, Split } from "../../fx";
import { CHAPTER_ABOUT, CHAPTER_CTA } from "../../content/chapters";
import "./chapter-detail.css";

export default function ChapterDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { chapter, loading, error, refetch } = useChapter(slug);
  const [joinOpen, setJoinOpen] = useState(false);
  const openJoin = useCallback(() => setJoinOpen(true), []);
  const closeJoin = useCallback(() => setJoinOpen(false), []);

  if (loading) {
    return (
      <div className="page-chapter">
        <section className="chd-loading wrap" data-theme="paper" aria-busy="true">
          <span className="skeleton chd-loading-a" />
          <span className="skeleton chd-loading-b" />
          <span className="skeleton chd-loading-c" />
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-chapter">
        <ChapterNotFound error={error} onRetry={refetch} />
      </div>
    );
  }

  if (!chapter) {
    return (
      <div className="page-chapter">
        <ChapterNotFound />
      </div>
    );
  }

  return (
    <div className="page-chapter">
      <ChapterHero chapter={chapter} />
      <ChapterInfo chapter={chapter} onJoin={openJoin} />
      <ChapterContact chapter={chapter} />
      <ChapterGallery chapter={chapter} />
      <ChapterLocation chapter={chapter} />

      <Section theme="magenta" className="chd-cta" ariaLabelledby="chd-cta-title">
        <div className="wrap chd-cta-inner">
          <div className="chd-cta-copy">
            <Reveal><p className="kicker">{CHAPTER_CTA.kicker}</p></Reveal>
            <h2 id="chd-cta-title" className="chd-cta-title">
              <Split as="span" text={CHAPTER_CTA.titleTop} by="chars" stagger={0.02} className="chd-cta-top" />
              <Split as="span" text={CHAPTER_CTA.titleBottom} by="chars" stagger={0.02} delay={0.15} className="chd-cta-bottom" />
            </h2>
            <Reveal className="chd-cta-row" stagger={0.1}>
              <p className="t-lead chd-cta-text">
                {CHAPTER_CTA.copyBefore} <strong>{chapter.name}</strong> {CHAPTER_CTA.copyAfter}
              </p>
              <div className="chd-cta-actions">
                <RollButton onClick={openJoin} variant="light" size="lg" cursor="Join">{CHAPTER_CTA.join(chapter.name)}</RollButton>
                <RollButton to="/chapters" variant="outline" size="lg">{CHAPTER_CTA.other}</RollButton>
              </div>
            </Reveal>
          </div>

          <Magnetic strength={0.35}>
            <button type="button" className="chd-cta-badge" onClick={openJoin} aria-label={CHAPTER_CTA.join(chapter.name)} data-cursor="Join">
              <Badge text={`${CHAPTER_ABOUT.join} ✦ ${CHAPTER_ABOUT.join} ✦ `}>
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </Badge>
            </button>
          </Magnetic>
        </div>
      </Section>

      <JoinChapterModal chapter={chapter} open={joinOpen} onClose={closeJoin} />
    </div>
  );
}
