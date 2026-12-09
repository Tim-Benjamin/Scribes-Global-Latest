import { Link } from "react-router-dom";
import { PageHero, Reveal, Section } from "../../fx";
import { PRIVACY_PAGE, SITE, TERMS_PAGE } from "../../content/site";
import "./legal.css";

type LegalDoc = typeof PRIVACY_PAGE | typeof TERMS_PAGE;

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function LegalPage({ doc, other }: { doc: LegalDoc; other: { label: string; to: string } }) {
  return (
    <>
      <PageHero variant="type" kicker={doc.kicker} title={doc.title} badge={`${doc.kicker} ✦ ${doc.kicker} ✦ `} />
      <Section theme="paper" className="lg-body" ariaLabel={doc.title}>
        <div className="wrap lg-wrap">
          <p className="lg-updated">Last updated <time dateTime={doc.updated}>{formatDate(doc.updated)}</time></p>
          {doc.sections.map((s) => (
            <Reveal key={s.heading} className="lg-section">
              <h2 className="t-h3">{s.heading}</h2>
              {s.body.map((p, i) => <p key={i}>{p}</p>)}
            </Reveal>
          ))}
          <p className="lg-foot">
            Questions? <a href={`mailto:${SITE.email}`}>{SITE.email}</a> · <Link to={other.to}>{other.label}</Link> · <Link to="/contact">Contact</Link>
          </p>
        </div>
      </Section>
    </>
  );
}

export function Privacy() {
  return <LegalPage doc={PRIVACY_PAGE} other={{ label: "Terms of use", to: "/terms" }} />;
}

export function Terms() {
  return <LegalPage doc={TERMS_PAGE} other={{ label: "Privacy notice", to: "/privacy" }} />;
}
