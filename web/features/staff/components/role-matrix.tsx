"use client";

import Link from "next/link";
import { Fragment } from "react";
import { can, permissionGroups, permissionLabels, roleLabel, staffRoles } from "@/features/staff/services/staff-rules";
import { ArrowRightIcon, CheckIcon, KeyIcon, XIcon } from "@/shared/components/icons";
import { LedgerField, LedgerSection, SignalStrip } from "@/shared/components/ui";

function PermissionMark({ allowed, label }: { allowed: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
      {allowed ? (
        <CheckIcon className="h-4 w-4 text-success" />
      ) : (
        <XIcon className="h-4 w-4 text-danger" />
      )}
      {label}
    </span>
  );
}

export function RoleMatrix() {
  const critical = ["catalog.price.write", "payments.refund", "team.roles.write"] as const;

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Rôles et droits · TEAM-04</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Les droits se lisent. La sécurité s&apos;applique dans la version en ligne.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Cette matrice sert à comprendre, pas à accorder. Un rôle affiché ici ne donne aucun
            accès réel tant que la version en ligne ne l&apos;a pas vérifié.
          </p>
        </div>
        <Link
          href="/equipe"
          className="page-reveal__item inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "260ms" }}
        >
          Retour à l&apos;équipe
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Matrice"
          title="Ce que chaque rôle peut faire"
          description="Oui et Non sont écrits en toutes lettres : la couleur n'est jamais la seule information."
        >
          <div className="hidden overflow-x-auto border border-ink lg:block">
            <table className="w-full min-w-[54rem] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-ink">
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Action</th>
                  {staffRoles.map((role) => (
                    <th key={role} className="px-4 py-3 text-center text-sm font-semibold text-ink">
                      {roleLabel(role)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {permissionGroups.map((group) => (
                  <Fragment key={group.label}>
                    <tr className="border-b border-border/70 bg-inset">
                      <th colSpan={staffRoles.length + 1} className="px-4 py-2 text-left">
                        <span className="eyebrow text-brand">{group.label}</span>
                      </th>
                    </tr>
                    {group.permissions.map((permission) => (
                      <tr key={permission} className="border-b border-border/70 last:border-b-0">
                        <th className="px-4 py-3 text-sm font-medium text-ink">
                          {permissionLabels[permission]}
                        </th>
                        {staffRoles.map((role) => (
                          <td key={role} className="px-4 py-3 text-center">
                            <PermissionMark
                              allowed={can(role, permission)}
                              label={can(role, permission) ? "Oui" : "Non"}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-8 lg:hidden">
            {staffRoles.map((role, index) => (
              <article key={role} className="border-t-2 border-ink pt-4">
                <div className="flex items-baseline gap-4">
                  <p className="font-display text-4xl leading-none text-brand tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="font-display text-2xl text-ink">{roleLabel(role)}</h3>
                </div>
                <div className="mt-4 grid gap-2">
                  {Object.entries(permissionLabels).map(([permission]) => {
                    const allowed = can(role, permission as keyof typeof permissionLabels);
                    if (!allowed) {
                      return null;
                    }
                    return (
                      <p key={permission} className="text-sm text-ink-soft">
                        <PermissionMark allowed label="Autorisé" />
                      </p>
                    );
                  })}
                </div>
                <p className="eyebrow mt-4 text-ink-soft">
                  {Object.keys(permissionLabels).length -
                    Object.keys(permissionLabels).filter((permission) =>
                      can(role, permission as keyof typeof permissionLabels),
                    ).length}{" "}
                  actions refusées
                </p>
              </article>
            ))}
          </div>
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Gardes-fous" title="Trois actions sensibles">
            <dl>
              {critical.map((permission) => (
                <LedgerField
                  key={permission}
                  label={permissionLabels[permission]}
                  value={permission === "catalog.price.write" ? "Propriétaire" : "Propriétaire, gestionnaire"}
                  detail="À revérifier dans la version en ligne avant toute exécution."
                />
              ))}
            </dl>
          </LedgerSection>

          <LedgerSection index="03" eyebrow="Méthode" title="Lire cette matrice">
            <div className="space-y-3 text-sm text-ink-soft">
              <p className="flex gap-3">
                <KeyIcon className="mt-0.5 h-5 w-5 text-brand" />
                Un rôle décrit un usage, pas une personne.
              </p>
              <p className="flex gap-3">
                <CheckIcon className="mt-0.5 h-5 w-5 text-success" />
                « Oui » signifie que l&apos;action est cohérente avec le rôle.
              </p>
              <p className="flex gap-3">
                <XIcon className="mt-0.5 h-5 w-5 text-danger" />
                « Non » signifie que l&apos;action doit être refusée même si le bouton est visible.
              </p>
            </div>
          </LedgerSection>

          <SignalStrip label="Rôle non vérifié" tone="warning">
            La version en ligne reste la source de vérité : cette page n&apos;accorde, ne retire et ne
            remplace aucun droit réel.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
