import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Badge,
  Marquee,
  PageHero,
  Reveal,
  RollButton,
  ScrollTrigger,
  Section,
  Split,
  useGsap,
} from "../../fx";
import { submitInvitation } from "../../lib/supabase/mutations/invitations";
import {
  AUDIENCE_SIZES,
  BUDGET_RANGES,
  DURATIONS,
  EVENT_TYPES,
  INVITE_FINAL,
  INVITE_FORM,
  INVITE_FORM_HEAD,
  INVITE_HERO,
  INVITE_SUCCESS,
  PERFORMANCE_TYPES,
} from "../../content/invite-us";
import { HOME_IMAGES } from "../../content/home";
import InviteProcess from "./sections/InviteProcess";
import InviteBring from "./sections/InviteBring";
import ChipGroup from "./fx/ChipGroup";
import Celebrate from "./fx/Celebrate";
import { useScrollToId } from "./fx/useScrollToId";
import "./invite-us.css";

/* =========================================================
   TYPES
========================================================= */

type InvitationForm = {
  name: string;
  email: string;
  phone: string;
  organization: string;
  eventType: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  audienceSize: string;
  duration: string;
  performanceType: string;
  budgetRange: string;
  additionalDetails: string;
  website: string;
};

type SubmitState = "idle" | "submitting" | "success" | "error";

const INITIAL_FORM: InvitationForm = {
  name: "",
  email: "",
  phone: "",
  organization: "",
  eventType: "",
  eventDate: "",
  eventTime: "",
  venue: "",
  audienceSize: "",
  duration: "",
  performanceType: "",
  budgetRange: "",
  additionalDetails: "",
  website: "",
};

const REQUIRED: (keyof InvitationForm)[] = ["name", "email", "phone", "eventType", "eventDate", "venue"];

/* =========================================================
   PAGE
========================================================= */

