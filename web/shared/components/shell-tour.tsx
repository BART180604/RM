"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react";
import {
  BellIcon,
  MenuIcon,
  SearchIcon,
  XIcon,
} from "./icons";

export const shellTourStorageKey = "restaumanager.shell-tour.v1";
export const shellTourUpdatedEvent = "restaumanager:shell-tour-updated";

type TourStep = {
  id: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
};

const tourSteps: TourStep[] = [
  {
    id: "search",
    title: "Tout retrouver avec Ctrl K",
    description:
      "La recherche ouvre les douze écrans, même ceux qui ne tiennent pas dans la barre. Flèches pour naviguer, Entrée pour ouvrir.",
    icon: SearchIcon,
  },
  {
    id: "sections",
    title: "Une barre, quatre familles",
    description:
      "Pilotage, Salle & carte, Gestion, Réglages : chaque écran est rangé pour se repérer sans lire toute la liste.",
    icon: MenuIcon,
  },
  {
    id: "activity",
    title: "Le fil du service, sous la cloche",
    description:
      "La cloche montre les dernières actions sensibles enregistrées sur cet appareil. Rien n'est envoyé ailleurs.",
    icon: BellIcon,
  },
];

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(shellTourUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(shellTourUpdatedEvent, onStoreChange);
  };
}

function getSnapshot(): string | null {
  try {
    return window.localStorage.getItem(shellTourStorageKey);
  } catch {
    return "done";
  }
}

function getServerSnapshot(): string | null {
  return "done";
}

export function restartShellTour(): void {
  try {
    window.localStorage.removeItem(shellTourStorageKey);
  } catch {
    // Stockage indisponible : la visite reste masquée pour cette session.
  }
  window.dispatchEvent(new Event(shellTourUpdatedEvent));
}

function markShellTourSeen(): void {
  try {
    window.localStorage.setItem(shellTourStorageKey, "done");
  } catch {
    // Stockage indisponible : on ferme quand même pour cette session.
  }
  window.dispatchEvent(new Event(shellTourUpdatedEvent));
}

export function ShellTour() {
  const status = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [step, setStep] = useState(0);
  const visible = status === null;
  const current = tourSteps[step];
  const isLast = step === tourSteps.length - 1;

  useEffect(() => {
    if (!visible) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
      ) {
        return;
      }
      if (event.key === "Escape") {
        markShellTourSeen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible]);

  if (!visible) {
    return null;
  }

  const Icon = current.icon;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="shell-tour-title"
      aria-describedby="shell-tour-description"
      className="shell-tour fixed inset-x-4 bottom-24 z-[55] border-2 border-ink bg-canvas p-4 shadow-[6px_6px_0_var(--sun-soft)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[23rem] sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="eyebrow text-brand">Visite de la maison</span>
          <span className="h-px w-6 bg-brand" aria-hidden="true" />
          <span className="text-[0.65rem] font-bold uppercase tracking-micro text-ink-soft">
            {step + 1} / {tourSteps.length}
          </span>
        </div>
        <button
          type="button"
          onClick={markShellTourSeen}
          className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-sage-pale"
          aria-label="Fermer la visite"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>

      <div key={current.id} className="shell-tour__step mt-3 flex gap-4">
        <span className="flex h-12 w-12 shrink-0 -rotate-2 items-center justify-center border-2 border-ink bg-brand text-white shadow-[3px_3px_0_var(--sun-soft)]">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 id="shell-tour-title" className="font-display text-2xl leading-tight text-ink">
            {current.title}
          </h2>
          <p id="shell-tour-description" className="mt-1 text-sm leading-5 text-ink-soft">
            {current.description}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
        <div className="flex gap-1.5" aria-hidden="true">
          {tourSteps.map((item, index) => (
            <span
              key={item.id}
              className={`h-1.5 w-6 transition-colors duration-ui ${
                index === step ? "bg-brand" : "bg-border"
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => (step === 0 ? markShellTourSeen() : setStep((value) => value - 1))}
            className="min-h-11 rounded-pill px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-sage-pale hover:text-ink"
          >
            {step === 0 ? "Passer" : "Précédent"}
          </button>
          <button
            type="button"
            onClick={() => (isLast ? markShellTourSeen() : setStep((value) => value + 1))}
            className="min-h-11 rounded-pill border-2 border-forest bg-forest px-4 text-sm font-semibold text-white shadow-[2px_2px_0_var(--sun-soft)] transition-transform duration-quick hover:-translate-y-0.5 active:scale-[0.98]"
          >
            {isLast ? "Terminer" : "Suivant"}
          </button>
        </div>
      </div>
    </section>
  );
}
