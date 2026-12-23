"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  Clock3,
  Expand,
  PencilLine,
  XCircle,
} from "lucide-react";
import { PhotoLightbox } from "@/components/ui/PhotoLightbox";
import { ButtonLink, PrimaryButton } from "@/components/ui/PrimaryButton";
import {
  RESERVATION_DELIVERY_WINDOWS,
  RESERVATION_INVERTER_OPTIONS,
  type ReservationBatteryConfig,
  type ReservationKind,
} from "@/lib/reservations/config";
import {
  clearReserveHandoff,
  readReserveHandoff,
  type ReserveHandoff,
} from "@/lib/reservations/handoff";

type ReserveCheckoutProps = {
  battery: ReservationBatteryConfig;
  estimateHref: string;
  slotsLeft: number | null;
  totalSlots: number;
};

type HandoffState =
  | { status: "loading" }
  | { status: "missing" }
  | { handoff: ReserveHandoff; status: "ready" };

type SubmitState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "failed" }
  | { kind: ReservationKind; status: "saved" };

const inputClasses =
  "min-h-12 w-full rounded-card border border-border bg-background px-4 py-3 text-base text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/40";

function formatWhatsApp(digits: string) {
  return digits.length === 10
    ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
    : digits;
}

function BatteryGallery({ battery }: { battery: ReservationBatteryConfig }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const images = battery.images ?? [];
  const active = images[activeIndex];

  if (!active) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-card border border-border bg-background">
        <BatteryCharging aria-hidden="true" className="size-16 text-accent" />
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <button
        aria-label={`${active.alt}. Tap to view all photos full screen`}
        className="relative aspect-[4/3] cursor-zoom-in overflow-hidden rounded-card border border-border bg-background outline-none focus-visible:ring-2 focus-visible:ring-accent"
        onClick={() => setIsLightboxOpen(true)}
        type="button"
      >
        <Image
          alt=""
          className="object-cover"
          fill
          priority={activeIndex === 0}
          sizes="(min-width: 1024px) 560px, 100vw"
          src={active.src}
        />
        <span className="absolute left-3 top-3 rounded-full bg-background/85 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur">
          Our real battery, not a stock photo
        </span>
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-background/75 px-3 py-1.5 text-xs font-semibold text-foreground backdrop-blur"
        >
          <Expand className="size-3.5" />
          Tap to view
        </span>
      </button>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {images.map((image, index) => (
            <button
              aria-label={`Show photo ${index + 1}: ${image.alt}`}
              aria-pressed={index === activeIndex}
              className={`relative aspect-[4/3] overflow-hidden rounded-card border bg-background outline-none transition focus-visible:ring-2 focus-visible:ring-accent ${
                index === activeIndex
                  ? "border-accent"
                  : "border-border opacity-70 hover:opacity-100"
              }`}
              key={image.src}
              onClick={() => setActiveIndex(index)}
              type="button"
            >
              <Image alt="" className="object-cover" fill sizes="180px" src={image.src} />
            </button>
          ))}
        </div>
      )}

      {isLightboxOpen && (
        <PhotoLightbox
          images={images}
          onClose={() => setIsLightboxOpen(false)}
          startIndex={activeIndex}
        />
      )}
    </div>
  );
}

function SummaryRow({
  isWide = false,
  label,
  value,
}: {
  isWide?: boolean;
  label: string;
  value: string;
}) {
  return (
    <div
      className={`grid content-start gap-0.5 rounded-card border border-border/70 bg-background/55 px-3 py-2 ${
        isWide ? "col-span-2" : ""
      }`}
    >
      <dt className="text-xs font-semibold uppercase text-secondary">{label}</dt>
      <dd className="break-words text-sm leading-6 text-foreground">{value}</dd>
    </div>
  );
}

