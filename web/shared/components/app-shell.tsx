"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { TenantBrand } from "@/features/tenants/types/tenant-brand.types";
import {
  BellIcon,
  CalendarIcon,
  ChevronLeftIcon,
  CustomersIcon,
  DeliveryIcon,
  FinanceIcon,
  HomeIcon,
  MenuIcon,
  MoreIcon,
  OrdersIcon,
  ProductionIcon,
  ReportIcon,
  SearchIcon,
  SettingsIcon,
  StockIcon,
  SyncIcon,
  TeamIcon,
  UserIcon,
  XIcon,
} from "./icons";

type NavItem = {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  available?: boolean;
};

const navItems: NavItem[] = [
  { label: "Vue d'ensemble", href: "/tableau-de-bord", icon: HomeIcon, available: true },
  { label: "Commandes", href: "/commandes", icon: OrdersIcon, available: true },
  { label: "Production", href: "/production", icon: ProductionIcon, available: true },
  { label: "Stocks", href: "/stocks", icon: StockIcon, available: true },
  { label: "Équipe", href: "/equipe", icon: TeamIcon, available: true },
  { label: "Menu", href: "/menu", icon: MenuIcon, available: true },
  { label: "Livraisons", href: "/livraisons", icon: DeliveryIcon, available: true },
  { label: "Finances", href: "/finances", icon: FinanceIcon, available: true },
  { label: "Rapports", href: "/rapports", icon: ReportIcon, available: true },
  { label: "Clients", href: "/clients", icon: CustomersIcon, available: true },
  { label: "Réservations", href: "/reservations", icon: CalendarIcon, available: true },
  { label: "Paramètres", href: "/parametres", icon: SettingsIcon, available: true },
];

const mobileItems = navItems.filter((item) =>
  ["Vue d'ensemble", "Commandes", "Production", "Livraisons"].includes(item.label),
);

const compactNavItems = navItems.filter((item) =>
  ["Vue d'ensemble", "Commandes", "Production", "Menu", "Stocks", "Finances", "Paramètres"].includes(item.label),
);

const moreItems = navItems.filter((item) =>
  [
    "Menu",
    "Stocks",
    "Équipe",
    "Finances",
    "Rapports",
    "Clients",
    "Réservations",
    "Paramètres",
  ].includes(item.label),
);