export default function InviteUs() {
  const [form, setForm] = useState<InvitationForm>(INITIAL_FORM);
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [error, setError] = useState<string | null>(null);
  const scrollToId = useScrollToId();
  const formRef = useRef<HTMLDivElement>(null);

  const updateField = (field: keyof InvitationForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitState === "submitting") return;
    setError(null);

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.eventType.trim() ||
      !form.eventDate ||
      !form.venue.trim()
    ) {
      setSubmitState("error");
      setError(INVITE_FORM.requiredError);
      return;
    }

    try {
      setSubmitState("submitting");
      await submitInvitation({
        name: form.name,
        email: form.email,
        phone: form.phone,
        organization: form.organization,
        event_type: form.eventType,
        event_date: form.eventDate,
        event_time: form.eventTime,
        venue: form.venue,
        audience_size: form.audienceSize,
        duration: form.duration,
        performance_type: form.performanceType,
        budget_range: form.budgetRange,
        additional_details: form.additionalDetails,
        website: form.website,
      });
      setSubmitState("success");
      setForm(INITIAL_FORM);
      scrollToId("invitation-form");
    } catch (err) {
      console.error("[InviteUs] Submission failed:", err);
      setSubmitState("error");
      setError(err instanceof Error ? err.message : INVITE_FORM.fallbackError);
    }
  };

  const isSuccess = submitState === "success";

  // Height changes when the form swaps for the thank-you panel.
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [isSuccess]);

  // Light up each form group's numeral while it holds the viewport.
  useGsap(({ scope }) => {
    const groups = scope.querySelectorAll<HTMLElement>(".fk-group");
    const triggers = Array.from(groups).map((g) => ScrollTrigger.create({
      trigger: g,
      start: "top 60%",
      end: "bottom 40%",
      toggleClass: "is-active",
    }));
    return () => triggers.forEach((t) => t.kill());
  }, [isSuccess], formRef);

  const pickPerformance = (value: string) => {
    updateField("performanceType", value);
    scrollToId("iu-experience");
  };

  const filled = REQUIRED.filter((k) => form[k].trim() !== "").length;
  const finalLines = INVITE_FINAL.title.split("\n");

  return (
    <div className="page-invite">
      {/* ================= HERO ================= */}
      <PageHero
        variant="split"
        kicker={INVITE_HERO.kicker}
        title={INVITE_HERO.title}
        intro={<p>{INVITE_HERO.intro}</p>}
        image={HOME_IMAGES.poetry}
        imageAlt={INVITE_HERO.imageAlt}
        badge="Start your invitation ✦ Start your invitation ✦ "
        className="iu-hero"
        actions={(
          <RollButton size="lg" cursor="Go" onClick={() => scrollToId("invitation-form")}>
            {INVITE_HERO.cta}
          </RollButton>
        )}
      />

      {/* ================= EVENT TYPES — crossing bands ================= */}
      <Section theme="paper" flush className="iu-bands" ariaLabel={INVITE_FORM.labels.eventType.replace(" *", "")}>
        <div className="iu-band iu-band--a theme-night">
          <Marquee speed={70} repeat={2}>
            {EVENT_TYPES.slice(0, 5).map((t) => (
              <span key={t} className="iu-band-item">{t}<i aria-hidden="true" /></span>
            ))}
          </Marquee>
        </div>
        <div className="iu-band iu-band--b theme-cyan">
          <Marquee speed={60} repeat={2} reverse>
            {EVENT_TYPES.slice(5).map((t) => (
              <span key={t} className="iu-band-item">{t}<i aria-hidden="true" /></span>
            ))}
          </Marquee>
        </div>
      </Section>

      {/* ================= PROCESS (pinned) ================= */}
      <InviteProcess />

      {/* ================= WHAT WE BRING ================= */}
      <InviteBring selected={form.performanceType} onPick={pickPerformance} />

      {/* ================= FORM ================= */}
      <Section theme="purple" id="invitation-form" className="iu-form-section" ariaLabelledby="iu-form-title">
        <div ref={formRef} className="wrap">
          <header className="iu-form-head">
            <div>
              <Reveal><p className="kicker">{INVITE_FORM_HEAD.kicker}</p></Reveal>
              <Split as="h2" id="iu-form-title" text={INVITE_FORM_HEAD.title} className="t-mega iu-form-title" by="chars" stagger={0.022} />
            </div>
            {!isSuccess ? (
              <Reveal className="iu-meter">
                <span className="iu-meter-n nums" aria-live="polite">{filled}<span>/{REQUIRED.length}</span></span>
                <span className="iu-meter-bar" aria-hidden="true">
                  <span style={{ transform: `scaleX(${filled / REQUIRED.length})` }} />
                </span>
                <span className="iu-meter-l t-small">Required fields</span>
              </Reveal>
            ) : null}
          </header>

          {!isSuccess ? (
            <form className="fk-form" onSubmit={handleSubmit}
              {...{ toolname: "invite_scribes_global", tooldescription: "Request Scribes Global (poetry, worship, dance ministry) for an event: name, email, phone, event type, date, venue and details. The visitor reviews and sends it." }}>
              {/* Honeypot */}
              <label className="hp-field" aria-hidden="true">
                {INVITE_FORM.honeypot}
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  tabIndex={-1}
                  autoComplete="off"
                  onChange={(e) => updateField("website", e.target.value)}
                />
              </label>

              {/* 01 — Contact */}
              <fieldset className="fk-group" aria-labelledby="iu-g1">
                <div className="fk-group-head">
                  <span className="fk-group-num nums" aria-hidden="true">01</span>
                  <h3 className="fk-group-title" id="iu-g1">{INVITE_FORM.groups.contact}</h3>
                </div>
                <div className="fk-group-body">
                  <div className="fk-grid">
                    <div className="field">
                      <label htmlFor="iu-name">{INVITE_FORM.labels.name}</label>
                      <input id="iu-name" type="text" value={form.name} autoComplete="name" required onChange={(e) => updateField("name", e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="iu-email">{INVITE_FORM.labels.email}</label>
                      <input id="iu-email" type="email" value={form.email} autoComplete="email" required onChange={(e) => updateField("email", e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="iu-phone">{INVITE_FORM.labels.phone}</label>
                      <input id="iu-phone" type="tel" value={form.phone} autoComplete="tel" required onChange={(e) => updateField("phone", e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="iu-org">{INVITE_FORM.labels.organization}</label>
                      <input id="iu-org" type="text" value={form.organization} placeholder={INVITE_FORM.placeholders.organization} onChange={(e) => updateField("organization", e.target.value)} />
                    </div>
                  </div>
                </div>
              </fieldset>

              {/* 02 — Event */}
              <fieldset className="fk-group" aria-labelledby="iu-g2">
                <div className="fk-group-head">
                  <span className="fk-group-num nums" aria-hidden="true">02</span>
                  <h3 className="fk-group-title" id="iu-g2">{INVITE_FORM.groups.event}</h3>
                </div>
                <div className="fk-group-body">
                  <ChipGroup
                    legend={INVITE_FORM.labels.eventType}
                    prompt={INVITE_FORM.prompts.eventType}
                    options={EVENT_TYPES}
                    value={form.eventType}
                    onChange={(v) => updateField("eventType", v)}
                    required
                  />
                  <div className="fk-grid">
                    <div className="field">
                      <label htmlFor="iu-date">{INVITE_FORM.labels.eventDate}</label>
                      <input id="iu-date" type="date" value={form.eventDate} required onChange={(e) => updateField("eventDate", e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="iu-time">{INVITE_FORM.labels.eventTime}</label>
                      <input id="iu-time" type="time" value={form.eventTime} onChange={(e) => updateField("eventTime", e.target.value)} />
                    </div>
                    <div className="field fk-wide">
                      <label htmlFor="iu-venue">{INVITE_FORM.labels.venue}</label>
                      <input id="iu-venue" type="text" value={form.venue} required placeholder={INVITE_FORM.placeholders.venue} onChange={(e) => updateField("venue", e.target.value)} />
                    </div>
                  </div>
                  <ChipGroup
                    legend={INVITE_FORM.labels.audienceSize}
                    prompt={INVITE_FORM.prompts.audienceSize}
                    options={AUDIENCE_SIZES}
                    value={form.audienceSize}
                    onChange={(v) => updateField("audienceSize", v)}
                  />
                  <ChipGroup
                    legend={INVITE_FORM.labels.duration}
                    prompt={INVITE_FORM.prompts.duration}
                    options={DURATIONS}
                    value={form.duration}
                    onChange={(v) => updateField("duration", v)}
                  />
                </div>
              </fieldset>

              {/* 03 — Experience */}
              <fieldset className="fk-group" aria-labelledby="iu-g3" id="iu-experience">
                <div className="fk-group-head">
                  <span className="fk-group-num nums" aria-hidden="true">03</span>
                  <h3 className="fk-group-title" id="iu-g3">{INVITE_FORM.groups.experience}</h3>
                </div>
                <div className="fk-group-body">
                  <ChipGroup
                    legend={INVITE_FORM.labels.performanceType}
                    prompt={INVITE_FORM.prompts.performanceType}
                    options={PERFORMANCE_TYPES}
                    value={form.performanceType}
                    onChange={(v) => updateField("performanceType", v)}
                  />
                  <ChipGroup
                    legend={INVITE_FORM.labels.budgetRange}
                    prompt={INVITE_FORM.prompts.budgetRange}
                    options={BUDGET_RANGES}
                    value={form.budgetRange}
                    onChange={(v) => updateField("budgetRange", v)}
                  />
                  <div className="field">
                    <label htmlFor="iu-details">{INVITE_FORM.labels.additionalDetails}</label>
                    <textarea
                      id="iu-details"
                      rows={7}
                      value={form.additionalDetails}
                      placeholder={INVITE_FORM.placeholders.additionalDetails}
                      onChange={(e) => updateField("additionalDetails", e.target.value)}
                    />
                  </div>
                </div>
              </fieldset>

              {submitState === "error" && error ? (
                <div className="fk-error" role="alert">{error}</div>
              ) : null}

              <div className="fk-foot">
                <p className="fk-consent">{INVITE_FORM.consent}</p>
                <RollButton
                  type="submit"
                  variant="light"
                  size="lg"
                  cursor="Send"
                  className={submitState === "submitting" ? "fk-sending" : ""}
                  disabled={submitState === "submitting"}
                  icon={<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                >
                  {submitState === "submitting" ? INVITE_FORM.submitting : INVITE_FORM.submit}
                </RollButton>
              </div>
            </form>
          ) : (
            <div className="fk-success" role="status">
              <Celebrate />
              <span className="fk-success-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <p className="fk-success-label">{INVITE_SUCCESS.label}</p>
              <Split as="h3" text={INVITE_SUCCESS.title} className="t-display fk-success-title" by="chars" stagger={0.02} />
              <p className="t-lead fk-success-copy">{INVITE_SUCCESS.copy}</p>
              <RollButton variant="light" onClick={() => setSubmitState("idle")}>
                {INVITE_SUCCESS.again}
              </RollButton>
            </div>
          )}
        </div>
      </Section>

      {/* ================= FINAL ================= */}
      <Section theme="cyan" className="iu-final" ariaLabelledby="iu-final-title">
        <div className="wrap iu-final-inner">
          <Reveal><p className="kicker">{INVITE_FINAL.kicker}</p></Reveal>
          <h2 id="iu-final-title" className="t-mega iu-final-title">
            <Split as="span" text={finalLines[0]} by="chars" className="iu-final-l1" />
            <Split as="span" text={finalLines[1]} by="chars" delay={0.15} className="iu-final-l2 t-outline" />
          </h2>
          <div className="iu-final-foot">
            <Reveal><p className="t-lead iu-final-copy">{INVITE_FINAL.copy}</p></Reveal>
            <Badge text="Faith through creativity ✦ Faith through creativity ✦ " className="iu-final-badge">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor" /></svg>
            </Badge>
          </div>
        </div>
      </Section>
    </div>
  );
}
