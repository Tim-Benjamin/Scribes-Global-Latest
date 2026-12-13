import type { FeaturedEventItem } from "../../../lib/supabase/queries/home";
import { storageUrl } from "../../../lib/supabase/storage";
import { availabilityLabel, eventDateParts } from "../../../lib/events/format";
import SectionHead from "../../../fx/SectionHead";
import StackCards from "../../../fx/StackCards";
import RollButton from "../../../fx/RollButton";
import Media from "../../../fx/Media";
import Reveal from "../../../fx/Reveal";
import { HOME_EVENTS } from "../../../content/home";
import Countdown from "../../../components/countdown/Countdown";

interface HomeEventsProps {
  events: FeaturedEventItem[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}

const TONES = ["paper", "cyan", "magenta", "purple"] as const;

export default function HomeEvents({ events, loading, error, onRetry }: HomeEventsProps) {
  const list = Array.isArray(events) ? events : [];

  return (
    <section className="he section" data-theme="night" aria-labelledby="he-title">
      <div className="wrap">
        <SectionHead
          id="he-title"
          kicker={HOME_EVENTS.kicker}
          title={HOME_EVENTS.title}
          size="xl"
          action={<RollButton to="/events" variant="outline" cursor="Events">{HOME_EVENTS.all}</RollButton>}
        />

        {loading ? (
          <div className="he-skeleton skeleton" aria-label="Loading events" />
        ) : error ? (
          <div className="state-note" role="alert">
            <p><strong>{HOME_EVENTS.errorTitle}</strong></p>
            <p>{HOME_EVENTS.errorCopy}</p>
            <button type="button" onClick={onRetry}>Try again</button>
          </div>
        ) : list.length === 0 ? (
          <Reveal className="he-empty">
            <span className="he-empty-n nums" aria-hidden="true">00</span>
            <div className="he-empty-copy">
              <h3 className="t-h2">{HOME_EVENTS.emptyTitle}</h3>
              <p>{HOME_EVENTS.emptyCopy}</p>
              <RollButton to="/events" variant="light">{HOME_EVENTS.emptyCta}</RollButton>
            </div>
          </Reveal>
        ) : (
          <StackCards top="11vh">
            {list.map((event, i) => {
              const date = eventDateParts(event.start_date, event.end_date);
              const status = availabilityLabel(event);
              const image = storageUrl("event-media", event.hero_image);
              return (
                <article key={event.id} className={`he-card theme-${TONES[i % TONES.length]}`}>
                  <div className="he-card-date">
                    <span className="he-card-day nums">{date.day}</span>
                    <span className="he-card-my nums">{date.month} {date.year}</span>
                  </div>
                  <div className="he-card-body">
                    {event.event_type ? <span className="he-chip">{event.event_type}</span> : null}
                    <h3 className="he-card-title">{event.title}</h3>
                    <p className="he-card-meta">
                      {event.location ? <span>{event.location}</span> : null}
                      {status ? <span className="he-card-status">{status}</span> : null}
                    </p>
                    <Countdown start={event.start_date} end={event.end_date} size="md" className="he-card-cd" />
                    <RollButton to={`/events/${event.slug}`} cursor="Event">View event</RollButton>
                  </div>
                  <Media className="he-card-media" src={image} alt={event.title} parallax={10} reveal="none" />
                </article>
              );
            })}
          </StackCards>
        )}
      </div>
    </section>
  );
}
