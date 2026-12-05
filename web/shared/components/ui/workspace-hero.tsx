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
}: WorkspaceHeroProps) {
  return (
    <section className="workspace-hero">
      <Image
        src={image}
        alt=""
        fill
        sizes="(max-width: 1023px) 100vw, 80vw"
        quality={75}
        preload
        className="workspace-hero__image"
      />
      <span className="workspace-hero__veil" aria-hidden="true" />
      <span className="workspace-hero__orbit" aria-hidden="true" />
      <div className="workspace-hero__content">
        <p className="workspace-hero__eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="workspace-hero__description">{description}</p>
        <div className="workspace-hero__actions">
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
      <span className="workspace-hero__caption">Un instant de cuisine</span>
    </section>
  );
}
