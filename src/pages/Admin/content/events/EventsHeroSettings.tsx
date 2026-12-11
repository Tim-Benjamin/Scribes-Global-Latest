import PageHeader from "../../components/PageHeader";
import PageMediaEditor from "../../components/PageMediaEditor";
import { SIGNATURE_EVENTS } from "../../../../content/events";
import { PAGE_MEDIA_KEYS } from "../../../../lib/supabase/queries/pageMedia";

/** Backgrounds for the four signature events in the Events page hero. */
export default function EventsHeroSettings() {
  return (
    <div>
      <PageHeader
        title="Events hero"
        description="The slideshow at the top of the Events page shows our four signature gatherings. Choose a photo or video behind each one."
        actions={
          <a className="admin-button admin-button--ghost admin-button--inline" href="/events" target="_blank" rel="noreferrer">
            View the Events page
          </a>
        }
      />
      {SIGNATURE_EVENTS.map((e) => (
        <PageMediaEditor
          key={e.id}
          mediaKey={PAGE_MEDIA_KEYS.eventHero(e.id)}
          title={e.title}
          description={`${e.label} · ${e.timing}`}
          folder={`events-hero/${e.id}`}
        />
      ))}
    </div>
  );
}
