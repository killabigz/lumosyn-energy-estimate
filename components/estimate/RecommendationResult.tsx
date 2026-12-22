"use client";

import { useEffect, useState, type Ref } from "react";
import {
  ArrowRight,
  Battery,
  CheckCircle2,
  Clock3,
  Heart,
  Sun,
  Zap,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/PrimaryButton";
import type { Recommendation } from "@/lib/recommendation";
import {
  getBatteryIdForRecommendation,
  getReservationBattery,
} from "@/lib/reservations/config";

export type EstimateSaveStatus = "idle" | "saving" | "saved" | "failed";

type RecommendationResultProps = {
  appliances: string[];
  headingRef?: Ref<HTMLHeadingElement>;
  name: string;
  otherAppliance: string;
  recommendation: Recommendation;
  runtime: string;
  saveStatus: EstimateSaveStatus;
};

type RecommendationCard = {
  icon: typeof Zap;
  label: string;
  value: string;
};

function formatGoodForLabel(appliance: string, otherAppliance: string) {
  return appliance === "Other" && otherAppliance.trim()
    ? otherAppliance.trim()
    : appliance;
}

function buildGoodForList(
  appliances: string[],
  otherAppliance: string,
  fallbackGoodFor: readonly string[],
) {
  const selectedAppliances = appliances.map((appliance) =>
    formatGoodForLabel(appliance, otherAppliance),
  );

  return selectedAppliances.length > 0 ? selectedAppliances : fallbackGoodFor;
}

export function RecommendationResult({
  appliances,
  headingRef,
  name,
  otherAppliance,
  recommendation,
  runtime,
  saveStatus,
}: RecommendationResultProps) {
  const [isDone, setIsDone] = useState(false);
  const [showSoftReminder, setShowSoftReminder] = useState(false);
  const firstName = name.trim();
  const goodForList = buildGoodForList(
    appliances,
    otherAppliance,
    recommendation.goodFor,
  );
  const mergedCautionNote = recommendation.cautionNote?.startsWith(
    "Custom appliance included",
  )
    ? undefined
    : recommendation.cautionNote;
  const whyText = mergedCautionNote
    ? `${recommendation.whyThisFits} ${mergedCautionNote}`
    : recommendation.whyThisFits;
  const reserveBattery = getReservationBattery(
    getBatteryIdForRecommendation(recommendation.recommendationId),
  );
  const reserveIsOpen = reserveBattery?.status === "open";
  const reserveHref = `/reserve?battery=${reserveBattery?.id ?? "24v"}&source=estimate`;
  const starterCards: RecommendationCard[] = [
    {
      icon: Zap,
      label: "Inverter",
      value: recommendation.inverterLabel,
    },
    {
      icon: Battery,
      label: "Battery",
      value: recommendation.batteryLabel,
    },
    {
      icon: Sun,
      label: "Solar",
      value: recommendation.solarPanelLabel,
    },
    {
      icon: Clock3,
      label: "Backup",
      value: runtime || recommendation.backupLabel,
    },
  ];

  useEffect(() => {
    const reminderTimer = window.setTimeout(() => {
      setShowSoftReminder(true);
    }, 8000);

    return () => window.clearTimeout(reminderTimer);
  }, []);

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <p className="text-sm font-semibold text-accent">
          Recommendation result
        </p>
        <h1
          className="text-2xl font-semibold leading-tight tracking-normal text-foreground outline-none sm:text-4xl"
          id="estimate-heading"
          ref={headingRef}
          tabIndex={-1}
        >
          Hi {firstName} <span aria-hidden="true">{"\u{1F44B}"}</span>
        </h1>
        <p className="text-lg font-semibold leading-7 text-foreground">
          Here&apos;s your practical starting point.
        </p>
        <h2 className="text-4xl font-semibold leading-tight tracking-normal text-accent sm:text-5xl">
          {recommendation.recommendationTitle}
        </h2>
        {saveStatus === "failed" && (
          <p
            aria-live="polite"
            className="text-sm font-semibold text-secondary"
          >
            Your estimate is showing, but we could not save it right now.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {starterCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              className="grid min-h-28 content-between gap-3 rounded-card border border-border bg-background/70 p-4"
              key={card.label}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-secondary">
                <Icon aria-hidden="true" className="size-4 text-accent" />
                <span>{card.label}</span>
              </div>
              <p className="text-lg font-semibold leading-snug text-foreground">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      <section className="grid gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 aria-hidden="true" className="size-5 text-accent" />
          <h3 className="text-lg font-semibold text-foreground">
            Why we recommended this
          </h3>
        </div>
        <p className="text-base leading-6 text-muted">{whyText}</p>
      </section>

      {goodForList.length > 0 && (
        <section className="grid gap-2">
          <h3 className="text-base font-semibold text-foreground">Good for:</h3>
          <ul className="flex flex-wrap gap-2">
            {goodForList.map((appliance) => (
              <li
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-soft px-2.5 py-1 text-xs font-semibold text-foreground"
                key={appliance}
              >
                <CheckCircle2 aria-hidden="true" className="size-3 text-accent" />
                {appliance}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-3 rounded-card border border-accent/40 bg-accent-soft/40 p-4">
        <div className="grid gap-1">
          <h3 className="text-base font-semibold text-foreground">
            {reserveIsOpen
              ? "Want this battery?"
              : "This battery is coming soon."}
          </h3>
          <p className="text-sm leading-6 text-muted">
            {reserveIsOpen
              ? "Your answers carry over, so it's one tap. Nothing to pay today. We talk on WhatsApp first."
              : "Your answers carry over. Join the list and we'll message you on WhatsApp when it's ready."}
          </p>
        </div>
        <ButtonLink className="min-h-11 gap-2 px-4 py-2.5 text-sm" href={reserveHref}>
          {reserveIsOpen ? "Reserve this battery" : "Join the list"}
          <ArrowRight aria-hidden="true" className="size-4" />
        </ButtonLink>
      </section>

      <div className="grid gap-1 border-t border-border pt-3">
        <p className="text-sm font-semibold leading-6 text-foreground">
          <span aria-hidden="true">{"\u{1F4F8}"}</span> Screenshot this
          recommendation so you can find it later.
        </p>
        {showSoftReminder && (
          <p aria-live="polite" className="text-xs leading-5 text-secondary">
            Still here? Screenshot this recommendation so you can keep it.
          </p>
        )}
      </div>

      {isDone ? (
        <div
          aria-live="polite"
          className="grid gap-2 rounded-card border border-growth/40 bg-surface-soft p-4"
        >
          <div className="flex items-center gap-2">
            <Heart aria-hidden="true" className="size-5 text-accent" />
            <h3 className="text-lg font-semibold text-foreground">
              You&apos;re all set.
            </h3>
          </div>
          <p className="text-base leading-7 text-muted">
            Your recommendation is still here.
          </p>
          <p className="text-base leading-7 text-muted">
            Take a screenshot if you want to keep it for later.
          </p>
          <p className="text-base leading-7 text-muted">
            You can close this page whenever you&apos;re ready.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 rounded-card border border-growth/40 bg-surface-soft p-4">
          <div className="grid gap-2">
            <h3 className="text-base font-semibold text-foreground">
              <span aria-hidden="true">{"\u{1F49B}"}</span> Thanks for using
              Lumosyn.
            </h3>
            <p className="text-sm leading-6 text-muted">
              We hope this gave you a clearer idea of your next energy step.
            </p>
          </div>
          <p className="text-sm leading-6 text-secondary">
            This is a starting estimate. Final equipment may change after
            reviewing your home and appliances.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              className="inline-flex min-h-11 w-full items-center justify-center rounded-large border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground outline-none transition hover:border-accent/60 hover:bg-background focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              onClick={() => setIsDone(true)}
              type="button"
            >
              I&apos;m Done
            </button>
            <ButtonLink
              className="min-h-11 gap-2 px-4 py-2.5 text-sm"
              href="/why-lumosyn-exists"
            >
              Continue
              <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}
