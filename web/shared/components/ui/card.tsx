import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
  variant?: "default" | "editorial";
};

export function Card({ children, className = "", variant = "default" }: CardProps) {
  return (
    <section
      className={`${variant === "editorial" ? "rounded-none border-0 bg-transparent shadow-none" : "rounded-[0.35rem] border-[1.5px] border-ink bg-surface shadow-[5px_5px_0_var(--sage-pale)]"} ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/15 px-5 py-4">
      <div>
        <h2 className="font-display text-xl leading-tight text-ink">{title}</h2>
        {description ? <p className="mt-1 text-sm text-ink-soft">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function CardContent({ children, className = "" }: CardProps) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}
