import Link from "next/link";
import { ArrowRightIcon } from "@/shared/components/icons";
import { StatusBadge } from "@/shared/components/ui";
import {
  capabilityStateDetails,
  capabilityStateLabels,
} from "../services/public-content";
import type { CapabilityState, PublicCapability } from "../types/public.types";
import { publicIcons } from "./public-icons";

const stateTones: Record<CapabilityState, "sage" | "warning" | "neutral"> = {
  apercu: "sage",
  "a-valider": "warning",
  differe: "neutral",
};

export function CapabilityCard({ capability }: { capability: PublicCapability }) {
  const Icon = publicIcons[capability.icon];

  return (
    <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-pale text-forest">
          <Icon className="h-5 w-5" />
        </span>
        <StatusBadge tone={stateTones[capability.state]}>
          {capabilityStateLabels[capability.state]}
        </StatusBadge>
      </div>
      <h3 className="mt-4 font-display text-xl leading-tight text-ink">{capability.title}</h3>
      <p className="mt-2 text-sm font-medium text-ink">{capability.summary}</p>
      <p className="mt-2 text-sm leading-6 text-ink-soft">{capability.detail}</p>
      <p className="mt-3 text-xs leading-5 text-ink-soft">
        {capabilityStateDetails[capability.state]}
      </p>
      {capability.href ? (
        <Link
          href={capability.href}
          className="mt-4 inline-flex min-h-11 items-center gap-2 border-t border-border/70 pt-3 text-sm font-semibold text-forest transition-colors hover:text-brand"
        >
          Voir l&apos;écran
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      ) : (
        <p className="mt-4 border-t border-border/70 pt-3 text-xs font-semibold text-ink-soft">
          Pas d&apos;écran dans cet aperçu
        </p>
      )}
    </article>
  );
}
