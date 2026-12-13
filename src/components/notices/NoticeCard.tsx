import { Link } from "react-router-dom";
import Countdown from "../countdown/Countdown";
import { ANNOUNCEMENT_LABELS, type Notice, type NoticeLink } from "../../lib/supabase/queries/announcements";

function Go({ link, className, onNavigate }: { link: NoticeLink; className: string; onNavigate?: () => void }) {
  if (link.href.startsWith("/")) {
    return (
      <Link to={link.href} className={className} onClick={onNavigate}>
        {link.label}
      </Link>
    );
  }
  return (
    <a href={link.href} className={className} target="_blank" rel="noopener noreferrer" onClick={onNavigate}>
      {link.label}
    </a>
  );
}

function Tag({ notice }: { notice: Notice }) {
  return (
    <span className={`nd-tag nd-tag--${notice.label}`}>
      <span className="nd-tag-dot" aria-hidden="true" />
      {ANNOUNCEMENT_LABELS[notice.label]}
    </span>
  );
}

type NoticeCardProps = {
  notice: Notice;
  /** Called when a visitor follows one of the card's links. */
  onNavigate?: () => void;
  /** Turns off the slow image zoom (admin preview). */
  still?: boolean;
};

/** One notice, in one of three shapes: photo + words, coloured words, or a flyer. */
export default function NoticeCard({ notice, onNavigate, still }: NoticeCardProps) {
  const { kind, links } = notice;

  if (kind === "image") {
    return (
      <article className="nd-card nd-card--image">
        <img className={`nd-flyer${still ? "" : " nd-zoom"}`} src={notice.image ?? undefined} alt={notice.imageAlt} draggable={false} />
        {links.length ? (
          <div className="nd-flyer-actions">
            {links.map((l, i) => (
              <Go key={l.href + i} link={l} onNavigate={onNavigate} className={`nd-btn ${i === 0 ? "nd-btn--light" : "nd-btn--glass"}`} />
            ))}
          </div>
        ) : null}
      </article>
    );
  }

  const isText = kind === "text";
  return (
    <article className={`nd-card nd-card--${kind}${isText ? ` nd-bg--${notice.background}` : ""}`}>
      {!isText && notice.image ? (
        <div className="nd-photo">
          <img className={still ? "" : "nd-zoom"} src={notice.image} alt="" draggable={false} />
        </div>
      ) : null}
      <div className="nd-body">
        <Tag notice={notice} />
        <h2 className="nd-title">{notice.title}</h2>
        {notice.body ? <p className="nd-text">{notice.body}</p> : null}
        {notice.meta ? <p className="nd-meta">{notice.meta}</p> : null}
        {notice.countdown ? (
          <Countdown start={notice.countdown.start} end={notice.countdown.end} size="sm" className="nd-cd" />
        ) : null}
        {notice.chips.length ? (
          <ul className="nd-chips" aria-label="Chapters">
            {notice.chips.slice(0, 8).map((c) => (
              <li key={c.href}>
                <Link to={c.href} className="nd-chip" onClick={onNavigate}>{c.label}</Link>
              </li>
            ))}
            {notice.chips.length > 8 ? (
              <li>
                <Link to="/chapters" className="nd-chip" onClick={onNavigate}>+{notice.chips.length - 8} more</Link>
              </li>
            ) : null}
          </ul>
        ) : null}
        {links.length ? (
          <div className="nd-actions">
            {links.map((l, i) => (
              <Go
                key={l.href + i}
                link={l}
                onNavigate={onNavigate}
                className={`nd-btn ${i === 0 ? (isText ? "nd-btn--light" : "nd-btn--dark") : isText ? "nd-btn--glass" : "nd-btn--line"}`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
