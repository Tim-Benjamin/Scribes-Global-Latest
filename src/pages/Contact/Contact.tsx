import { Link } from "react-router-dom";
import { PageHero, Reveal, Section, SectionHead } from "../../fx";
import { CONTACT_PAGE, SITE, socialLabel } from "../../content/site";
import "./contact.css";

/** /contact — every way to reach the ministry, as real mailto:/tel: links. */
export default function Contact() {
  return (
    <>
      <PageHero
        variant="type"
        kicker={CONTACT_PAGE.kicker}
        title={CONTACT_PAGE.title}
        intro={<p>{CONTACT_PAGE.intro}</p>}
        badge="Say hello ✦ Say hello ✦ "
      />

      <Section theme="paper" className="ct-channels" ariaLabelledby="ct-channels-title">
        <div className="wrap ct-grid">
          <SectionHead kicker={CONTACT_PAGE.channelsTitle} title="Write or call." id="ct-channels-title" />
          <Reveal as="dl" className="ct-list" stagger={0.08}>
            <div className="ct-item">
              <dt>{CONTACT_PAGE.emailLabel}</dt>
              <dd><a href={`mailto:${SITE.email}`} className="ct-big" data-cursor="Email">{SITE.email}</a></dd>
            </div>
            <div className="ct-item">
              <dt>{CONTACT_PAGE.phoneLabel}</dt>
              <dd className="ct-phones">
                {SITE.phones.map((p) => (
                  <a key={p.e164} href={`tel:${p.e164}`} className="ct-big" data-cursor="Call">{p.display}</a>
                ))}
              </dd>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section theme="night" className="ct-more" ariaLabelledby="ct-routes-title">
        <div className="wrap ct-grid">
          <div>
            <SectionHead kicker="Find your way" title={CONTACT_PAGE.routesTitle} id="ct-routes-title" />
            <Reveal as="ul" className="ct-routes" stagger={0.06}>
              {CONTACT_PAGE.routes.map((r) => (
                <li key={r.label}>
                  {"to" in r && r.to
                    ? <Link to={r.to} className="ct-route">{r.label}<span aria-hidden="true">↗</span></Link>
                    : <a href={r.href} className="ct-route" target="_blank" rel="noreferrer">{r.label}<span aria-hidden="true">↗</span></a>}
                </li>
              ))}
            </Reveal>
          </div>
          <div>
            <p className="kicker">{CONTACT_PAGE.socialTitle}</p>
            <Reveal as="ul" className="ct-social" stagger={0.05}>
              {SITE.sameAs.map((url) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer me" className="ct-social-link">{socialLabel(url)}</a>
                </li>
              ))}
            </Reveal>
          </div>
        </div>
      </Section>
    </>
  );
}
