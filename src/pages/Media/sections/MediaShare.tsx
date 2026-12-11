import { useEffect, useId, useMemo, useRef, useState } from "react";
import { RollButton, Section, Split } from "../../../fx";
import { MEDIA_SHARE as T } from "../../../content/media";
import {
  ACCEPT,
  MAX_UPLOAD_BYTES,
  MAX_WRITTEN_CHARS,
  SUBMISSION_TYPES,
  checkFile,
  formatBytes,
  type SubmissionType,
} from "../../../lib/media/submission";
import { submitCreativeWork, type SubmitStage } from "../../../lib/supabase/mutations/media";
import { EdgeFunctionError } from "../../../lib/supabase/mutations/invoke";
import "../../InviteUs/fx/formkit.css";
import "./share.css";

const ICONS: Record<SubmissionType, React.ReactNode> = {
  written: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></svg>
  ),
  image: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></svg>
  ),
  video: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="13" height="14" rx="3" /><path d="M16 10l5-3v10l-5-3z" /></svg>
  ),
  audio: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" /></svg>
  ),
};

type FieldErrors = Partial<Record<"title" | "description" | "file" | "submitter_name" | "submitter_email" | "consent" | "media_type", string>>;

const empty = { title: "", description: "", name: "", email: "", website: "" };

/**
 * "Share your creative work" — the public way for creatives to send work in.
 * Everything lands as a pending submission in the admin's Media queue.
 */
