"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useOnlineStatus } from "@/shared/hooks/use-online-status";
import type { TenantBrand } from "@/features/tenants/types/tenant-brand.types";
import { navItems, navigationSections, type NavItem } from "@/shared/lib/navigation";
import { ActivityBell } from "./activity-bell";
import { MobileAccountPanel, ProfileMenu } from "./account-controls";
import { CommandPalette } from "./command-palette";
import { MagneticButton } from "./ui/magnetic-button";
import { ShellTour } from "./shell-tour";
import {
  ChevronLeftIcon,
  HomeIcon,
  MoreIcon,
  PushPinIcon,
  SearchIcon,
  SyncIcon,
  UserIcon,
  XIcon,
} from "./icons";

const mobilePrimaryHrefs = ["/tableau-de-bord", "/commandes", "/production", "/livraisons"];

const compactNavHrefs = [
  "/tableau-de-bord",
  "/commandes",
  "/production",
  "/menu",
  "/stocks",
  "/finances",
  "/parametres",
];

const mobileItems = navItems.filter((item) => mobilePrimaryHrefs.includes(item.href));

const compactNavItems = navItems.filter((item) => compactNavHrefs.includes(item.href));

function ConnectionStatus({ online }: { online: boolean }) {
  return (
    <div
      className="inline-flex min-h-8 items-center gap-1.5 rounded-[0.35rem] border border-ink/20 bg-surface px-2.5 py-1 text-xs font-bold text-ink-soft"
      aria-live="polite"
      aria-label={online ? "En ligne" : "Hors ligne"}
    >
      <SyncIcon className={`h-3.5 w-3.5 ${online ? "text-success" : "text-danger"}`} />
      <span className="sr-only sm:not-sr-only">{online ? "En ligne" : "Hors ligne"}</span>
    </div>
  );
}

