import { useMemo, useRef, useState } from "react";
import ChaptersHero from "../../components/chapters/ChaptersHero";
import ChaptersMap from "../../components/chapters/ChaptersMap";
import ChapterIndex from "../../components/chapters/ChapterIndex";
import ChaptersSkeleton from "../../components/chapters/ChaptersSkeleton";
import ChaptersEmptyState from "../../components/chapters/ChaptersEmptyState";
import ChaptersErrorState from "../../components/chapters/ChaptersErrorState";
import { useChapters } from "../../hooks/useChapters";
import { Marquee, Reveal, RollButton, Section, SectionHead, Split, gsap, useGsap } from "../../fx";
import { CHAPTERS_CTA, CHAPTERS_LIST } from "../../content/chapters";
import "./chapters.css";

type ChapterFilter = "all" | "campus" | "international";

export default function Chapters() {
  const { chapters, loading, error, refetch } = useChapters();
  const [filter, setFilter] = useState<ChapterFilter>("all");
  const ctaRef = useRef<HTMLElement>(null);

  const campusCount = chapters.filter((c) => Boolean(c.is_campus)).length;
  const internationalCount = chapters.length - campusCount;

  const filtered = useMemo(() => {
    if (filter === "campus") return chapters.filter((c) => Boolean(c.is_campus));
    if (filter === "international") return chapters.filter((c) => !c.is_campus);
    return chapters;
  }, [chapters, filter]);

  const ready = !loading && !error && chapters.length > 0;

  // CTA: radar rings swell out from behind the headline as it scrolls through.
  useGsap(({ reduced, scope }) => {
    if (reduced) return;
    const rings = scope.querySelectorAll<HTMLElement>(".chx-ring");
    gsap.fromTo(rings, { scale: 0.2, opacity: 0 }, {
      scale: (i: number) => 1 + i * 0.45,
      opacity: (i: number) => 0.9 - i * 0.22,
      ease: "none",
      stagger: 0.08,
      scrollTrigger: { trigger: scope, start: "top 90%", end: "center center", scrub: 1 },
    });
  }, [ready], ctaRef);

  const filters: { key: ChapterFilter; label: string; count: number; show: boolean }[] = [
    { key: "all", label: CHAPTERS_LIST.filters.all, count: chapters.length, show: true },
    { key: "campus", label: CHAPTERS_LIST.filters.campus, count: campusCount, show: campusCount > 0 },
    { key: "international", label: CHAPTERS_LIST.filters.international, count: internationalCount, show: internationalCount > 0 },
  ];

  return (
    <div className="page-chapters">
      <ChaptersHero count={chapters.length} loading={loading} />

      <ChaptersMap chapters={chapters} />

      {ready ? (
        <Section theme="night" flush className="chx-bands">
          <div className="chx-band chx-band--a">
            <Marquee speed={70} repeat={3}>
              {chapters.map((c) => (
                <span key={c.id} className="chx-band-item">
                  {c.name}
                  <span className="chx-band-star" aria-hidden="true">✦</span>
                </span>
              ))}
            </Marquee>
          </div>
          <div className="chx-band chx-band--b">
            <Marquee speed={55} repeat={3} reverse>
              {chapters.map((c) => (
                <span key={c.id} className="chx-band-item chx-band-item--alt">
                  {c.location}
                  <span className="chx-band-star" aria-hidden="true">✦</span>
                </span>
              ))}
            </Marquee>
          </div>
        </Section>
      ) : null}

      <Section theme="paper" id="chapters-list" className="chx-list" ariaLabelledby="chx-list-title">
        <div className="wrap">
          <SectionHead
            id="chx-list-title"
            kicker={CHAPTERS_LIST.kicker}
            title={CHAPTERS_LIST.title}
            size="xl"
            action={ready ? (
              <div className="chx-filter">
                <span className="chx-filter-label">{CHAPTERS_LIST.filterLabel}</span>
                <div className="chx-filter-group" role="group" aria-label={CHAPTERS_LIST.filterAria}>
                  {filters.filter((f) => f.show).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`chx-filter-btn ${filter === f.key ? "is-active" : ""}`}
                      aria-pressed={filter === f.key}
                      onClick={() => setFilter(f.key)}
                    >
                      {f.label}
                      <span className="chx-filter-n nums">{f.count}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : undefined}
          />

          {loading ? <ChaptersSkeleton /> : null}
          {!loading && error ? <ChaptersErrorState message={error} onRetry={refetch} /> : null}
          {!loading && !error && chapters.length === 0 ? <ChaptersEmptyState /> : null}
          {ready ? (
            filtered.length > 0 ? (
              <ChapterIndex chapters={filtered} playKey={filter} />
            ) : (
              <p className="state-note">{CHAPTERS_LIST.noMatch}</p>
            )
          ) : null}
        </div>
      </Section>

      {ready ? (
        <Section ref={ctaRef} theme="purple" className="chx-cta" ariaLabelledby="chx-cta-title">
          <div className="chx-rings" aria-hidden="true">
            <span className="chx-ring" />
            <span className="chx-ring" />
            <span className="chx-ring" />
            <span className="chx-ring" />
          </div>
          <div className="wrap chx-cta-inner">
            <Reveal><p className="kicker">{CHAPTERS_CTA.kicker}</p></Reveal>
            <h2 id="chx-cta-title" className="chx-cta-title">
              <Split as="span" text={CHAPTERS_CTA.titleTop} by="chars" className="chx-cta-top" stagger={0.02} />
              <Split as="span" text={CHAPTERS_CTA.titleBottom} by="chars" className="chx-cta-bottom" stagger={0.02} delay={0.2} />
            </h2>
            <Reveal className="chx-cta-row" stagger={0.1}>
              <p className="t-lead chx-cta-copy">{CHAPTERS_CTA.copy}</p>
              <div className="chx-cta-actions">
                <RollButton to={CHAPTERS_CTA.primaryTo} variant="light" size="lg" cursor="Join">{CHAPTERS_CTA.primary}</RollButton>
                <RollButton href={CHAPTERS_CTA.secondaryHref} external={false} variant="outline" size="lg">{CHAPTERS_CTA.secondary}</RollButton>
              </div>
            </Reveal>
          </div>
        </Section>
      ) : null}
    </div>
  );
}
