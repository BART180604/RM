"use client";

import { useResolvedMenuImage } from "@/features/catalog/hooks/use-resolved-menu-image";

/**
 * Média du site public : photo du restaurant (chemin public ou image locale),
 * avec repli sur le monogramme de la maison.
 */
export function SiteImage({
  path,
  alt,
  monogram,
  className = "",
}: {
  path: string | null;
  alt: string;
  monogram: string;
  className?: string;
}) {
  const { src, error } = useResolvedMenuImage(path ?? "");
  const visible = src && !error;

  return (
    <span
      role="img"
      aria-label={visible ? alt : `${alt} : visuel de remplacement`}
      className={`site-image ${visible ? "site-image--photo" : "site-image--placeholder"} ${className}`}
      style={visible ? { backgroundImage: `url(${src})` } : undefined}
    >
      {!visible ? (
        <span className="site-image__monogram" aria-hidden="true">
          {monogram}
        </span>
      ) : null}
    </span>
  );
}
