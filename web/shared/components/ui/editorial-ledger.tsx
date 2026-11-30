import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ClockIcon } from "../icons";

type Tone = "neutral" | "success" | "warning" | "danger";

const borderTones: Record<Tone, string> = {
  neutral: "border-l-forest",
  success: "border-l-success",
  warning: "border-l-warning",
  danger: "border-l-danger",
};

const signalTones: Record<Tone, { frame: string; ink: string; icon: ReactNode }> = {
  neutral: {
    frame: "border-l-forest bg-surface",
    ink: "text-forest",
    icon: <ClockIcon className="h-4 w-4" />,
  },
  success: {
    frame: "border-l-success bg-sage-pale/60",
    ink: "text-success",
    icon: <CheckIcon className="h-4 w-4" />,
  },
  warning: {
    frame: "border-l-warning bg-warning-surface",
    ink: "text-warning-ink",
    icon: <AlertIcon className="h-4 w-4" />,
  },
  danger: {
    frame: "border-l-danger bg-danger-surface",
    ink: "text-danger-ink",
    icon: <AlertIcon className="h-4 w-4" />,
  },
};

export function LedgerSection({
  index,
  eyebrow,
  title,
  description,
  action,
  children,
}: {
  index: string;
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="texture-grain border-t-2 border-ink pt-5">
      <div className="grid gap-5 lg:grid-cols-[7.5rem_minmax(0,1fr)] lg:gap-8">
        <div className="flex items-baseline gap-4 lg:block">
          <p className="font-display text-5xl leading-none text-brand sm:text-6xl">{index}</p>
          <p className="eyebrow mt-2 text-ink-soft">{eyebrow}</p>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl leading-tight text-ink sm:text-3xl">{title}</h2>
            {action}
          </div>
          {description ? <p className="mt-2 max-w-2xl text-sm text-ink-soft">{description}</p> : null}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function SignalStrip({
  label,
  children,
  tone = "neutral",
}: {
  label: string;
  children: ReactNode;
  tone?: Tone;
}) {
  const style = signalTones[tone];
  return (
    <div className={`flex gap-3 border-l-4 px-4 py-3 ${style.frame}`}>
      <span className={`mt-0.5 ${style.ink}`}>{style.icon}</span>
      <div className="min-w-0">
        <p className={`eyebrow ${style.ink}`}>{label}</p>
        <div className="mt-1 text-sm font-medium text-ink">{children}</div>
      </div>
    </div>
  );
}

export function LedgerField({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-border/60 py-3 last:border-b-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="eyebrow text-ink-soft">{label}</dt>
      <dd className="text-sm font-semibold text-ink tabular-nums sm:text-right">
        {value}
        {detail ? <span className="mt-1 block text-xs font-normal text-ink-soft">{detail}</span> : null}
      </dd>
    </div>
  );
}

export function LedgerFigure({
  value,
  label,
  note,
  tone = "neutral",
}: {
  value: string;
  label: string;
  note?: string;
  tone?: Tone;
}) {
  return (
    <div className={`border-l-2 pl-4 ${borderTones[tone]}`}>
      <p className="font-display text-4xl leading-none text-ink tabular-nums sm:text-5xl">{value}</p>
      <p className="eyebrow mt-3 text-ink-soft">{label}</p>
      {note ? <p className="mt-1 text-xs text-ink-soft">{note}</p> : null}
    </div>
  );
}
