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
        <ol className="flex flex-wrap gap-x-4 gap-y-2 border-b border-border pb-3">
          {onboardingSteps.map((entry) => {
            const current = entry.order === step;
            const done = entry.order < step;
            return (
              <li key={entry.id}>
                <Link
                  href={entry.href}
                  aria-current={current ? "step" : undefined}
                  className={`inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold transition-colors ${
                    current
                      ? "border-b-2 border-brand text-brand"
                      : "text-ink-soft hover:text-forest"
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
