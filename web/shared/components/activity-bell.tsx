"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { createPortal } from "react-dom";
import { useLocalActivity } from "@/shared/hooks/use-local-activity";
import type { ActivityEntry } from "@/shared/utils/local-activity";
import { formatRelativeTime } from "@/shared/utils/relative-time";
import {
  ArrowRightIcon,
  BellIcon,
  CalendarCheckIcon,
  FinanceIcon,
  MenuBookIcon,
  ReceiptIcon,
  SettingsIcon,
  SyncIcon,
  TeamIcon,
  XIcon,
} from "./icons";

const targetIcons: Record<
  ActivityEntry["targetType"],
  ComponentType<{ className?: string }>
> = {
  RESERVATION: CalendarCheckIcon,
  PAIEMENT: FinanceIcon,
  DEPENSE: ReceiptIcon,
  PARAMETRE: SettingsIcon,
  EQUIPE: TeamIcon,
  MENU: MenuBookIcon,
  CATALOGUE: MenuBookIcon,
};

const visibleEntries = 6;

export function ActivityBell() {
  const activity = useLocalActivity();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const latest = activity.slice(0, visibleEntries);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      cancelAnimationFrame(frame);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? "activity-popover" : undefined}
        aria-label={
          activity.length > 0
            ? `Activité récente, ${activity.length} entrée${activity.length > 1 ? "s" : ""}`
            : "Activité récente"
        }
        className="relative flex h-11 w-11 items-center justify-center rounded-[0.4rem] border-[1.5px] border-ink bg-surface text-ink-soft transition-colors hover:bg-sun-soft hover:text-forest-text"
      >
        <BellIcon
          className={`h-5 w-5 transition-transform duration-ui ease-editorial ${open ? "-rotate-12" : ""}`}
        />
        {activity.length > 0 ? (
          <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-brand opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full border border-surface bg-brand" />
          </span>
        ) : null}
      </button>

      {open
        ? createPortal(
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Fermer l'activité récente"
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-[59] cursor-default bg-forest-strong/20 sm:bg-transparent"
              />
              <div
                id="activity-popover"
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="false"
                aria-label="Activité récente"
                className="activity-popover fixed inset-x-4 bottom-24 z-[60] overflow-hidden rounded-card border-2 border-ink bg-canvas shadow-[0_30px_70px_-28px_rgba(20,39,29,0.6)] outline-none sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[4.5rem] sm:w-[22.5rem]"
              >
                <div className="flex items-center justify-between gap-3 border-b border-border/80 px-4 py-3">
                  <div>
                    <p className="eyebrow text-ink-soft">Fil du service</p>
                    <p className="font-display text-xl leading-tight text-ink">Activité récente</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-sage-pale"
                    aria-label="Fermer l'activité récente"
                  >
                    <XIcon className="h-5 w-5" />
                  </button>
                </div>

                {latest.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-ink-soft">
                      <BellIcon className="h-5 w-5" />
                    </span>
                    <p className="mt-3 font-display text-xl text-ink">Rien à signaler</p>
                    <p className="mt-1 text-sm text-ink-soft">
                      Les actions sensibles enregistrées sur cet appareil apparaîtront ici.
                    </p>
                  </div>
                ) : (
                  <ul className="max-h-[min(55vh,21rem)] divide-y divide-border/60 overflow-y-auto">
                    {latest.map((entry) => {
                      const Icon = targetIcons[entry.targetType];
                      return (
                        <li key={entry.id} className="flex gap-3 px-4 py-3">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.45rem] border border-border bg-surface text-brand">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="truncate text-sm font-semibold text-ink">
                                {entry.action}
                              </span>
                              <time
                                dateTime={entry.at}
                                className="shrink-0 text-[0.65rem] font-semibold uppercase tracking-micro text-ink-soft"
                              >
                                {formatRelativeTime(entry.at)}
                              </time>
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-ink-soft">
                              {entry.detail}
                            </span>
                            <span className="mt-0.5 block text-[0.65rem] text-ink-soft/80">
                              {entry.actor}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-border/80 bg-surface/60 px-4 py-2.5">
                  <span className="flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-micro text-ink-soft">
                    <SyncIcon className="h-3.5 w-3.5" />
                    Sur cet appareil
                  </span>
                  <Link
                    href="/parametres/journal"
                    onClick={() => setOpen(false)}
                    className="group inline-flex items-center gap-1.5 text-xs font-bold text-brand transition-colors hover:text-brand-strong"
                  >
                    Ouvrir le journal
                    <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-quick group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </>,
            document.body,
          )
        : null}
    </>
  );
}
