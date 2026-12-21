"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { ArrowRightIcon, MoonIcon, SunIcon } from "@/shared/components/icons";
import { useThemePreference } from "@/shared/hooks/use-theme";
import {
  saveThemePreference,
  themeUpdatedEvent,
  type ResolvedTheme,
} from "@/shared/lib/theme";

import { publicEntryLinks, publicNavigation } from "../services/public-content";

export function PublicHeader({ active }: { active?: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const preference = useThemePreference();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const syncResolvedTheme = () => {
      setResolvedTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    };
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    syncResolvedTheme();
    window.addEventListener(themeUpdatedEvent, syncResolvedTheme);
    media.addEventListener("change", syncResolvedTheme);
    return () => {
      window.removeEventListener(themeUpdatedEvent, syncResolvedTheme);
      media.removeEventListener("change", syncResolvedTheme);
    };
  }, [preference]);

  const isDark = resolvedTheme === "dark";
  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const nextTheme = isDark ? "light" : "dark";
    setResolvedTheme(nextTheme);
    saveThemePreference(nextTheme, {
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
    });
  };

  return (
    <header className={`public-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="public-header__inner">
        <Link href="/" className="public-header__brand" aria-label="Mijora, retour à l'accueil">
          <span className="public-header__wordmark">Mijora</span>
          <span className="public-header__tag">plateforme restaurant</span>
        </Link>

        <nav aria-label="Navigation publique" className="public-header__nav">
          {publicNavigation.map((link) => {
            const current = active === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`public-header__link${current ? " is-current" : ""}`}
              >
                <span className="public-header__link-dot" aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="public-header__actions">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Passer au thème clair" : "Passer au thème sombre"}
            aria-pressed={isDark}
            title={isDark ? "Thème clair" : "Thème sombre"}
            className="public-header__theme"
          >
            {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>
          <Link href={publicEntryLinks.preview} className="public-header__cta">
            <span className="public-header__cta-label">Mon espace</span>
            <span className="public-header__cta-mark" aria-hidden="true">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
