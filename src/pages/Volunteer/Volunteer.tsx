import { useEffect, useState, type FormEvent } from "react";
import {
  PageHero,
  Reveal,
  RollButton,
  ScrollTrigger,
  ScrubWords,
  Section,
  Split,
  StackCards,
} from "../../fx";
import { useVolunteerOpportunities } from "../../hooks/useVolunteerOpportunities";
import { applyVolunteer } from "../../lib/supabase/mutations/volunteer";
import type { VolunteerOpportunity } from "../../lib/supabase/queries/volunteer";
import {
  VOLUNTEER_FINAL,
  VOLUNTEER_FORM,
  VOLUNTEER_HERO,
  VOLUNTEER_PURPOSE,
  VOLUNTEER_SUCCESS,
} from "../../content/volunteer";
import { HOME_IMAGES } from "../../content/home";
import VolunteerOpportunities from "./sections/VolunteerOpportunities";
import Celebrate from "../InviteUs/fx/Celebrate";
import { useScrollToId } from "../InviteUs/fx/useScrollToId";
import "../InviteUs/fx/formkit.css";
import { formatOpportunityLabel } from "./format";
import "./volunteer.css";

/* =========================================================
   TYPES
========================================================= */

type VolunteerForm = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  availability: string;
  skills: string;
  motivation: string;
  chapter: string;
  website: string;
};

type SubmitState = "idle" | "submitting" | "success" | "error";

const INITIAL_FORM: VolunteerForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  availability: "",
  skills: "",
  motivation: "",
  chapter: "",
  website: "",
};

const CARD_THEMES = ["theme-night", "theme-magenta", "theme-cyan"];

/* =========================================================
   PAGE
========================================================= */