export default function MediaShare() {
  const uid = useId();
  const [type, setType] = useState<SubmissionType>("written");
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState<SubmitStage | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  // Image preview (and clean-up of the object URL).
  const preview = useMemo(() => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (done) successRef.current?.focus();
  }, [done]);

  const busy = stage !== null;
  const needsFile = type !== "written";

  function update(key: keyof typeof empty, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key === "name" ? "submitter_name" : key === "email" ? "submitter_email" : key]: undefined }));
  }

  function chooseType(next: SubmissionType) {
    setType(next);
    setErrors({});
    setFormError(null);
    if (file && checkFile(next, file)) setFile(null);
  }

  function pickFile(f: File | undefined | null) {
    if (!f) return;
    const problem = checkFile(type, f);
    setErrors((e) => ({ ...e, file: problem ?? undefined, description: undefined }));
    setFile(problem ? null : f);
  }

  /** Problems on one step (0 type, 1 work, 2 about you, 3 review). */
  function validate(at: number): FieldErrors {
    const next: FieldErrors = {};
    if (at === 1) {
      if (!form.title.trim()) next.title = "Give your work a title.";
      if (needsFile && !file) next.file = T.errors.file;
      if (!needsFile && !file && form.description.trim().length < 20) next.description = T.errors.piece;
    }
    if (at === 2) {
      if (!form.name.trim()) next.submitter_name = "Tell us your name.";
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.submitter_email = "Enter a valid email address.";
    }
    if (at === 3 && !consent) next.consent = T.errors.consent;
    return next;
  }

  function goTo(n: number) {
    setStep(n);
    setFormError(null);
    // Keep the card in view and move focus to the new step's heading.
    requestAnimationFrame(() => {
      cardRef.current?.querySelector<HTMLElement>(".md-share-step-title")?.focus({ preventScroll: true });
      const top = cardRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function next() {
    const problems = validate(step);
    setErrors(problems);
    if (Object.keys(problems).length === 0) goTo(step + 1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (step < 3) {
      next();
      return;
    }
    const problems = validate(3);
    setErrors(problems);
    setFormError(null);
    if (Object.keys(problems).length > 0) return;

    try {
      await submitCreativeWork(
        {
          media_type: type,
          title: form.title,
          description: form.description,
          submitter_name: form.name,
          submitter_email: form.email,
          file,
          website: form.website,
        },
        setStage,
      );
      setDone(form.name.trim().split(" ")[0] || form.name.trim());
      setForm(empty);
      setFile(null);
      setConsent(false);
      setStep(0);
    } catch (err) {
      if (err instanceof EdgeFunctionError && err.fields) {
        const f = err.fields;
        const mapped: FieldErrors = {
          title: f.title,
          description: f.description,
          file: f.file ?? f.file_mime ?? f.file_base64,
          submitter_name: f.submitter_name,
          submitter_email: f.submitter_email,
          media_type: f.media_type,
        };
        setErrors(mapped);
        // Send them back to the step with the problem.
        goTo(mapped.media_type ? 0 : mapped.title || mapped.description || mapped.file ? 1 : mapped.submitter_name || mapped.submitter_email ? 2 : 3);
        setFormError("Please check the highlighted fields.");
      } else {
        setFormError(err instanceof Error ? err.message : "Couldn't send your work. Please try again.");
      }
    } finally {
      setStage(null);
    }
  }

  const err = (key: keyof FieldErrors) =>
    errors[key] ? <p className="md-share-err" id={`${uid}-${key}-err`}>{errors[key]}</p> : null;
  const describedBy = (key: keyof FieldErrors, hint?: string) =>
    [errors[key] ? `${uid}-${key}-err` : null, hint].filter(Boolean).join(" ") || undefined;

  return (
    <Section theme="night" id="share" className="md-share" ariaLabelledby={`${uid}-title`}>
      <div className="wrap md-share-grid">
        <header className="md-share-head">
          <p className="kicker">{T.kicker}</p>
          <Split as="h2" id={`${uid}-title`} text={T.title} by="chars" effect="rise" className="md-share-title" />
          <p className="t-lead md-share-intro">{T.intro}</p>
          <ol className="md-share-steps">
            {T.steps.map((s) => (
              <li key={s.n}>
                <span className="nums">{s.n}</span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.copy}</p>
                </div>
              </li>
            ))}
          </ol>
        </header>

        <div className="md-share-card" ref={cardRef}>
          {done ? (
            <div className="md-share-done" ref={successRef} tabIndex={-1} role="status">
              <span className="md-share-done-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              <h3>{T.success.title(done)}</h3>
              <p>{T.success.copy}</p>
              <RollButton type="button" variant="solid" size="lg" onClick={() => setDone(null)}>
                {T.success.again}
              </RollButton>
            </div>
          ) : (
            <form className="fk-form md-share-form" onSubmit={handleSubmit} noValidate aria-busy={busy}>
              {/* Honeypot: hidden from people, irresistible to bots. */}
              <div className="md-share-hp" aria-hidden="true">
                <label>
                  Website
                  <input type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update("website", e.target.value)} />
                </label>
              </div>

              <ol className="md-share-progress-steps" aria-label="Steps">
                {T.steps2.map((st, i) => (
                  <li key={st.short} className={i === step ? "is-now" : i < step ? "is-done" : undefined} aria-current={i === step ? "step" : undefined}>
                    <span className="nums">{i + 1}</span>
                    <span className="md-share-progress-label">{st.short}</span>
                  </li>
                ))}
              </ol>

              {step === 0 ? (
                <div className="md-share-step">
                  <h3 className="md-share-step-title" tabIndex={-1}>{T.steps2[0].title}</h3>
              <fieldset className="md-share-types">
                <legend className="sr-only">{T.typeLegend}</legend>
                <div className="md-share-types-row">
                  {SUBMISSION_TYPES.map((t) => (
                    <label key={t} className={`md-share-type${type === t ? " is-on" : ""}`}>
                      <input type="radio" name={`${uid}-type`} value={t} checked={type === t} onChange={() => chooseType(t)} disabled={busy} />
                      <span className="md-share-type-icon">{ICONS[t]}</span>
                      <span className="md-share-type-label">{T.types[t].label}</span>
                      <span className="md-share-type-hint">{T.types[t].hint}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

                </div>
              ) : null}
              {step === 1 ? (
                <div className="md-share-step">
                  <h3 className="md-share-step-title" tabIndex={-1}>{T.steps2[1].title}</h3>
              <div className="field">
                <label htmlFor={`${uid}-title-in`}>{T.labels.title}</label>
                <input
                  id={`${uid}-title-in`}
                  type="text"
                  maxLength={255}
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                  aria-invalid={!!errors.title}
                  aria-describedby={describedBy("title")}
                  disabled={busy}
                />
                {err("title")}
              </div>

              {type === "written" ? (
                <div className="field">
                  <label htmlFor={`${uid}-piece`}>{T.labels.piece}</label>
                  <textarea
                    id={`${uid}-piece`}
                    className="md-share-piece"
                    maxLength={MAX_WRITTEN_CHARS}
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    aria-invalid={!!errors.description}
                    aria-describedby={describedBy("description", `${uid}-piece-hint`)}
                    disabled={busy}
                  />
                  <p className="md-share-hint" id={`${uid}-piece-hint`}>
                    {T.labels.pieceHint} <span className="nums">{form.description.length.toLocaleString()}/{MAX_WRITTEN_CHARS.toLocaleString()}</span>
                  </p>
                  {err("description")}
                </div>
              ) : null}

              <div className="md-share-filefield">
                <p className="md-share-filelabel" id={`${uid}-file-label`}>{type === "written" ? T.labels.pdf : T.labels.file}</p>
                {file ? (
                  <div className="md-share-file">
                    {preview ? <img src={preview} alt="" /> : <span className="md-share-file-icon">{ICONS[type]}</span>}
                    <span className="md-share-file-info">
                      <strong>{file.name}</strong>
                      <span>{formatBytes(file.size)}</span>
                    </span>
                    <button type="button" className="md-share-file-x" onClick={() => setFile(null)} disabled={busy} aria-label={T.drop.remove}>×</button>
                  </div>
                ) : (
                  <div
                    className={`md-share-drop${dragging ? " is-over" : ""}${errors.file ? " is-bad" : ""}`}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      pickFile(e.dataTransfer.files?.[0]);
                    }}
                  >
                    <span className="md-share-drop-icon" aria-hidden="true">↑</span>
                    <span>
                      {dragging ? T.drop.over : <>{T.drop.idle} <button type="button" className="md-share-browse" onClick={() => inputRef.current?.click()} aria-describedby={`${uid}-file-label`}>{T.drop.browse}</button></>}
                    </span>
                    <span className="md-share-hint">{T.drop.limit(Math.round(MAX_UPLOAD_BYTES / 1024 / 1024))}</span>
                    <input
                      ref={inputRef}
                      type="file"
                      className="sr-only"
                      accept={ACCEPT[type]}
                      tabIndex={-1}
                      onChange={(e) => {
                        pickFile(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </div>
                )}
                {err("file")}
              </div>

              {type !== "written" ? (
                <div className="field">
                  <label htmlFor={`${uid}-caption`}>{T.labels.caption}</label>
                  <textarea
                    id={`${uid}-caption`}
                    maxLength={5000}
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    aria-describedby={describedBy("description", `${uid}-caption-hint`)}
                    disabled={busy}
                  />
                  <p className="md-share-hint" id={`${uid}-caption-hint`}>{T.labels.captionHint}</p>
                  {err("description")}
                </div>
              ) : null}

                </div>
              ) : null}
              {step === 2 ? (
                <div className="md-share-step">
                  <h3 className="md-share-step-title" tabIndex={-1}>{T.steps2[2].title}</h3>
              <div className="fk-grid">
                <div className="field">
                  <label htmlFor={`${uid}-name`}>{T.labels.name}</label>
                  <input
                    id={`${uid}-name`}
                    type="text"
                    autoComplete="name"
                    placeholder={T.labels.namePlaceholder}
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    aria-invalid={!!errors.submitter_name}
                    aria-describedby={describedBy("submitter_name")}
                    disabled={busy}
                  />
                  {err("submitter_name")}
                </div>
                <div className="field">
                  <label htmlFor={`${uid}-email`}>{T.labels.email}</label>
                  <input
                    id={`${uid}-email`}
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    aria-invalid={!!errors.submitter_email}
                    aria-describedby={describedBy("submitter_email", `${uid}-email-hint`)}
                    disabled={busy}
                  />
                  <p className="md-share-hint" id={`${uid}-email-hint`}>{T.labels.emailHint}</p>
                  {err("submitter_email")}
                </div>
              </div>

                </div>
              ) : null}
              {step === 3 ? (
                <div className="md-share-step">
                  <h3 className="md-share-step-title" tabIndex={-1}>{T.steps2[3].title}</h3>
                  <dl className="md-share-review">
                    <div><dt>Type</dt><dd>{T.types[type].label}</dd></div>
                    <div><dt>Title</dt><dd>{form.title}</dd></div>
                    <div>
                      <dt>{file ? "File" : "Your piece"}</dt>
                      <dd>{file ? `${file.name} (${formatBytes(file.size)})` : `${form.description.trim().slice(0, 140)}${form.description.trim().length > 140 ? "…" : ""}`}</dd>
                    </div>
                    <div><dt>From</dt><dd>{form.name} · {form.email}</dd></div>
                  </dl>
              <label className={`md-share-consent${errors.consent ? " is-bad" : ""}`}>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    setErrors((x) => ({ ...x, consent: undefined }));
                  }}
                  disabled={busy}
                />
                <span>{T.labels.consent}</span>
              </label>
              {err("consent")}

                </div>
              ) : null}
              <div className="md-share-foot">
                {step > 0 ? (
                  <button type="button" className="md-share-back" onClick={() => goTo(step - 1)} disabled={busy}>
                    <span aria-hidden="true">←</span> {T.back}
                  </button>
                ) : <span />}
                {formError ? <p className="md-share-formerr" role="alert">{formError}</p> : null}
                <RollButton type="submit" variant="solid" size="lg" disabled={busy}>
                  {stage ? T.stages[stage] : step < 3 ? T.next : T.submit}
                </RollButton>
              </div>
              {stage === "uploading" ? (
                <div className="md-share-progress" role="progressbar" aria-label={T.stages.uploading} aria-busy="true">
                  <span />
                </div>
              ) : null}
            </form>
          )}
        </div>
      </div>
    </Section>
  );
}
