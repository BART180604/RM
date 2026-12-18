import type { ReactNode } from "react";
import { BrandCurtain } from "@/shared/components/brand-curtain";
import { ShieldIcon } from "@/shared/components/icons";

function BrandMark() {
  return (
    <span className="login-brand">
      <svg
        viewBox="0 0 48 40"
        className="login-brand__mark"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 32h36" />
        <path d="M10 32a14 14 0 0 1 28 0" />
        <path d="M24 14v4" />
        <circle cx="24" cy="12.4" r="1.8" />
      </svg>
      <span className="login-brand__name">
        Restau<em>Manager</em>
      </span>
    </span>
  );
}

function BotanicalDecor() {
  return (
    <div className="login-decor" aria-hidden="true">
      <svg className="login-decor__leaf login-decor__leaf--top" viewBox="0 0 200 200" fill="currentColor">
        <path d="M168 22c-46 6-84 34-102 76 34-6 66-24 88-52-14 34-42 62-78 76 42 2 82-20 102-56 12-24 10-36-10-44Z" opacity=".7" />
        <path d="M186 66c-30 2-56 18-70 44 22-2 44-14 60-32-8 20-24 38-44 48 28 0 54-16 66-40 6-12 2-20-12-20Z" opacity=".45" />
      </svg>
      <svg className="login-decor__leaf login-decor__leaf--bottom" viewBox="0 0 200 200" fill="currentColor">
        <path d="M168 22c-46 6-84 34-102 76 34-6 66-24 88-52-14 34-42 62-78 76 42 2 82-20 102-56 12-24 10-36-10-44Z" opacity=".7" />
        <path d="M186 66c-30 2-56 18-70 44 22-2 44-14 60-32-8 20-24 38-44 48 28 0 54-16 66-40 6-12 2-20-12-20Z" opacity=".45" />
      </svg>
    </div>
  );
}

/**
 * Cadre commun des écrans d'entrée (connexion, inscription) :
 * même identité, même hiérarchie, seule la composition centrale change.
 */
export function AuthPageShell({
  title,
  subtitle,
  curtain = false,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  curtain?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="login-page">
      {curtain ? <BrandCurtain /> : null}
      <BotanicalDecor />

      <div className="login-content">
        <BrandMark />

        <div className="login-kicker-row">
          <span className="login-kicker">Espace de gestion</span>
        </div>

        <h1 className="login-title">{title}</h1>
        <p className="login-subtitle">{subtitle}</p>

        {children}

        {footer}

        <p className="login-security">
          <ShieldIcon className="h-4 w-4" />
          Connexion sécurisée
        </p>
      </div>
    </div>
  );
}
