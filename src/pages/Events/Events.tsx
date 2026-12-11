import { useMemo, useState } from "react";
import SignatureHero from "../../components/events/signature/SignatureHero";
import FeaturedEvent from "../../components/events/FeaturedEvent";
import EventsFilter, { type FilterOption } from "../../components/events/EventsFilter";
import EventIndexList from "../../components/events/EventIndexList";
import PastEventsRail from "../../components/events/PastEventsRail";
import EventsCta from "../../components/events/EventsCta";
import EventsSkeleton from "../../components/events/EventsSkeleton";
import EventsEmptyState from "../../components/events/EventsEmptyState";
import EventsErrorState from "../../components/events/EventsErrorState";
import { Reveal, RollButton, Section, SectionHead } from "../../fx";
import { useEvents } from "../../hooks/useEvents";
import { groupEvents, pickFeaturedEvent } from "../../lib/events/groups";
import type { EventDisplayStatus } from "../../lib/supabase/queries/events";
import { EVENTS_EXPLORER } from "../../content/events";
import "../../components/events/ev-shared.css";
import "./events.css";

type EventsFilterValue = "all" | EventDisplayStatus;

const F = EVENTS_EXPLORER.filters;

export default function Events() {
  const { events, loading, error, refetch } = useEvents();
  const [filter, setFilter] = useState<EventsFilterValue>("all");

  const groups = useMemo(() => groupEvents(events), [events]);
  const featuredEvent = useMemo(() => pickFeaturedEvent(events, groups), [events, groups]);

  const filteredEvents = useMemo(() => {
    if (filter === "all") return [...groups.ongoing, ...groups.upcoming, ...groups.past, ...groups.cancelled];
    return groups[filter];
  }, [groups, filter]);

  // In the "All" view, past gatherings move to their own rail below the index.
  const listEvents = filter === "all" ? filteredEvents.filter((e) => !groups.past.includes(e)) : filteredEvents;
  const showPastRail = filter === "all" && groups.past.length > 0;

  const options = useMemo(() => {
    const list: FilterOption<EventsFilterValue>[] = [{ value: "all", label: F.all, count: events.length }];
    if (groups.ongoing.length > 0 || groups.upcoming.length > 0) {
      list.push({ value: "upcoming", label: F.upcoming, count: groups.upcoming.length });
    }
    if (groups.ongoing.length > 0) list.push({ value: "ongoing", label: F.ongoing, count: groups.ongoing.length });
    if (groups.past.length > 0) list.push({ value: "past", label: F.past, count: groups.past.length });
    if (groups.cancelled.length > 0) list.push({ value: "cancelled", label: F.cancelled, count: groups.cancelled.length });
    return list;
  }, [events.length, groups]);

  const hasEvents = !loading && !error && events.length > 0;

  return (
    <div className="page-events">
      <SignatureHero
        events={events}
        upcomingCount={groups.upcoming.length + groups.ongoing.length}
        totalCount={events.length}
        loading={loading}
      />

      {loading ? <EventsSkeleton /> : null}
      {!loading && error ? <EventsErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error && events.length === 0 ? <EventsEmptyState /> : null}

      {hasEvents ? (
        <>
          {featuredEvent ? <FeaturedEvent event={featuredEvent} /> : null}

          <Section theme="paper" id="ev-explorer" className="evx" ariaLabelledby="evx-title">
            <div className="wrap">
              <SectionHead id="evx-title" kicker={EVENTS_EXPLORER.kicker} title={EVENTS_EXPLORER.title} size="xl" />

              <div className="evx-bar">
                <p className="evx-count">
                  <span>{EVENTS_EXPLORER.browse}</span>
                  <strong className="nums">
                    {filteredEvents.length} {filteredEvents.length === 1 ? EVENTS_EXPLORER.event : EVENTS_EXPLORER.events}
                  </strong>
                </p>
                <EventsFilter options={options} value={filter} onChange={setFilter} label={EVENTS_EXPLORER.filterLabel} />
              </div>

              {listEvents.length > 0 ? (
                <EventIndexList events={listEvents} />
              ) : filteredEvents.length === 0 ? (
                <Reveal className="evx-empty">
                  <span className="evx-empty-n nums" aria-hidden="true">0</span>
                  <div>
                    <p className="kicker">{EVENTS_EXPLORER.filterEmpty.kicker}</p>
                    <h3 className="t-h2">{EVENTS_EXPLORER.filterEmpty.title}</h3>
                    <RollButton variant="outline" onClick={() => setFilter("all")}>{EVENTS_EXPLORER.filterEmpty.action}</RollButton>
                  </div>
                </Reveal>
              ) : null}
            </div>
          </Section>

          {showPastRail ? <PastEventsRail events={groups.past} /> : null}

          <EventsCta />
        </>
      ) : null}
    </div>
  );
}
