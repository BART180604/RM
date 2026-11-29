"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowRightIcon,
  BellIcon,
  ChevronLeftIcon,
  CustomersIcon,
  DeliveryIcon,
  FinanceIcon,
  HomeIcon,
  MenuIcon,
  MoreIcon,
  OrdersIcon,
  ProductionIcon,
  SearchIcon,
  SyncIcon,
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
  { label: "Commandes", href: "/commandes", icon: OrdersIcon },
  { label: "Production", href: "/production", icon: ProductionIcon },
  { label: "Menu", href: "/menu", icon: MenuIcon },
  { label: "Livraisons", href: "/livraisons", icon: DeliveryIcon },
  { label: "Finances", href: "/finances", icon: FinanceIcon },
  { label: "Clients", href: "/clients", icon: CustomersIcon },
];

const mobileItems = navItems.filter((item) =>
  ["Vue d'ensemble", "Commandes", "Production", "Livraisons"].includes(item.label),
);

const moreItems = navItems.filter((item) =>
  ["Menu", "Finances", "Clients"].includes(item.label),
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
      className="inline-flex min-h-8 items-center gap-1.5 rounded-pill border border-border bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink-soft"
      aria-live="polite"
    >
      <SyncIcon className={`h-3.5 w-3.5 ${online ? "text-success" : "text-danger"}`} />
      <span>{online ? "En ligne" : "Hors ligne"}</span>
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
  const className = `flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors duration-150 ${
    active ? "bg-forest text-white" : "text-ink-soft hover:bg-sage-pale hover:text-forest-strong"
  } ${compact ? "justify-center px-2" : ""}`;
  const content = (
    <>
      <Icon className="h-5 w-5" />
      <span className={compact ? "sr-only" : ""}>{item.label}</span>
      {!item.available && !compact ? (
        <span className="ml-auto text-[0.65rem] font-medium uppercase tracking-wide opacity-70">
          À venir
        </span>
      ) : null}
    </>
  );

  if (!item.available) {
    return (
      <span className={`${className} cursor-not-allowed opacity-60`} aria-disabled="true" title="Disponible dans un prochain lot">
        {content}
      </span>
    );
  }

  return (
    <Link href={item.href} className={className} aria-current={active ? "page" : undefined}>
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
  const className = `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[0.68rem] font-semibold ${
    active ? "text-forest" : "text-ink-soft"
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

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white">
        <span className="font-display text-lg leading-none">R</span>
      </span>
      {compact ? null : (
        <span className="flex flex-col">
          <span className="font-display text-lg leading-tight text-ink">RestauManager</span>
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-terracotta">
            Service simplifié
          </span>
        </span>
      )}
    </span>
  );
}

export function AppShell({
  children,
  primaryAction,
}: {
  children: ReactNode;
  primaryAction?: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-surface px-4 py-5 transition-[width] duration-200 lg:flex ${
          collapsed ? "w-20" : "w-72"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <Link href="/tableau-de-bord" aria-label="RestauManager, retour à l'accueil">
            <BrandMark compact={collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-ink-soft transition-colors hover:bg-sage-pale hover:text-forest"
            aria-label={collapsed ? "Déployer la navigation" : "Réduire la navigation"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ArrowRightIcon className="h-5 w-5" /> : <ChevronLeftIcon className="h-5 w-5" />}
          </button>
        </div>

        <div
          className={`mt-6 rounded-card border border-border bg-canvas px-3 py-3 ${collapsed ? "text-center" : ""}`}
        >
          <p className={`text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-soft ${collapsed ? "sr-only" : ""}`}>
            Établissement actif
          </p>
          <p className={`mt-1 text-sm font-semibold text-ink ${collapsed ? "sr-only" : ""}`}>
            Mon établissement
          </p>
          {collapsed ? <HomeIcon className="mx-auto h-5 w-5 text-forest" /> : null}
        </div>

        <nav className="mt-6 flex-1 space-y-1.5" aria-label="Navigation principale">
          {navItems.map((item) => (
            <SidebarNavItem
              key={item.label}
              item={item}
              active={pathname === item.href}
              compact={collapsed}
            />
          ))}
        </nav>

        <div className={`mt-4 border-t border-border pt-4 ${collapsed ? "text-center" : ""}`}>
          <p className={`text-xs text-ink-soft ${collapsed ? "sr-only" : ""}`}>
            Aperçu local · aucune donnée envoyée
          </p>
          {collapsed ? <UserIcon className="mx-auto mt-2 h-5 w-5 text-forest" /> : null}
        </div>
      </aside>

      <div className={collapsed ? "lg:pl-20" : "lg:pl-72"}>
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="lg:hidden">
            <BrandMark compact />
          </div>

          <form
            role="search"
            className="hidden min-h-11 flex-1 items-center gap-2 rounded-pill border border-border bg-canvas px-4 md:flex"
            onSubmit={(event) => event.preventDefault()}
          >
            <SearchIcon className="h-4 w-4 text-ink-soft" />
            <input
              type="search"
              aria-label="Rechercher"
              placeholder="Rechercher une commande, un client…"
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/80"
            />
          </form>

          <div className="ml-auto flex items-center gap-2">
            <ConnectionStatus />
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-surface text-ink-soft transition-colors hover:bg-sage-pale hover:text-forest"
              aria-label="Notifications"
              title="Notifications à venir"
            >
              <BellIcon className="h-5 w-5" />
            </button>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta text-sm font-bold text-white">
              RM
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pb-32 pt-5 sm:px-6 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>

      {primaryAction ? (
        <div className="fixed bottom-24 right-4 z-40 lg:hidden">{primaryAction}</div>
      ) : null}

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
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
                return (
                  <span
                    key={item.label}
                    className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-surface px-1 text-[0.68rem] font-semibold text-ink-soft opacity-60"
                    aria-disabled="true"
                    title="Disponible dans un prochain lot"
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </span>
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
              active={pathname === item.href}
              onNavigate={() => setMoreOpen(false)}
            />
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen((value) => !value)}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[0.68rem] font-semibold ${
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
