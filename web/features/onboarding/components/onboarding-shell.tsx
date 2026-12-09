import Link from "next/link";
import type { ReactNode } from "react";
import { AuthShell } from "@/shared/components/auth-shell";
import { CheckIcon } from "@/shared/components/icons";
import { onboardingSteps, onboardingTotalSteps } from "../services/onboarding-rules";

export function OnboardingShell({
  step,
  title,
  description,
  children,
}: {
  step: number;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <AuthShell
      eyebrow={`Configuration · étape ${step} sur ${onboardingTotalSteps}`}
      title={title}
      description={description}
    >
      <nav aria-label="Étapes de configuration" className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow text-ink-soft">
            Étape {step} sur {onboardingTotalSteps}
          </p>
          <p className="text-xs font-bold tabular-nums text-brand">
            {Math.round((step / onboardingTotalSteps) * 100)} %
          </p>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-border/70">
          <div
            className="h-full rounded-pill bg-brand transition-[width] duration-ui ease-editorial"
            style={{ width: `${(step / onboardingTotalSteps) * 100}%` }}
          />
        </div>
        <ol className="mt-3 flex flex-wrap gap-1.5">
          {onboardingSteps.map((entry) => {
            const current = entry.order === step;
            const done = entry.order < step;
            return (
              <li key={entry.id}>
                <Link
                  href={entry.href}
                  aria-current={current ? "step" : undefined}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-pill border px-2.5 text-xs font-semibold transition-colors ${
                    current
                      ? "border-brand/40 bg-brand-tint text-brand"
                      : done
                        ? "border-transparent text-forest-text hover:bg-sage-pale"
                        : "border-transparent text-ink-soft hover:bg-sage-pale hover:text-forest-text"
                  }`}
                >
                  {done ? <CheckIcon className="h-3.5 w-3.5" /> : null}
                  <span className="tabular-nums">{String(entry.order).padStart(2, "0")}</span>
                  {entry.label}
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs text-ink-soft">
          Chaque étape reste modifiable. La configuration peut être reprise plus tard.
        </p>
      </nav>
      {children}
    </AuthShell>
  );
}