function SidebarNavItem({
  item,
  active,
  compact,
}: {
  item: NavItem;
  active: boolean;
  compact: boolean;
}) {
  const Icon = item.icon;
  const className = `group relative flex min-h-12 items-center gap-3 rounded-2xl text-sm font-semibold transition-[background-color,color,box-shadow,transform] duration-quick ${
    active
      ? "border-l-4 border-brand bg-sun-soft text-forest-strong-text shadow-[0_8px_18px_-10px_rgba(0,0,0,0.52)]"
      : compact
        ? "bg-white/10 text-sidebar-ink hover:-translate-y-0.5 hover:bg-white/15"
        : "text-sidebar-muted hover:bg-white/10 hover:text-sidebar-ink"
  } ${compact ? "mx-auto w-11 justify-center px-0" : "px-3 py-2.5"}`;
  const content = (
    <>
      <Icon className="h-5 w-5" />
      <span className={compact ? "sr-only" : ""}>{item.label}</span>
      {item.available === false && !compact ? (
        <span className="ml-auto text-xs font-medium uppercase tracking-micro opacity-80">
          À venir
        </span>
      ) : null}
    </>
  );

  if (item.available === false) {
    return (
      <span
        className={`${className} cursor-not-allowed opacity-60`}
        aria-disabled="true"
        title={compact ? item.label : "Disponible dans un prochain lot"}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      className={className}
      aria-current={active ? "page" : undefined}
      title={compact ? item.label : undefined}
    >
      {content}
    </Link>
  );
}

function MobileNavItem({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  const className = `motion-tab group flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold transition-colors duration-quick ${
    active ? "text-brand" : "text-ink-soft hover:text-ink"
  }`;

  if (item.available === false) {
    return (
      <span className={`${className} opacity-55`} aria-disabled="true" title="Disponible dans un prochain lot">
        <Icon className="h-5 w-5" />
        <span>{item.label}</span>
      </span>
    );
  }

  return (
    <Link href={item.href} className={className} aria-current={active ? "page" : undefined} onClick={onNavigate}>
      <span
        className={`motion-tab__lead flex h-7 w-12 items-center justify-center rounded-pill transition-all duration-ui ease-editorial ${
          active
            ? "bg-brand-tint shadow-[inset_0_0_0_1px_rgba(156,71,43,0.18)]"
            : "group-hover:bg-surface-muted"
        }`}
      >
        <Icon
          className={`motion-tab__follow h-5 w-5 transition-transform duration-ui ease-editorial ${
            active ? "-translate-y-0.5 scale-105" : "group-hover:-translate-y-0.5"
          }`}
        />
      </span>
      <span className="motion-tab__follow transition-transform duration-ui ease-editorial">{item.label}</span>
    </Link>
  );
}

function BrandMark({
  brand,
  compact = false,
  mobile = false,
}: {
  brand: TenantBrand;
  compact?: boolean;
  mobile?: boolean;
}) {
  const compactSidebar = compact && !mobile;
  const markSize = compactSidebar ? 32 : 44;

  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden bg-brand text-white ${
          compactSidebar
            ? "h-8 w-8 rounded-full border border-white/20 shadow-sm"
            : "h-11 w-11 -rotate-2 rounded-[0.4rem] border-2 border-ink shadow-[3px_3px_0_var(--sun-soft)]"
        }`}
      >
        {brand.logoUrl ? (
          <Image
            src={brand.logoUrl}
            alt=""
            width={markSize}
            height={markSize}
            className={compactSidebar ? "h-8 w-8 object-cover" : "h-11 w-11 object-cover"}
          />
        ) : (
          <span className="font-display text-lg leading-none">{brand.monogram}</span>
        )}
      </span>
      {compact && !mobile ? null : (
        <span className="flex flex-col">
          <span className={`max-w-[10rem] truncate font-display leading-tight text-ink ${mobile ? "text-base" : "text-lg"}`}>
            {brand.displayName}
          </span>
          {mobile ? null : (
            <span className="eyebrow text-sidebar-accent">
              RestauManager
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export function AppShell({
  brand,
  children,
  primaryAction,
  accountEmail,
}: {
  brand: TenantBrand;
  children: ReactNode;
  primaryAction?: ReactNode;
  accountEmail?: string | null;
}) {
  const pathname = usePathname();
  // La barre garde le même état sur toutes les pages. Elle est ouverte par défaut,
  // se replie sur demande et s'ouvre temporairement au survol sur ordinateur.
  const online = useOnlineStatus();
  const [collapsed, setCollapsed] = useState(false);
  const [peeking, setPeeking] = useState(false);
  // L'état est mémorisé avec le chemin qui l'a ouvert : une navigation le referme
  // sans effet de bord ni remontage.
  const [moreOpenedAt, setMoreOpenedAt] = useState<string | null>(null);
  const [paletteOpenedAt, setPaletteOpenedAt] = useState<string | null>(null);
  const moreOpen = moreOpenedAt === pathname;
  const paletteOpen = paletteOpenedAt === pathname;
  const [paletteClosing, setPaletteClosing] = useState(false);
  const paletteTimer = useRef<number | null>(null);
  const closePalette = useCallback(() => {
    if (paletteTimer.current !== null) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPaletteOpenedAt(null);
      return;
    }
    setPaletteClosing(true);
    paletteTimer.current = window.setTimeout(() => {
      setPaletteOpenedAt(null);
      setPaletteClosing(false);
      paletteTimer.current = null;
    }, 180);
  }, []);
  const [moreClosing, setMoreClosing] = useState(false);
  const moreTimer = useRef<number | null>(null);
  const closeMore = useCallback(() => {
    if (moreTimer.current !== null) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMoreOpenedAt(null);
      return;
    }
    setMoreClosing(true);
    moreTimer.current = window.setTimeout(() => {
      setMoreOpenedAt(null);
      setMoreClosing(false);
      moreTimer.current = null;
    }, 180);
  }, []);
  useEffect(
    () => () => {
      if (paletteTimer.current !== null) {
        window.clearTimeout(paletteTimer.current);
      }
      if (moreTimer.current !== null) {
        window.clearTimeout(moreTimer.current);
      }
    },
    [],
  );
  const isMac = useSyncExternalStore(
    () => () => {},
    () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent),
    () => false,
  );
  const expanded = !collapsed || peeking;
  const mainIndent = collapsed ? "lg:pl-[72px]" : "lg:pl-64";
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpenedAt((value) => (value === pathname ? null : pathname));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMore();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen, closeMore]);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-pill focus:bg-forest focus:px-4 focus:text-sm focus:font-semibold focus:text-white"
      >
        Aller au contenu
      </a>
      <aside
        onMouseEnter={() => {
          if (collapsed) setPeeking(true);
        }}
        onMouseLeave={() => setPeeking(false)}
        className={`app-shell-sidebar fixed inset-y-0 left-0 z-40 hidden min-h-0 flex-col overflow-hidden border-r border-white/10 bg-forest-strong transition-[width,box-shadow] duration-ui lg:flex ${
          expanded ? "w-64 px-3 py-5" : "w-[72px] px-3 py-4"
        } ${peeking ? "shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]" : ""}`}
      >
        <div className={`flex shrink-0 items-center ${expanded ? "justify-start" : "justify-center"}`}>
          <Link href="/tableau-de-bord" aria-label={`${brand.displayName}, retour à l'accueil`}>
            <BrandMark brand={brand} compact={!expanded} />
          </Link>
        </div>

        <div
          className={`mt-4 flex min-h-10 shrink-0 items-center gap-2 border-b border-white/15 pb-4 ${
            expanded ? "" : "hidden"
          }`}
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sidebar-accent"
            aria-hidden="true"
          >
            <HomeIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-sidebar-ink">
              {brand.displayName}
            </span>
          </span>
        </div>

        <nav
          id="desktop-navigation"
          className={`app-shell-sidebar__nav min-h-0 flex-1 overflow-y-auto overscroll-contain py-1 ${expanded ? "mt-4 space-y-4" : "mt-8 space-y-2"}`}
          aria-label="Navigation principale"
        >
          {expanded ? (
            navigationSections.map((section) => (
              <div key={section.id}>
                <p className="mb-1 px-3 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-sun-soft/55">
                  {section.label}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => (
                    <SidebarNavItem
                      key={item.href}
                      item={item}
                      active={isActive(item.href)}
                      compact={false}
                    />
                  ))}
                </div>
              </div>
            ))
          ) : (
            compactNavItems.map((item) => (
              <SidebarNavItem
                key={item.href}
                item={item}
                active={isActive(item.href)}
                compact
              />
            ))
          )}
        </nav>

        <div className={`mt-3 flex shrink-0 items-center border-t border-white/15 pt-3 ${expanded ? "justify-between" : "justify-center"}`}>
          {!expanded ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-sidebar-ink transition-colors hover:bg-white/15"
              aria-label="Déployer la navigation"
              aria-controls="desktop-navigation"
              title="Déployer la navigation"
              aria-expanded="false"
            >
              <MoreIcon className="h-5 w-5" />
            </button>
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2 text-xs text-sidebar-muted" title="Profil utilisateur">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sidebar-accent">
                  <UserIcon className="h-4 w-4" />
                </span>
                <span className="truncate">Espace établissement</span>
              </span>
              {collapsed ? (
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sidebar-muted transition-colors hover:bg-white/10"
                  aria-label="Garder la navigation ouverte"
                  aria-controls="desktop-navigation"
                  title="Garder la navigation ouverte"
                  aria-expanded="true"
                >
                  <PushPinIcon className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCollapsed(true);
                    setPeeking(false);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sidebar-muted transition-colors hover:bg-white/10"
                  aria-label="Réduire la navigation"
                  aria-controls="desktop-navigation"
                  title="Réduire la navigation"
                  aria-expanded="true"
                >
                  <ChevronLeftIcon className="h-5 w-5" />
                </button>
              )}
            </>
          )}
        </div>
      </aside>

      <div className={mainIndent}>
        <header className="app-shell-header sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border/70 bg-canvas/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="min-w-0 flex-1 lg:hidden">
            <BrandMark brand={brand} compact mobile />
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpenedAt(pathname)}
            aria-keyshortcuts="Control+K Meta+K"
            className="group hidden min-h-11 flex-1 items-center gap-2 rounded-pill border-[1.5px] border-ink bg-surface px-4 text-left text-sm text-ink-soft transition-[background-color,box-shadow] duration-quick hover:bg-sun-soft/50 hover:shadow-[0_6px_16px_-12px_rgba(23,51,43,0.6)] md:flex"
          >
            <SearchIcon className="h-4 w-4 transition-transform duration-quick group-hover:scale-110" />
            <span className="flex-1 truncate">Rechercher un écran…</span>
            <kbd className="hidden rounded-[0.3rem] border border-border bg-canvas px-1.5 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-micro text-ink-soft lg:inline-flex">
              {isMac ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setPaletteOpenedAt(pathname)}
            aria-keyshortcuts="Control+K Meta+K"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.4rem] border-[1.5px] border-ink bg-surface text-ink-soft transition-colors hover:bg-sun-soft hover:text-forest-text md:hidden"
            aria-label="Rechercher un écran"
          >
            <SearchIcon className="h-5 w-5" />
          </button>

          <div className="ml-auto flex items-center gap-2">
            <ConnectionStatus online={online} />
            <ActivityBell />
            <ProfileMenu accountEmail={accountEmail} />
          </div>
        </header>

        <main
          id="contenu"
          className="app-shell-main mx-auto w-full max-w-7xl px-4 pb-32 pt-5 sm:px-6 lg:px-8 lg:pb-12"
        >
          {!online ? (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-l-4 border-warning bg-warning-surface px-4 py-2.5 text-xs font-semibold text-warning-ink"
            >
              <span>Hors ligne · vos saisies restent sur cet appareil et ne seront pas envoyées.</span>
              <span className="font-normal">Les pages déjà ouvertes restent consultables.</span>
            </div>
          ) : null}
          {children}
        </main>
      </div>

      {primaryAction && pathname !== "/tableau-de-bord" && !pathname.startsWith("/menu") ? (
        <div className="fixed bottom-24 right-4 z-40 lg:hidden">
          <MagneticButton>{primaryAction}</MagneticButton>
        </div>
      ) : null}

      <nav
        className="app-shell-mobile-nav fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-ink bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Navigation mobile"
      >
        {moreOpen ? (
          <div
            id="mobile-more-menu"
            data-closing={moreClosing}
            className="mobile-more__panel motion-menu-origin max-h-[70vh] overflow-y-auto border-b border-border bg-canvas px-4 py-3"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">Tous les écrans</p>
              <button
                type="button"
                onClick={closeMore}
                className="flex h-11 w-11 items-center justify-center rounded-2xl text-ink-soft transition-colors hover:bg-sage-pale"
                aria-label="Fermer le menu Plus"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                closeMore();
                setPaletteOpenedAt(pathname);
              }}
              className="mb-3 flex min-h-11 w-full items-center gap-2 rounded-2xl border border-border bg-surface px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-sun-soft/60 hover:text-ink"
            >
              <SearchIcon className="h-4 w-4" />
              Rechercher un écran
            </button>
            {navigationSections.map((section) => (
              <div key={section.id} className="mb-3 last:mb-0">
                <p className="mb-1 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-soft/70">
                  {section.label}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    const content = (
                      <>
                        <Icon className="h-5 w-5" />
                        <span className="max-w-full truncate">{item.label}</span>
                      </>
                    );

                    if (item.available === false) {
                      return (
                        <span
                          key={item.href}
                          className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-surface px-1 text-xs font-semibold text-ink-soft opacity-60"
                          aria-disabled="true"
                          title="Disponible dans un prochain lot"
                        >
                          {content}
                        </span>
                      );
                    }

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMore}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border px-1 text-xs font-semibold transition-all duration-quick ${
                          active
                            ? "border-brand bg-brand-tint text-brand shadow-[inset_0_0_0_1px_rgba(156,71,43,0.15)]"
                            : "border-border bg-surface text-ink-soft hover:-translate-y-0.5 hover:border-ink/30 hover:bg-sage-pale"
                        }`}
                      >
                        {content}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            <MobileAccountPanel onDone={closeMore} />
          </div>
        ) : null}
        <div className="grid grid-cols-5">
          {mobileItems.map((item) => (
            <MobileNavItem
              key={item.href}
              item={item}
              active={isActive(item.href)}
              onNavigate={closeMore}
            />
          ))}
          <button
            type="button"
            onClick={() => {
              if (moreOpen) {
                closeMore();
              } else {
                setMoreClosing(false);
                setMoreOpenedAt(pathname);
              }
            }}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold transition-colors duration-quick ${
              moreOpen ? "text-forest-text" : "text-ink-soft hover:text-ink"
            }`}
            aria-expanded={moreOpen}
            aria-controls="mobile-more-menu"
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-pill transition-all duration-ui ease-editorial ${
                moreOpen ? "bg-sun-soft" : ""
              }`}
            >
              <MoreIcon
                className={`h-5 w-5 transition-transform duration-ui ease-editorial ${
                  moreOpen ? "rotate-90" : ""
                }`}
              />
            </span>
            <span>Plus</span>
          </button>
        </div>
      </nav>

      {paletteOpen ? (
        <CommandPalette closing={paletteClosing} onClose={closePalette} />
      ) : null}
      <ShellTour />
    </div>
  );
}