export default function Volunteer() {
  const { opportunities, loading, error, refetch } = useVolunteerOpportunities();
  const [selectedOpportunity, setSelectedOpportunity] = useState<VolunteerOpportunity | null>(null);
  const [form, setForm] = useState<VolunteerForm>(INITIAL_FORM);
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const scrollToId = useScrollToId();

  const updateField = (field: keyof VolunteerForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  /** Same as the old modal's openApplication — now glides to the inline form. */
  const openApplication = (opportunity?: VolunteerOpportunity) => {
    setSelectedOpportunity(opportunity ?? null);
    setSubmitState("idle");
    setSubmitError(null);
    scrollToId("volunteer-application", "#vo-first");
  };

  /** Same as the old closeApplication: clears selection and state. */
  const closeApplication = () => {
    setSelectedOpportunity(null);
    setSubmitError(null);
    setSubmitState("idle");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitState === "submitting") return;
    setSubmitError(null);

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.availability.trim() ||
      !form.skills.trim() ||
      !form.motivation.trim()
    ) {
      setSubmitState("error");
      setSubmitError(VOLUNTEER_FORM.requiredError);
      return;
    }

    try {
      setSubmitState("submitting");
      await applyVolunteer({
        opportunity_id: selectedOpportunity?.id ?? null,
        first_name: form.firstName,
        last_name: form.lastName,
        email: form.email,
        phone: form.phone,
        availability: form.availability,
        skills: form.skills,
        motivation: form.motivation,
        chapter: form.chapter,
        website: form.website,
      });
      setSubmitState("success");
      setForm(INITIAL_FORM);
      scrollToId("volunteer-application");
    } catch (err) {
      console.error("[Volunteer] Application failed:", err);
      setSubmitState("error");
      setSubmitError(err instanceof Error ? err.message : VOLUNTEER_FORM.fallbackError);
    }
  };

  const isSuccess = submitState === "success";

  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [isSuccess, loading, opportunities.length]);

  const finalLines = VOLUNTEER_FINAL.title.split("\n");
  const formTitle = selectedOpportunity ? selectedOpportunity.title : VOLUNTEER_FORM.generalTitle;

  return (
    <div className="page-volunteer">
      {/* ================= HERO ================= */}
      <PageHero
        variant="mask"
        kicker={VOLUNTEER_HERO.kicker}
        title={VOLUNTEER_HERO.title}
        image={HOME_IMAGES.gathering}
        imageAlt={VOLUNTEER_HERO.imageAlt}
        intro={<p>{VOLUNTEER_HERO.intro}</p>}
        className="vo-hero"
        actions={(
          <>
            <RollButton size="lg" cursor="Join" onClick={() => openApplication()}>{VOLUNTEER_HERO.cta}</RollButton>
            <RollButton size="lg" variant="outline" onClick={() => scrollToId("opportunities")}>{VOLUNTEER_HERO.scroll}</RollButton>
          </>
        )}
      />

      {/* ================= PURPOSE ================= */}
      <Section theme="paper" className="vo-purpose" ariaLabelledby="vo-purpose-title">
        <div className="wrap vo-purpose-grid">
          <div className="vo-purpose-head">
            <Reveal><p className="kicker">{VOLUNTEER_PURPOSE.kicker}</p></Reveal>
            <Split as="h2" id="vo-purpose-title" text={VOLUNTEER_PURPOSE.title} className="t-display" by="chars" stagger={0.018} />
          </div>
          <ScrubWords
            text={VOLUNTEER_PURPOSE.copy}
            className="t-h2 vo-purpose-scrub"
            highlight={VOLUNTEER_PURPOSE.highlight}
          />
        </div>

        <div className="wrap vo-principles">
          <StackCards top="14vh">
            {VOLUNTEER_PURPOSE.principles.map((p, i) => (
              <div key={p.title} className={`vo-principle ${CARD_THEMES[i % CARD_THEMES.length]}`}>
                <div className="vo-principle-art" aria-hidden="true">
                  <span /><span /><span />
                </div>
                <h3 className="t-display vo-principle-title">{p.title}</h3>
                <p className="t-lead vo-principle-copy">{p.copy}</p>
              </div>
            ))}
          </StackCards>
        </div>
      </Section>

      {/* ================= OPPORTUNITIES ================= */}
      <VolunteerOpportunities
        opportunities={opportunities}
        loading={loading}
        error={error}
        refetch={() => { void refetch(); }}
        onApply={openApplication}
        selectedId={selectedOpportunity?.id ?? null}
      />

      {/* ================= FINAL CTA ================= */}
      <Section theme="cyan" className="vo-final" ariaLabelledby="vo-final-title">
        <div className="wrap vo-final-inner">
          <Reveal><p className="kicker">{VOLUNTEER_FINAL.kicker}</p></Reveal>
          <h2 id="vo-final-title" className="t-mega vo-final-title">
            {finalLines.map((line, i) => (
              <Split
                key={line}
                as="span"
                text={line}
                by="chars"
                delay={i * 0.12}
                className={`vo-final-l vo-final-l${i + 1} ${i === 1 ? "t-italic" : ""}`}
              />
            ))}
          </h2>
          <div className="vo-final-foot">
            <Reveal><p className="t-lead vo-final-copy">{VOLUNTEER_FINAL.copy}</p></Reveal>
            <Reveal>
              <RollButton size="lg" cursor="Join" onClick={() => openApplication()}>{VOLUNTEER_FINAL.cta}</RollButton>
            </Reveal>
          </div>
        </div>
      </Section>

      {/* ================= APPLICATION ================= */}
      <Section
        theme="purple"
        id="volunteer-application"
        className="vo-apply"
        ariaLabel={VOLUNTEER_FORM.label}
      >
        <div className="wrap">
          {!isSuccess ? (
            <div className="vo-apply-grid">
              <header className="vo-apply-head">
                <p className="kicker">{VOLUNTEER_FORM.label}</p>
                <Split key={formTitle} as="h2" text={formTitle} className="t-display vo-apply-title" by="chars" stagger={0.018} />
                {selectedOpportunity ? (
                  <div className="vo-apply-role">
                    <p className="vo-apply-meta">
                      {selectedOpportunity.department}
                      {" · "}
                      {formatOpportunityLabel(selectedOpportunity.location_type)}
                    </p>
                    <button type="button" className="vo-apply-clear u-link" onClick={closeApplication}>
                      {VOLUNTEER_FORM.clearRole}
                    </button>
                  </div>
                ) : (
                  <p className="t-lead vo-apply-meta">{VOLUNTEER_FORM.generalCopy}</p>
                )}
              </header>

              <form className="fk-form vo-form" onSubmit={handleSubmit}
              {...{ toolname: "volunteer_with_scribes_global", tooldescription: "Apply to volunteer with Scribes Global: name, email, phone, chapter, availability, skills and motivation. The visitor reviews and sends it." }}>
                {/* Honeypot */}
                <label className="hp-field" aria-hidden="true">
                  Website
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => updateField("website", e.target.value)}
                  />
                </label>

                <div className="fk-grid">
                  <div className="field">
                    <label htmlFor="vo-first">{VOLUNTEER_FORM.labels.firstName}</label>
                    <input id="vo-first" type="text" value={form.firstName} autoComplete="given-name" required onChange={(e) => updateField("firstName", e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="vo-last">{VOLUNTEER_FORM.labels.lastName}</label>
                    <input id="vo-last" type="text" value={form.lastName} autoComplete="family-name" required onChange={(e) => updateField("lastName", e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="vo-email">{VOLUNTEER_FORM.labels.email}</label>
                    <input id="vo-email" type="email" value={form.email} autoComplete="email" required onChange={(e) => updateField("email", e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="vo-phone">{VOLUNTEER_FORM.labels.phone}</label>
                    <input id="vo-phone" type="tel" value={form.phone} autoComplete="tel" required onChange={(e) => updateField("phone", e.target.value)} />
                  </div>
                  <div className="field fk-wide">
                    <label htmlFor="vo-chapter">{VOLUNTEER_FORM.labels.chapter}</label>
                    <input id="vo-chapter" type="text" value={form.chapter} placeholder={VOLUNTEER_FORM.placeholders.chapter} onChange={(e) => updateField("chapter", e.target.value)} />
                  </div>
                  <div className="field fk-wide">
                    <label htmlFor="vo-availability">{VOLUNTEER_FORM.labels.availability}</label>
                    <textarea id="vo-availability" rows={4} value={form.availability} required placeholder={VOLUNTEER_FORM.placeholders.availability} onChange={(e) => updateField("availability", e.target.value)} />
                  </div>
                  <div className="field fk-wide">
                    <label htmlFor="vo-skills">{VOLUNTEER_FORM.labels.skills}</label>
                    <textarea id="vo-skills" rows={4} value={form.skills} required placeholder={VOLUNTEER_FORM.placeholders.skills} onChange={(e) => updateField("skills", e.target.value)} />
                  </div>
                  <div className="field fk-wide">
                    <label htmlFor="vo-motivation">{VOLUNTEER_FORM.labels.motivation}</label>
                    <textarea id="vo-motivation" rows={5} value={form.motivation} required placeholder={VOLUNTEER_FORM.placeholders.motivation} onChange={(e) => updateField("motivation", e.target.value)} />
                  </div>
                </div>

                {submitState === "error" && submitError ? (
                  <div className="fk-error vo-error" role="alert">{submitError}</div>
                ) : null}

                <div className="vo-submit">
                  <RollButton
                    type="submit"
                    variant="light"
                    size="lg"
                    cursor="Send"
                    className={submitState === "submitting" ? "fk-sending" : ""}
                    disabled={submitState === "submitting"}
                    icon={<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  >
                    {submitState === "submitting" ? VOLUNTEER_FORM.submitting : VOLUNTEER_FORM.submit}
                  </RollButton>
                </div>
              </form>
            </div>
          ) : (
            <div className="fk-success" role="status">
              <Celebrate />
              <span className="fk-success-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <p className="fk-success-label">{VOLUNTEER_SUCCESS.label}</p>
              <Split as="h2" text={VOLUNTEER_SUCCESS.title} className="t-display fk-success-title" by="chars" stagger={0.02} />
              <p className="t-lead fk-success-copy">{VOLUNTEER_SUCCESS.copy}</p>
              <RollButton variant="light" onClick={closeApplication}>{VOLUNTEER_SUCCESS.close}</RollButton>
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}
