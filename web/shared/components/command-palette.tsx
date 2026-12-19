"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { navigationSections, type NavItem } from "@/shared/lib/navigation";
import {
  flattenNavigationResults,
  searchNavigation,
} from "@/shared/lib/navigation-search";
import { SearchIcon } from "./icons";

const recentScreensKey = "restaumanager.recent-screens.v1";
const maxRecentScreens = 4;

function readRecentScreens(): string[] {
  try {
    const raw = window.sessionStorage.getItem(recentScreensKey);
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter((value): value is string => typeof value === "string")
      .slice(0, maxRecentScreens);
  } catch {
    return [];
  }
}

function rememberScreen(href: string): void {
  try {
    const next = [
      href,
      ...readRecentScreens().filter((value) => value !== href),
    ].slice(0, maxRecentScreens);
    window.sessionStorage.setItem(recentScreensKey, JSON.stringify(next));
  } catch {
    // Stockage indisponible : la palette fonctionne sans historique.
  }
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex min-w-5 items-center justify-center rounded-[0.3rem] border border-border bg-surface px-1.5 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-micro text-ink-soft">
      {children}
    </kbd>
  );
}

export function CommandPalette({
  onClose,
  closing = false,
}: {
  onClose: () => void;
  closing?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recent] = useState<string[]>(() => readRecentScreens());
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const groups = useMemo(
    () => searchNavigation(navigationSections, query, recent),
    [query, recent],
  );
  const results = useMemo(() => flattenNavigationResults(groups), [groups]);
  const safeIndex = results.length === 0 ? 0 : Math.min(activeIndex, results.length - 1);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    active?.scrollIntoView({ block: "nearest" });
  }, [safeIndex, groups]);

  function select(item: NavItem | undefined): void {
    if (!item) {
      return;
    }
    rememberScreen(item.href);
    onClose();
    router.push(item.href);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      inputRef.current?.focus();
      return;
    }
    if (results.length === 0) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      select(results[safeIndex]);
    }
  }

  return (
    <div
      data-closing={closing}
      className="command-palette__backdrop fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-forest-strong/55 px-4 pb-8 pt-[10vh] backdrop-blur-[3px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rechercher un écran"
        onKeyDown={handleKeyDown}
        data-closing={closing}
        className="command-palette__panel w-full max-w-xl overflow-hidden rounded-card border-2 border-ink bg-canvas shadow-[0_36px_90px_-32px_rgba(20,39,29,0.7)]"
      >
        <div className="flex items-center gap-3 border-b border-border/80 px-4">
          <SearchIcon className="h-5 w-5 shrink-0 text-brand" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={
              results.length > 0 ? `command-palette-option-${safeIndex}` : undefined
            }
            aria-label="Rechercher un écran"
            placeholder="Rechercher un écran, un mot-clé…"
            autoComplete="off"
            spellCheck={false}
            className="h-14 w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-soft"
          />
          <Kbd>Esc</Kbd>
        </div>

        <div
          id="command-palette-list"
          ref={listRef}
          role="listbox"
          aria-label="Écrans disponibles"
          className="max-h-[min(56vh,25rem)] overflow-y-auto p-2"
        >
          {groups.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="font-display text-xl text-ink">Aucun écran trouvé</p>
              <p className="mt-1 text-sm text-ink-soft">
                Rien ne correspond à « {query.trim()} ». Essayez « caisse », « table » ou « plat ».
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.id} className="mb-1 last:mb-0">
                <p className="eyebrow px-3 pb-1 pt-3 text-ink-soft/80">{group.label}</p>
                {group.items.map((item) => {
                  const index = results.indexOf(item);
                  const active = index === safeIndex;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      id={`command-palette-option-${index}`}
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-active={active}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => select(item)}
                      className={`group flex w-full items-center gap-3 rounded-[0.65rem] px-3 py-2.5 text-left transition-colors duration-quick ${
                        active ? "bg-sun-soft text-forest-strong-text" : "text-ink hover:bg-surface"
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.5rem] border transition-colors ${
                          active
                            ? "border-brand/40 bg-brand-tint text-brand"
                            : "border-ink/15 bg-surface text-brand"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{item.label}</span>
                        <span className="mt-0.5 block truncate text-xs text-ink-soft">
                          {item.description}
                        </span>
                      </span>
                      <kbd
                        aria-hidden="true"
                        className={`shrink-0 font-mono text-xs transition-opacity ${
                          active ? "opacity-70" : "opacity-0"
                        }`}
                      >
                        ↵
                      </kbd>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-surface/60 px-4 py-2.5 text-[0.68rem] font-semibold text-ink-soft">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            naviguer
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd>
            ouvrir
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>Esc</Kbd>
            fermer
          </span>
        </div>
      </div>
    </div>
  );
}
