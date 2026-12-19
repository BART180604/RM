"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ComponentType } from "react";
import { useAnimatedDisclosure } from "../hooks/use-presence";
import { useThemePreference } from "../hooks/use-theme";
import { logoutSession } from "@/features/identity/services/session-client";
import { saveThemePreference, type ThemePreference } from "../lib/theme";
import { ChevronDownIcon, MonitorIcon, MoonIcon, SunIcon } from "./icons";

const themeOptions: {
  id: ThemePreference;
  label: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { id: "light", label: "Clair", icon: SunIcon },
  { id: "dark", label: "Sombre", icon: MoonIcon },
  { id: "system", label: "Système", icon: MonitorIcon },
];

export function ThemeControl() {
  const preference = useThemePreference();

  return (
    <div role="group" aria-label="Apparence" className="grid grid-cols-3 gap-1.5">
      {themeOptions.map((option) => {
        const Icon = option.icon;
        const active = preference === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={(event) => {
              const bounds = event.currentTarget.getBoundingClientRect();
              saveThemePreference(option.id, {
                x: bounds.left + bounds.width / 2,
                y: bounds.top + bounds.height / 2,
              });
            }}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border px-1 text-[0.68rem] font-semibold transition-colors duration-quick ${
              active
                ? "border-brand/40 bg-brand-tint text-brand"
                : "border-border bg-surface text-ink-soft hover:bg-sage-pale hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function LogoutAction({ onDone }: { onDone?: () => void }) {
  const router = useRouter();

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          onDone?.();
          void logoutSession().then(() => {
            router.push("/connexion");
            router.refresh();
          });
        }}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink transition-colors hover:bg-sage-pale"
      >
        Se déconnecter
      </button>
      <p className="px-2 text-[0.65rem] leading-4 text-ink-soft">
        Aucune session serveur dans cet aperçu : vous revenez à l&apos;écran de connexion.
      </p>
    </div>
  );
}

export function ProfileMenu({ accountEmail }: { accountEmail?: string | null }) {
  const { open, closing, closePanel, togglePanel } = useAnimatedDisclosure();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePanel();
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, closePanel]);

  return (
    <div className="relative hidden sm:block">
      <button
        ref={buttonRef}
        type="button"
        onClick={togglePanel}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? "profile-menu" : undefined}
        aria-label="Profil, apparence et déconnexion"
        className="flex min-h-11 items-center gap-1.5 rounded-xl border border-brand/20 bg-brand px-2 text-sm font-bold text-white rotate-2 shadow-soft transition-transform duration-quick hover:rotate-0"
      >
        RM
        <ChevronDownIcon
          className={`h-3.5 w-3.5 transition-transform duration-ui ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Fermer le menu profil"
            onClick={closePanel}
            data-closing={closing}
            className="popover-scrim fixed inset-0 z-40 cursor-default"
          />
          <div
            id="profile-menu"
            role="menu"
            aria-label="Profil"
            data-closing={closing}
            className="profile-menu absolute right-0 top-[calc(100%+0.6rem)] z-50 w-72 rounded-card border border-border/70 bg-surface p-3 shadow-float"
          >
            {accountEmail ? (
              <p className="mb-2 truncate text-xs font-semibold text-ink-soft" title={accountEmail}>
                {accountEmail}
              </p>
            ) : null}
            <p className="eyebrow text-ink-soft">Apparence</p>
            <div className="mt-2">
              <ThemeControl />
            </div>
            <div className="mt-3 border-t border-border pt-2">
              <LogoutAction onDone={closePanel} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function MobileAccountPanel({ onDone }: { onDone?: () => void }) {
  return (
    <div className="mt-3 border-t border-border pt-3">
      <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-soft/70">
        Apparence
      </p>
      <div className="mt-1.5">
        <ThemeControl />
      </div>
      <div className="mt-2">
        <LogoutAction onDone={onDone} />
      </div>
    </div>
  );
}
