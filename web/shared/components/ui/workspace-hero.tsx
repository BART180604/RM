import Image from "next/image";
import Link from "next/link";

type WorkspaceHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  compact?: boolean;
};

export function WorkspaceHero({
  eyebrow,
  title,
  description,
  image,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  compact = false,
}: WorkspaceHeroProps) {
  return (
    <section className={`workspace-hero${compact ? " workspace-hero--compact" : ""}`}>
      <div className="workspace-hero__visual" aria-hidden="true">
        <Image
          src={image}
          alt=""
          fill
          sizes="(max-width: 639px) 100vw, 80vw"
          quality={75}
          preload
          className="workspace-hero__image page-reveal__image"
        />
        <span className="workspace-hero__veil" />
      </div>
      <div className="workspace-hero__content">
        <p className="workspace-hero__eyebrow page-reveal__item" style={{ animationDelay: "60ms" }}>{eyebrow}</p>
        <h1 className="page-reveal__item" style={{ animationDelay: "140ms" }}>{title}</h1>
        <p className="workspace-hero__description page-reveal__item" style={{ animationDelay: "220ms" }}>{description}</p>
        <div className="workspace-hero__actions page-reveal__item" style={{ animationDelay: "300ms" }}>
          <Link href={primaryHref} className="workspace-hero__primary">
            {primaryLabel}
          </Link>
          {secondaryHref && secondaryLabel ? (
            <Link href={secondaryHref} className="workspace-hero__secondary">
              {secondaryLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
