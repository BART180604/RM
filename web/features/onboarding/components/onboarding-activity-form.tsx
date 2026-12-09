"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertIcon, CheckIcon } from "@/shared/components/icons";
import { Button } from "@/shared/components/ui";
import { useLocalOnboarding } from "../hooks/use-local-onboarding";
import { saveOnboarding } from "../services/local-onboarding";
import {
  channelDescriptions,
  channelLabels,
  hasErrors,
  nextStepHref,
  validateActivity,
} from "../services/onboarding-rules";
import type { OnboardingChannel } from "../types/onboarding.types";

const channelOrder: OnboardingChannel[] = ["sur-place", "a-emporter", "livraison", "precommande"];

export function OnboardingActivityForm() {
  const router = useRouter();
  const onboarding = useLocalOnboarding();
  const hydrated = useRef(false);
  const [channels, setChannels] = useState<OnboardingChannel[]>([]);
  const [tableService, setTableService] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"channels" | "tableService", string>>>({});

  useEffect(() => {
    if (hydrated.current) {
      return;
    }
    hydrated.current = true;
    setChannels(onboarding.channels);
    setTableService(onboarding.tableService);
  }, [onboarding.channels, onboarding.tableService]);

  function toggleChannel(channel: OnboardingChannel) {
    setChannels((current) => {
      const next = current.includes(channel)
        ? current.filter((entry) => entry !== channel)
        : [...current, channel];
      if (!next.includes("sur-place")) {
        setTableService(false);
      }
      return next;
    });
    setErrors((current) => ({ ...current, channels: undefined, tableService: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const state = { ...onboarding, channels, tableService };
    const nextErrors = {
      channels: validateActivity(state).channels,
      tableService: validateActivity(state).tableService,
    };
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      return;
    }
    saveOnboarding({ channels, tableService });
    router.push(nextStepHref(3));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset>
        <legend className="text-sm font-semibold text-ink">Comment vos clients sont-ils servis ?</legend>
        <p className="mt-1 text-sm text-ink-soft">
          Plusieurs choix sont possibles. Les écrans s&apos;adaptent ensuite à ces canaux.
        </p>
        <div className="mt-3 space-y-3">
          {channelOrder.map((channel) => {
            const checked = channels.includes(channel);
            return (
              <label
                key={channel}
                className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors duration-quick focus-within:outline focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus ${
                  checked
                    ? "border-forest bg-sage-pale"
                    : "border-border bg-surface hover:bg-surface-muted"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleChannel(channel)}
                  className="sr-only"
                />
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border border-ink/30 bg-surface">
                  {checked ? <CheckIcon className="h-4 w-4 text-forest-text" /> : null}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-bold text-ink">{channelLabels[channel]}</span>
                  <span className="mt-1 block text-xs leading-5 text-ink-soft">
                    {channelDescriptions[channel]}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.channels ? (
          <p className="mt-2 text-sm font-medium text-danger" role="alert">
            {errors.channels}
          </p>
        ) : null}
      </fieldset>

      <label
        className={`flex items-start gap-3 rounded-card border p-4 ${
          channels.includes("sur-place")
            ? "border-border bg-surface"
            : "cursor-not-allowed border-border bg-surface-muted opacity-70"
        }`}
      >
        <input
          type="checkbox"
          checked={tableService}
          disabled={!channels.includes("sur-place")}
          onChange={(event) => {
            setTableService(event.target.checked);
            setErrors((current) => ({ ...current, tableService: undefined }));
          }}
          className="mt-0.5 h-4 w-4"
        />
        <span>
          <span className="block text-sm font-bold text-ink">Service à table</span>
          <span className="mt-1 block text-xs leading-5 text-ink-soft">
            Les clients s&apos;installent et sont servis à table. Le plan de salle reste facultatif.
          </span>
        </span>
      </label>
      {errors.tableService ? (
        <p className="flex items-start gap-2 text-sm font-medium text-danger" role="alert">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {errors.tableService}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button type="submit" size="lg" fullWidth>
          Continuer
        </Button>
        <Link
          href="/onboarding/etablissement"
          className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border px-5 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted"
        >
          Retour
        </Link>
      </div>
    </form>
  );
}