function ConnectionStatus() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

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
      ? "border-l-4 border-brand bg-sun-soft text-forest-strong shadow-[0_8px_18px_-10px_rgba(0,0,0,0.52)]"
      : compact
        ? "bg-white/10 text-surface/90 hover:-translate-y-0.5 hover:bg-white/15"
        : "text-surface/75 hover:bg-white/10 hover:text-surface"
  } ${compact ? "mx-auto w-11 justify-center px-0" : "px-3 py-2.5"}`;
  const content = (
    <>
      <Icon className="h-5 w-5" />
      <span className={compact ? "sr-only" : ""}>{item.label}</span>
      {!item.available && !compact ? (
        <span className="ml-auto text-xs font-medium uppercase tracking-micro opacity-80">
          À venir
        </span>
      ) : null}
    </>
  );

  if (!item.available) {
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
  const className = `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold ${
    active ? "text-brand" : "text-ink-soft"
  }`;

  if (!item.available) {
    return (
      <span className={`${className} opacity-55`} aria-disabled="true" title="Disponible dans un prochain lot">
        <Icon className="h-5 w-5" />
        <span>{item.label}</span>
      </span>
    );
  }

  return (
    <Link href={item.href} className={className} aria-current={active ? "page" : undefined} onClick={onNavigate}>
      <Icon className="h-5 w-5" />
      <span>{item.label}</span>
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
            <span className="eyebrow text-sun-soft">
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
}: {
  brand: TenantBrand;
  children: ReactNode;
  primaryAction?: ReactNode;
}) {
  const pathname = usePathname();
  const startsInCompactRail = compactNavItems.some(
    (item) =>
      item.href !== "/tableau-de-bord" &&
      (pathname === item.href || pathname.startsWith(`${item.href}/`)),
  );
  const [collapsed, setCollapsed] = useState(startsInCompactRail);
  const previousPathname = useRef(pathname);
  const [moreOpen, setMoreOpen] = useState(false);
  const expandedSidebarWidth = pathname === "/tableau-de-bord" ? "w-52" : "w-64";
  const mainIndent = collapsed
    ? "lg:pl-[72px]"
    : pathname === "/tableau-de-bord"
      ? "lg:pl-52"
      : "lg:pl-64";

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return;
    }

    previousPathname.current = pathname;
    setCollapsed(startsInCompactRail);
  }, [pathname, startsInCompactRail]);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-pill focus:bg-forest focus:px-4 focus:text-sm focus:font-semibold focus:text-white"
      >
        Aller au contenu
      </a>
      <aside
        className={`app-shell-sidebar fixed inset-y-0 left-0 z-40 hidden min-h-0 flex-col overflow-hidden border-r border-white/10 bg-forest-strong transition-[width] duration-ui lg:flex ${
          collapsed ? "w-[72px] px-3 py-4" : `${expandedSidebarWidth} px-3 py-5`
        }`}
      >
        <div className={`flex shrink-0 items-center ${collapsed ? "justify-center" : "justify-start"}`}>
          <Link href="/tableau-de-bord" aria-label={`${brand.displayName}, retour à l'accueil`}>
            <BrandMark brand={brand} compact={collapsed} />
          </Link>
        </div>

        <div
          className={`mt-4 flex min-h-10 shrink-0 items-center gap-2 border-b border-white/15 pb-4 ${
            collapsed ? "hidden" : ""
          }`}
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sun-soft"
            aria-hidden="true"
          >
            <HomeIcon className="h-4 w-4" />
          </span>
          {collapsed ? (
            <span className="sr-only">Établissement actif : {brand.displayName}</span>
          ) : (
            <span className="min-w-0">
              <span className="eyebrow block text-sun-soft/75">Établissement actif</span>
              <span className="mt-0.5 block truncate text-sm font-semibold text-surface">
                {brand.displayName}
              </span>
            </span>
          )}
        </div>

        <nav
          id="desktop-navigation"
          className={`app-shell-sidebar__nav min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain py-1 ${collapsed ? "mt-8" : "mt-4"}`}
          aria-label="Navigation principale"
        >
          {(collapsed ? compactNavItems : navItems).map((item) => (
            <SidebarNavItem
              key={item.label}
              item={item}
              active={pathname === item.href || pathname.startsWith(`${item.href}/`)}
              compact={collapsed}
            />
          ))}
        </nav>

        <div className={`mt-3 flex shrink-0 items-center border-t border-white/15 pt-3 ${collapsed ? "justify-center" : "justify-between"}`}>
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-surface transition-colors hover:bg-white/15"
              aria-label="Afficher les autres espaces"
              aria-controls="desktop-navigation"
              title="Autres espaces"
              aria-expanded="false"
            >
              <MoreIcon className="h-5 w-5" />
            </button>
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2 text-xs text-surface/75" title="Profil utilisateur">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sun-soft">
                  <UserIcon className="h-4 w-4" />
                </span>
                <span className="truncate">Espace établissement</span>
              </span>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-surface/75 transition-colors hover:bg-white/10"
                aria-label="Réduire la navigation"
                aria-controls="desktop-navigation"
                title="Réduire la navigation"
                aria-expanded="true"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </aside>

      <div className={mainIndent}>
        <header className="app-shell-header sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border/70 bg-canvas/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="min-w-0 flex-1 lg:hidden">
            <BrandMark brand={brand} compact mobile />
          </div>

          <form
            role="search"
            className="hidden min-h-11 flex-1 items-center gap-2 rounded-pill border-[1.5px] border-ink bg-surface px-4 md:flex"
            onSubmit={(event) => event.preventDefault()}
          >
            <SearchIcon className="h-4 w-4 text-ink-soft" />
            <input
              type="search"
              aria-label="Rechercher"
              placeholder="Rechercher une commande, un client…"
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
            />
          </form>

          <div className="ml-auto flex items-center gap-2">
            <ConnectionStatus />
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-[0.4rem] border-[1.5px] border-ink bg-surface text-ink-soft transition-colors hover:bg-sun-soft hover:text-forest"
              aria-label="Notifications"
              title="Notifications à venir"
            >
              <BellIcon className="h-5 w-5" />
            </button>
            <div className="hidden h-11 w-11 rotate-2 items-center justify-center rounded-[0.4rem] border-2 border-ink bg-brand text-sm font-bold text-white shadow-[3px_3px_0_var(--sun-soft)] sm:flex">
              RM
            </div>
          </div>
        </header>

        <main
          id="contenu"
          className="app-shell-main mx-auto w-full max-w-7xl px-4 pb-32 pt-5 sm:px-6 lg:px-8 lg:pb-12"
        >
          {children}
        </main>
      </div>

      {primaryAction && pathname !== "/tableau-de-bord" && !pathname.startsWith("/menu") ? (
        <div className="fixed bottom-24 right-4 z-40 lg:hidden">{primaryAction}</div>
      ) : null}

      <nav
        className="app-shell-mobile-nav fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-ink bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Navigation mobile"
      >
        {moreOpen ? (
          <div id="mobile-more-menu" className="border-b border-border bg-canvas px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">Plus d’écrans</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-2xl text-ink-soft hover:bg-sage-pale"
                aria-label="Fermer le menu Plus"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const content = (
                  <>
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </>
                );

                if (!item.available) {
                  return (
                    <span
                      key={item.label}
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
                    key={item.label}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-border px-1 text-xs font-semibold transition-colors ${
                      active ? "border-brand bg-brand-tint text-brand" : "bg-surface text-ink-soft hover:bg-sage-pale"
                    }`}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
        <div className="grid grid-cols-5">
          {mobileItems.map((item) => (
            <MobileNavItem
              key={item.label}
              item={item}
              active={pathname === item.href || pathname.startsWith(`${item.href}/`)}
              onNavigate={() => setMoreOpen(false)}
            />
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen((value) => !value)}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold ${
              moreOpen ? "text-forest" : "text-ink-soft"
            }`}
            aria-expanded={moreOpen}
            aria-controls="mobile-more-menu"
          >
            <MoreIcon className="h-5 w-5" />
            <span>Plus</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
