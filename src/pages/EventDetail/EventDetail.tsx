import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import EventDetailHero from "../../components/events/detail/EventDetailHero";
import EventOverview from "../../components/events/detail/EventOverview";
import EventLocation from "../../components/events/detail/EventLocation";
import EventGallery from "../../components/events/detail/EventGallery";
import EventVideos from "../../components/events/detail/EventVideos";
import EventRegistrationModal from "../../components/events/detail/EventRegistrationModal";
import EventRsvpModal from "../../components/events/detail/EventRsvpModal";
import EventNotFound from "../../components/events/detail/EventNotFound";
import { Marquee, Reveal, RollButton, Section, Split } from "../../fx";
import { useEvent } from "../../hooks/useEvent";
import { EVENT_FINAL } from "../../content/events";
import "../../components/events/ev-shared.css";
import "./event-detail.css";

export default function EventDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { event, loading, error, refetch } = useEvent(slug);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const closeRegistration = useCallback(() => setRegistrationOpen(false), []);
  const closeRsvp = useCallback(() => setRsvpOpen(false), []);

  if (loading) {
    return (
      <div className="page-event">
        <section className="evd-loading wrap" data-theme="paper" aria-busy="true" aria-label="Loading event">
          <span className="skeleton evd-sk evd-sk--kicker" />
          <span className="skeleton evd-sk evd-sk--title" />
          <span className="skeleton evd-sk evd-sk--title2" />
          <span className="evd-sk-strip">
            <span className="skeleton" />
            <span className="skeleton" />
            <span className="skeleton" />
          </span>
          <span className="skeleton evd-sk evd-sk--pic" />
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-event">
        <EventNotFound error={error} onRetry={refetch} />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="page-event">
        <EventNotFound />
      </div>
    );
  }

  return (
    <div className="page-event">
      <EventDetailHero event={event} />

      <EventOverview event={event} onRegister={() => setRegistrationOpen(true)} onRsvp={() => setRsvpOpen(true)} />

      <EventLocation event={event} />

      <EventGallery event={event} />

      <EventVideos event={event} />

      <Section theme="magenta" className="evd-final" ariaLabelledby="evd-final-title">
        <div className="evd-final-band" aria-hidden="true">
          <Marquee speed={90}>
            <span className="evd-final-word">
              {event.title}
              <svg viewBox="0 0 24 24"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg>
            </span>
          </Marquee>
        </div>
        <div className="wrap evd-final-inner">
          <p className="kicker">{EVENT_FINAL.kicker}</p>
          <Split as="h2" id="evd-final-title" text={EVENT_FINAL.title} by="chars" effect="rise" className="evd-final-title" />
          <Reveal className="evd-final-foot" stagger={0.1}>
            <p className="t-lead">{EVENT_FINAL.copy}</p>
            <div><RollButton to="/events" variant="light" size="lg" cursor="Events">{EVENT_FINAL.action}</RollButton></div>
          </Reveal>
        </div>
      </Section>

      <EventRegistrationModal event={event} open={registrationOpen} onClose={closeRegistration} />
      <EventRsvpModal event={event} open={rsvpOpen} onClose={closeRsvp} />
    </div>
  );
}
