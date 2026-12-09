import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CountUp, gsap, prefersReducedMotion, Reveal, RollButton, Section, Split } from "../../../fx";
import { Flip } from "../../../fx/gsap";
import type { VolunteerOpportunity } from "../../../lib/supabase/queries/volunteer";
import { VOLUNTEER_OPPORTUNITIES as C } from "../../../content/volunteer";
import TiltCard from "../fx/TiltCard";
import { formatOpportunityLabel } from "../format";

interface Props {
  opportunities: VolunteerOpportunity[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  onApply: (opportunity?: VolunteerOpportunity) => void;
  selectedId: number | null;
}

const ALL = "__all__";

function urgencyKey(value: string) {
  return value.toLowerCase().replace(/[^a-z]/g, "");
}

export default function VolunteerOpportunities({
  opportunities, loading, error, refetch, onApply, selectedId,
}: Props) {
  const [dept, setDept] = useState(ALL);
  const gridRef = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const departments = useMemo(
    () => Array.from(new Set(opportunities.map((item) => item.department))),
    [opportunities],
  );
  const totalNeeded = useMemo(
    () => opportunities.reduce((total, item) => total + (item.volunteers_needed ?? 0), 0),
    [opportunities],
  );

  const activeDept = dept === ALL || departments.includes(dept) ? dept : ALL;

  const choose = (next: string) => {
    if (next === activeDept) return;
    const grid = gridRef.current;
    if (grid && !prefersReducedMotion()) {
      flipState.current = Flip.getState(grid.querySelectorAll(".vo-card"));
    }
    setDept(next);
  };

  useLayoutEffect(() => {
    const state = flipState.current;
    const grid = gridRef.current;
    if (!state || !grid) return;
    flipState.current = null;
    Flip.from(state, {
      targets: grid.querySelectorAll(".vo-card"),
      duration: 0.8,
      ease: "sg.inOut",
      absolute: true,
      stagger: 0.03,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: "sg.out" }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.4 }),
    });
  }, [activeDept]);

  const showData = !loading && !error && opportunities.length > 0;

  return (
    <Section theme="night" id="opportunities" className="vo-opps" ariaLabelledby="vo-opps-title">
      <div className="wrap">
        <header className="vo-opps-head">
          <div className="vo-opps-heading">
            <Reveal><p className="kicker">{C.kicker}</p></Reveal>
            <Split as="h2" id="vo-opps-title" text={C.title} className="t-display" effect="tilt" />
          </div>
          {showData ? (
            <Reveal as="dl" className="vo-stats" stagger={0.08}>
              <div>
                <dt>{C.stats.roles}</dt>
                <dd><CountUp value={opportunities.length} /></dd>
              </div>
              <div>
                <dt>{C.stats.teams}</dt>
                <dd><CountUp value={departments.length} /></dd>
              </div>
              <div>
                <dt>{C.stats.needed}</dt>
                <dd><CountUp value={totalNeeded} /></dd>
              </div>
            </Reveal>
          ) : null}
        </header>

        {loading ? (
          <div className="vo-grid" aria-busy="true" aria-label="Loading opportunities">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="vo-skel">
                <span className="skeleton" style={{ width: "34%", height: "0.9rem" }} />
                <span className="skeleton" style={{ width: "78%", height: "2.4rem" }} />
                <span className="skeleton" style={{ width: "100%", height: "4.5rem" }} />
                <span className="skeleton" style={{ width: "48%", height: "2.8rem", borderRadius: "999px" }} />
              </div>
            ))}
          </div>
        ) : null}

        {!loading && error ? (
          <div className="vo-state" role="alert">
            <span className="vo-state-orb vo-state-orb--warn" aria-hidden="true" />
            <p className="vo-state-label">{C.error.label}</p>
            <h3 className="t-h2">{C.error.title}</h3>
            <p className="vo-state-copy">{error}</p>
            <RollButton variant="light" onClick={() => refetch()} icon={<span>↻</span>}>{C.error.retry}</RollButton>
          </div>
        ) : null}

        {!loading && !error && opportunities.length === 0 ? (
          <div className="vo-state">
            <span className="vo-state-orb" aria-hidden="true" />
            <p className="vo-state-label">{C.empty.label}</p>
            <Split as="h3" text={C.empty.title} className="t-h1" />
            <p className="vo-state-copy">{C.empty.copy}</p>
            <RollButton variant="light" size="lg" onClick={() => onApply()}>{C.empty.cta}</RollButton>
          </div>
        ) : null}

        {showData ? (
          <>
            {departments.length > 1 ? (
              <div className="vo-filters" role="group" aria-label="Filter by team">
                {[ALL, ...departments].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`vo-filter ${activeDept === d ? "is-on" : ""}`}
                    aria-pressed={activeDept === d}
                    onClick={() => choose(d)}
                  >
                    {d === ALL ? C.all : d}
                    <span className="vo-filter-n nums">
                      {d === ALL ? opportunities.length : opportunities.filter((o) => o.department === d).length}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}

            <div ref={gridRef} className="vo-grid">
              {opportunities.map((o) => {
                const hidden = activeDept !== ALL && o.department !== activeDept;
                const needed = o.volunteers_needed ?? 1;
                return (
                  <div
                    key={o.id}
                    className={`vo-card ${selectedId === o.id ? "is-selected" : ""}`}
                    data-flip-id={`vo-${o.id}`}
                    style={hidden ? { display: "none" } : undefined}
                  >
                    <TiltCard className="vo-card-tilt">
                      <div className="vo-card-top">
                        <span className="vo-dept">{o.department}</span>
                        {o.urgency ? (
                          <span className={`vo-urgency vo-urgency--${urgencyKey(o.urgency)}`}>
                            {formatOpportunityLabel(o.urgency)}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="vo-card-title t-h2">{o.title}</h3>
                      <p className="vo-card-desc">{o.description}</p>
                      {o.requirements ? (
                        <div className="vo-req">
                          <span>{C.role.requirements}</span>
                          <p>{o.requirements}</p>
                        </div>
                      ) : null}
                      <dl className="vo-facts">
                        <div>
                          <dt>{C.role.commitment}</dt>
                          <dd>{o.time_commitment || C.role.flexible}</dd>
                        </div>
                        <div>
                          <dt>{C.role.location}</dt>
                          <dd>{formatOpportunityLabel(o.location_type) || C.role.flexible}</dd>
                        </div>
                      </dl>
                      <div className="vo-card-foot">
                        <div className="vo-needed">
                          <span className="vo-needed-n"><CountUp value={needed} duration={1.4} /></span>
                          <span className="vo-needed-l">{C.role.needed}</span>
                        </div>
                        <RollButton variant="light" cursor="Apply" onClick={() => onApply(o)}
                          icon={<svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                        >
                          {C.role.apply}
                        </RollButton>
                      </div>
                    </TiltCard>
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </div>
    </Section>
  );
}
