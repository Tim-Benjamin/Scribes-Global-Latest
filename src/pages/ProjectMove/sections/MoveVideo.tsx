import { useCallback, useState } from "react";
import { ExpandMedia, Split, Reveal, ScrubWords, RollButton, VideoModal } from "../../../fx";
import { MOVE_DONATION_URL, MOVE_VIDEO, MOVE_VIDEO_SECTION } from "../../../content/project-move";
import Runs from "../Runs";

/**
 * The vision film: its poster frame grows from a small window to the whole
 * screen, then a play disc lands on it. Below, the Great Commission inks in.
 */
export default function MoveVideo() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const S = MOVE_VIDEO_SECTION;

  return (
    <section className="mv-video" data-theme="night" aria-labelledby="mv-video-title">
      <header className="wrap mv-video-head">
        <Reveal><p className="kicker">{S.kicker}</p></Reveal>
        <h2 id="mv-video-title" className="t-display mv-video-title">
          <Split as="span" text={S.titleLead} effect="tilt" />{" "}
          <Split as="span" text={S.titleAccent} effect="tilt" delay={0.1} className="t-italic mv-accent" />
        </h2>
      </header>

      <ExpandMedia src={MOVE_VIDEO.thumbnail} alt={MOVE_VIDEO.thumbnailAlt} className="mv-xm" length={1.3}>
        <div className="mv-xm-overlay">
          <p className="mv-xm-window">{MOVE_VIDEO.windowLabel}</p>
          <button
            type="button"
            className="mv-play"
            onClick={() => setOpen(true)}
            data-cursor="Play"
            aria-label={MOVE_VIDEO.playAria}
          >
            <span className="mv-play-disc" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>
            </span>
            <span className="mv-play-label">{MOVE_VIDEO.playLabel}</span>
          </button>
          <ul className="mv-xm-scriptures">
            {S.scriptures.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
      </ExpandMedia>

      <div className="wrap mv-about section">
        <div className="mv-about-head">
          <Reveal><p className="kicker">{S.aboutKicker}</p></Reveal>
          <h3 className="t-h1 mv-about-title">
            <Split as="span" text={S.aboutTitleLead} effect="rise" />{" "}
            <Split as="span" text={S.aboutTitleAccent} effect="rise" delay={0.1} className="t-italic mv-accent" />
          </h3>
        </div>
        <div className="mv-about-body">
          <Reveal><p className="t-lead"><Runs runs={S.intro} /></p></Reveal>
          <blockquote className="mv-bigquote">
            <ScrubWords as="p" text={S.quote} highlight={["disciples", "nations"]} />
            <cite>{S.quoteCite}</cite>
          </blockquote>
          <Reveal className="mv-about-copy" stagger={0.1}>
            {S.body.map((p, i) => <p key={i} className="t-body"><Runs runs={p} /></p>)}
          </Reveal>
          <Reveal className="mv-about-foot">
            <ul className="mv-tags">
              {S.tags.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <RollButton href={MOVE_DONATION_URL} variant="light" size="lg" cursor="Give">{S.cta}</RollButton>
          </Reveal>
        </div>
      </div>

      <VideoModal embedUrl={open ? MOVE_VIDEO.embedUrl : null} title={MOVE_VIDEO.iframeTitle} onClose={close} />
    </section>
  );
}
