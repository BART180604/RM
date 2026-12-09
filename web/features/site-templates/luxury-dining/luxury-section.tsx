import Link from "next/link";
import type { SiteSectionProps } from "../types/site-template.types";

function SectionShell({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="site-luxury-section" aria-labelledby={`${id}-title`}>
      <div className="site-luxury-section__head">
        <p className="site-luxury-section__eyebrow">{eyebrow}</p>
        <h2 id={`${id}-title`} className="site-luxury-section__title">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

export function LuxurySection({ section, config, slug }: SiteSectionProps) {
  const { identity } = config;
  const contact = identity.contact;
  const content = section.content ?? {};

  switch (section.id) {
    case "about":
      return (
        <SectionShell
          id="maison"
          eyebrow={content.eyebrow ?? "La maison"}
          title={content.title ?? identity.name}
        >
          <p className="site-luxury-section__text">
            {content.text ??
              identity.description ??
              identity.tagline ??
              "La maison se présente bientôt."}
          </p>
          {contact.city ? (
            <p className="site-luxury-section__caption">{contact.city}</p>
          ) : null}
        </SectionShell>
      );

    case "menu-preview":
      return (
        <SectionShell
          id="carte"
          eyebrow={content.eyebrow ?? "La carte"}
          title={content.title ?? "La carte du service"}
        >
          <p className="site-luxury-section__text">
            {content.text ??
              "La carte en ligne sera disponible ici. En attendant, la maison répond au téléphone."}
          </p>
          <Link href={`/r/${slug}/menu`} className="site-luxury-section__link">
            Découvrir la carte
          </Link>
        </SectionShell>
      );

    case "hours": {
      const entries = Object.entries(content).filter(
        ([key]) => key !== "title" && key !== "eyebrow" && key !== "text",
      );
      return (
        <SectionShell
          id="horaires"
          eyebrow={content.eyebrow ?? "Horaires"}
          title={content.title ?? "Quand la maison est ouverte"}
        >
          {entries.length > 0 ? (
            <dl className="site-luxury-hours">
              {entries.map(([day, hours]) => (
                <div key={day} className="site-luxury-hours__row">
                  <dt>{day}</dt>
                  <dd>{hours}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="site-luxury-section__text">
              Horaires à confirmer avec la maison.
            </p>
          )}
        </SectionShell>
      );
    }

    case "contact":
      return (
        <SectionShell
          id="contact"
          eyebrow={content.eyebrow ?? "Contact"}
          title={content.title ?? "Parler à la maison"}
        >
          <ul className="site-luxury-contact">
            {contact.address || contact.city ? (
              <li>
                {contact.address}
                {contact.address && contact.city ? " · " : null}
                {contact.city}
              </li>
            ) : null}
            {contact.phone ? (
              <li>
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>
              </li>
            ) : null}
            {contact.email ? (
              <li>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </li>
            ) : null}
            {Object.entries(identity.socials).map(([key, value]) =>
              value ? (
                <li key={key}>
                  <a href={value} rel="noreferrer noopener">
                    {key}
                  </a>
                </li>
              ) : null,
            )}
            {!contact.address && !contact.city && !contact.phone && !contact.email ? (
              <li className="text-[var(--site-ink-soft)]">
                Coordonnées à compléter par le restaurant.
              </li>
            ) : null}
          </ul>
        </SectionShell>
      );

    case "order-cta": {
      const phone = contact.phone?.replace(/\s/g, "");
      return (
        <section id="commander" className="site-luxury-order">
          <p className="site-luxury-order__eyebrow">{content.eyebrow ?? "Commander"}</p>
          <h2 className="site-luxury-order__title">
            {content.title ?? "La table vous attend."}
          </h2>
          <p className="site-luxury-order__text">
            {content.text ??
              (phone
                ? "Appelez la maison pour réserver ou commander."
                : "La commande en ligne arrive bientôt.")}
          </p>
          {phone ? (
            <a href={`tel:${phone}`} className="site-luxury-order__cta">
              Appeler la maison
            </a>
          ) : null}
        </section>
      );
    }

    default:
      return null;
  }
}
