import { useState, type FormEvent } from "react";
import { subscribeToNewsletter } from "../../../lib/supabase/mutations/newsletter";
import Split from "../../../fx/Split";
import Reveal from "../../../fx/Reveal";
import RollButton from "../../../fx/RollButton";
import Badge from "../../../fx/Badge";
import { HOME_NEWSLETTER } from "../../../content/home";

type Status = "idle" | "submitting" | "success" | "error";

export default function HomeNewsletter() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "submitting") return;
    setStatus("submitting");
    setMessage(null);
    try {
      const result = await subscribeToNewsletter({ email, website });
      setStatus("success");
      setMessage(result.message);
      setEmail("");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Unable to subscribe right now.");
    }
  }

  return (
    <section className="hn section" data-theme="magenta" id="newsletter" aria-labelledby="hn-title">
      <div className="wrap hn-inner">
        <div className="hn-copy">
          <Reveal><p className="kicker">{HOME_NEWSLETTER.kicker}</p></Reveal>
          <Split as="h2" id="hn-title" text={HOME_NEWSLETTER.title} className="t-display hn-title" by="chars" stagger={0.015} />
          <Reveal><p className="t-lead hn-lead">{HOME_NEWSLETTER.copy}</p></Reveal>
        </div>

        <Reveal className="hn-form-wrap">
          <form className="hn-form" onSubmit={submit} noValidate={false}>
            <label className="hp-field" aria-hidden="true">
              Leave this field empty
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
            <div className="field hn-field">
              <label htmlFor="hn-email">Email address</label>
              <input
                id="hn-email"
                type="email"
                required
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === "submitting"}
              />
            </div>
            <RollButton type="submit" variant="light" size="lg" disabled={status === "submitting"}>
              {status === "submitting" ? "Subscribing…" : "Subscribe"}
            </RollButton>
          </form>
          {message ? (
            <p className={`hn-status hn-status--${status === "error" ? "bad" : "good"}`} role="status">{message}</p>
          ) : null}
        </Reveal>

        <Badge text="Stay connected ✦ Stay connected ✦ " className="hn-badge">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M4 6h16v12H4zM4 7l8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
        </Badge>
      </div>
    </section>
  );
}
