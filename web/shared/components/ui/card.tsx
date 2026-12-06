import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
  variant?: "default" | "editorial";
};

export function Card({ children, className = "", variant = "default" }: CardProps) {
  return (
    <section
      className={`${variant === "editorial" ? "rounded-none border-0 bg-transparent shadow-none" : "rounded-[1.25rem] border border-border/70 bg-surface/85 shadow-soft"} ${className}`}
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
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