export function ReserveCheckout({
  battery,
  estimateHref,
  slotsLeft,
  totalSlots,
}: ReserveCheckoutProps) {
  const [handoffState, setHandoffState] = useState<HandoffState>({
    status: "loading",
  });
  const [deliveryWindow, setDeliveryWindow] = useState("");
  const [existingInverter, setExistingInverter] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>({ status: "idle" });

  useEffect(() => {
    // Read once after mount: sessionStorage only exists in the browser.
    const handoff = readReserveHandoff();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHandoffState(handoff ? { handoff, status: "ready" } : { status: "missing" });
  }, []);

  const isOpen = battery.status === "open";
  const roundIsFull = slotsLeft === 0;
  const isReservation = isOpen && !roundIsFull;
  const missing = {
    consent: !consent,
    deliveryWindow: isReservation && !deliveryWindow,
    existingInverter: !existingInverter,
  };
  const hasMissing = Object.values(missing).some(Boolean);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (handoffState.status !== "ready") {
      return;
    }

    if (hasMissing) {
      setShowErrors(true);
      return;
    }

    const { handoff } = handoffState;
    setSubmitState({ status: "saving" });

    try {
      const response = await fetch("/api/reservations", {
        body: JSON.stringify({
          ...handoff.tracking,
          backupNeeded: handoff.backupNeeded,
          battery: battery.id,
          consent,
          deliveryWindow: isReservation ? deliveryWindow : null,
          existingInverter,
          installPreference: handoff.installPreference,
          loads: handoff.loads,
          name: handoff.name,
          neededBy: handoff.neededBy,
          parish: handoff.parish,
          website,
          whatsapp: handoff.whatsapp,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const result = (await response.json().catch(() => null)) as {
        kind?: ReservationKind;
        ok?: boolean;
      } | null;

      if (!response.ok || !result?.ok) {
        setSubmitState({ status: "failed" });
        return;
      }

      clearReserveHandoff();
      setSubmitState({
        kind: result.kind === "waitlist" ? "waitlist" : "reservation",
        status: "saved",
      });
    } catch {
      setSubmitState({ status: "failed" });
    }
  }

  function fieldError(isMissing: boolean, message: string) {
    return showErrors && isMissing ? (
      <p className="text-sm font-semibold text-red-300">{message}</p>
    ) : null;
  }

  return (
    <div className="grid gap-8">
      <article className="motion-fade-up grid gap-6 rounded-card border border-accent/60 bg-accent-soft/20 p-5 shadow-glow sm:p-7 lg:grid-cols-2 lg:items-start">
        <BatteryGallery battery={battery} />

        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {battery.badge && (
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-background">
                {battery.badge}
              </span>
            )}
            <span className="rounded-full border border-growth/50 bg-growth/10 px-3 py-1 text-xs font-semibold text-foreground">
              <span aria-hidden="true">{"\u{1F1EF}\u{1F1F2}"}</span> Built in
              Jamaica
            </span>
            {!isOpen && (
              <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-secondary">
                Coming soon
              </span>
            )}
          </div>

          <h1 className="text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
            {battery.name}
          </h1>
          <p className="text-base leading-7 text-muted">{battery.summary}</p>

          {battery.priceLabel && (
            <p className="text-4xl font-semibold text-accent">{battery.priceLabel}</p>
          )}

          <ul className="grid gap-2 sm:grid-cols-2">
            {battery.specs.map((spec) => (
              <li className="flex items-start gap-2 text-sm leading-6 text-foreground" key={spec}>
                <CheckCircle2 aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent" />
                {spec}
              </li>
            ))}
          </ul>

          {battery.goodFor && (
            <div className="grid gap-2">
              <p className="text-sm font-semibold text-foreground">Keeps these on</p>
              <ul className="flex flex-wrap gap-2">
                {battery.goodFor.map((appliance) => (
                  <li
                    className="rounded-full border border-border bg-surface-soft px-2.5 py-1 text-xs font-semibold text-foreground"
                    key={appliance}
                  >
                    {appliance}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {battery.notFor && (
            <p className="flex items-start gap-2 text-sm leading-6 text-secondary">
              <XCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
              Not for: {battery.notFor}
            </p>
          )}

          {isOpen && slotsLeft !== null && (
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Clock3 aria-hidden="true" className="size-4 text-accent" />
              {roundIsFull
                ? "This round is full. Join the list for the next one."
                : `${slotsLeft} of ${totalSlots} build slots left this round`}
            </p>
          )}

          {battery.paymentNote && (
            <p className="text-sm leading-6 text-secondary">{battery.paymentNote}</p>
          )}

          {handoffState.status === "ready" && submitState.status !== "saved" && (
            <ButtonLink className="gap-2" href="#reserve">
              {isReservation ? "Reserve this battery" : "Join the list"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
          )}
        </div>
      </article>

      <section
        aria-live="polite"
        className="scroll-mt-24 rounded-card border border-border bg-surface p-6 sm:p-8"
        id="reserve"
      >
        {handoffState.status === "loading" && (
          <p className="text-sm text-secondary">Loading…</p>
        )}

        {handoffState.status === "missing" && (
          <div className="grid gap-5">
            <div className="grid gap-2">
              <h2 className="text-2xl font-semibold text-foreground">
                {isOpen ? "Reserve it in 2 minutes" : "Join the list in 2 minutes"}
              </h2>
              <p className="text-base leading-7 text-muted">
                First, a quick check of what you want to keep on, so we know
                this battery is right for your home. Then you reserve with one
                tap. Nothing to pay today.
              </p>
            </div>
            <ButtonLink className="w-full gap-2 sm:w-fit" href={estimateHref}>
              Start the 2-minute check
              <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
          </div>
        )}

        {handoffState.status === "ready" && submitState.status === "saved" && (
          <div className="grid gap-3">
            <CheckCircle2 aria-hidden="true" className="size-8 text-accent" />
            <h2 className="text-2xl font-semibold text-foreground">
              Got it, {handoffState.handoff.name}.
            </h2>
            <p className="text-base leading-7 text-muted">
              {submitState.kind === "reservation"
                ? "Your reservation request is in. Daniel from Lumosyn will message you on WhatsApp within 48 hours to talk it through. Nothing to pay until your build starts."
                : `You're on the list for the ${battery.name}. We'll message you on WhatsApp when it's ready.`}
            </p>
          </div>
        )}

        {handoffState.status === "ready" && submitState.status !== "saved" && (
          <form className="grid gap-6" noValidate onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <h2 className="text-2xl font-semibold text-foreground">
                {isReservation
                  ? `Reserve your battery, ${handoffState.handoff.name}`
                  : `Join the list, ${handoffState.handoff.name}`}
              </h2>
              <p className="text-sm leading-6 text-secondary">
                We&apos;ve kept your answers from the check. Two quick questions
                and you&apos;re done.
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-2">
              <SummaryRow isWide label="Name" value={handoffState.handoff.name} />
              <SummaryRow
                label="WhatsApp"
                value={formatWhatsApp(handoffState.handoff.whatsapp)}
              />
              <SummaryRow label="Parish" value={handoffState.handoff.parish} />
              <SummaryRow label="For how long" value={handoffState.handoff.backupNeeded} />
              <SummaryRow
                label="Installation"
                value={handoffState.handoff.installPreference}
              />
              <SummaryRow isWide label="Keep on" value={handoffState.handoff.loads} />
            </dl>

            <a
              className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline"
              href={estimateHref}
            >
              <PencilLine aria-hidden="true" className="size-4" />
              Change my answers
            </a>

            <div className="grid gap-5 sm:grid-cols-2">
              {isReservation && (
                <div className="grid gap-2">
                  <label className="text-sm font-semibold text-foreground" htmlFor="reserve-window">
                    Preferred delivery window
                  </label>
                  <select
                    className={inputClasses}
                    id="reserve-window"
                    onChange={(event) => setDeliveryWindow(event.target.value)}
                    value={deliveryWindow}
                  >
                    <option value="">Choose a window</option>
                    {RESERVATION_DELIVERY_WINDOWS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {fieldError(missing.deliveryWindow, "Choose a window.")}
                </div>
              )}

              <div className="grid gap-2">
                <label className="text-sm font-semibold text-foreground" htmlFor="reserve-inverter">
                  Do you already have an inverter?
                </label>
                <select
                  className={inputClasses}
                  id="reserve-inverter"
                  onChange={(event) => setExistingInverter(event.target.value)}
                  value={existingInverter}
                >
                  <option value="">Choose one</option>
                  {RESERVATION_INVERTER_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {fieldError(missing.existingInverter, "Choose one.")}
              </div>
            </div>

            {/* Honeypot: hidden from people and screen readers. */}
            <div aria-hidden="true" className="hidden">
              <label htmlFor="reserve-website">Website</label>
              <input
                autoComplete="off"
                id="reserve-website"
                onChange={(event) => setWebsite(event.target.value)}
                tabIndex={-1}
                type="text"
                value={website}
              />
            </div>

            <div className="grid gap-2">
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-muted">
                <input
                  checked={consent}
                  className="mt-1 size-5 shrink-0 accent-accent"
                  onChange={(event) => setConsent(event.target.checked)}
                  type="checkbox"
                />
                Lumosyn can contact me on WhatsApp about this{" "}
                {isReservation ? "reservation" : "battery"}.
              </label>
              {fieldError(missing.consent, "Tick this so we can reach you.")}
            </div>

            {submitState.status === "failed" && (
              <p className="text-sm font-semibold text-red-300">
                We couldn&apos;t save that right now. Please try again in a moment.
              </p>
            )}

            <PrimaryButton
              className="gap-2"
              disabled={submitState.status === "saving"}
              type="submit"
            >
              <BatteryCharging aria-hidden="true" size={18} strokeWidth={2.4} />
              {submitState.status === "saving"
                ? "Sending…"
                : isReservation
                  ? "Reserve my battery"
                  : "Join the list"}
            </PrimaryButton>
          </form>
        )}
      </section>
    </div>
  );
}
