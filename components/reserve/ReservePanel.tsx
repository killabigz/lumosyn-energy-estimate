"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  Clock3,
  XCircle,
} from "lucide-react";
import { ButtonLink, PrimaryButton } from "@/components/ui/PrimaryButton";
import type { TrackingContext } from "@/lib/analytics/utm";
import {
  RESERVATION_BACKUP_OPTIONS,
  RESERVATION_BATTERIES,
  RESERVATION_DELIVERY_WINDOWS,
  RESERVATION_INSTALL_OPTIONS,
  RESERVATION_INVERTER_OPTIONS,
  RESERVATION_LOADS_MAX_LENGTH,
  RESERVATION_NAME_MAX_LENGTH,
  RESERVATION_PARISHES,
  RESERVATION_TIMING_OPTIONS,
  getReservationBattery,
  type ReservationBatteryConfig,
  type ReservationBatteryId,
  type ReservationKind,
} from "@/lib/reservations/config";

type ReservePanelProps = {
  initialBattery: ReservationBatteryId;
  slotsLeft: number | null;
  totalSlots: number;
  trackingContext: TrackingContext;
};

type SubmitState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "failed" }
  | { kind: ReservationKind; name: string; status: "saved" };

const inputClasses =
  "min-h-12 w-full rounded-card border border-border bg-background px-4 py-3 text-base text-foreground outline-none transition placeholder:text-secondary focus:border-accent focus:ring-2 focus:ring-accent/40";

const labelClasses = "text-sm font-semibold text-foreground";

function formatWhatsAppInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  const local =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  if (local.length <= 3) {
    return local;
  }

  if (local.length <= 6) {
    return `${local.slice(0, 3)}-${local.slice(3)}`;
  }

  return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6, 10)}`;
}

function isValidJamaicanWhatsApp(value: string) {
  const digits = value.replace(/\D/g, "");
  const local =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  return /^876\d{7}$/.test(local);
}

function BatteryGallery({ battery }: { battery: ReservationBatteryConfig }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const images = battery.images ?? [];
  const active = images[activeIndex];

  if (!active) {
    return null;
  }

  return (
    <div className="grid gap-3">
      <div className="relative aspect-[2/1] overflow-hidden rounded-card border border-border bg-background">
        <Image
          alt={active.alt}
          className="object-contain"
          fill
          priority={activeIndex === 0}
          sizes="(min-width: 1024px) 560px, 100vw"
          src={active.src}
        />
        <span className="absolute left-3 top-3 rounded-full bg-background/85 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur">
          Our real battery, not a stock photo
        </span>
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-3 gap-3">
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
              <Image
                alt=""
                className="object-cover"
                fill
                sizes="180px"
                src={image.src}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ReservePanel({
  initialBattery,
  slotsLeft,
  totalSlots,
  trackingContext,
}: ReservePanelProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [battery, setBattery] = useState<ReservationBatteryId>(initialBattery);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [parish, setParish] = useState("");
  const [loads, setLoads] = useState("");
  const [backupNeeded, setBackupNeeded] = useState("");
  const [existingInverter, setExistingInverter] = useState("");
  const [installPreference, setInstallPreference] = useState("");
  const [neededBy, setNeededBy] = useState("");
  const [deliveryWindow, setDeliveryWindow] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>({
    status: "idle",
  });

  const selected = getReservationBattery(battery) ?? RESERVATION_BATTERIES[0];
  const featured = RESERVATION_BATTERIES.find((item) => item.status === "open");
  const others = RESERVATION_BATTERIES.filter((item) => item.id !== featured?.id);
  const roundIsFull = slotsLeft === 0;
  const isOpenReservation = selected.status === "open" && !roundIsFull;
  const whatsappIsValid = isValidJamaicanWhatsApp(whatsapp);

  const missing = {
    backupNeeded: !backupNeeded,
    consent: !consent,
    deliveryWindow: isOpenReservation && !deliveryWindow,
    existingInverter: !existingInverter,
    installPreference: !installPreference,
    loads: !loads.trim(),
    name: !name.trim(),
    neededBy: !neededBy,
    parish: !parish,
    whatsapp: !whatsappIsValid,
  };
  const hasMissing = Object.values(missing).some(Boolean);

  function chooseBattery(id: ReservationBatteryId) {
    setBattery(id);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (hasMissing) {
      setShowErrors(true);
      return;
    }

    setSubmitState({ status: "saving" });

    try {
      const response = await fetch("/api/reservations", {
        body: JSON.stringify({
          ...trackingContext,
          backupNeeded,
          battery,
          consent,
          deliveryWindow: isOpenReservation ? deliveryWindow : null,
          existingInverter,
          installPreference,
          loads,
          name,
          neededBy,
          parish,
          referrer: typeof document !== "undefined" ? document.referrer : null,
          website,
          whatsapp,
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

      setSubmitState({
        kind: result.kind === "waitlist" ? "waitlist" : "reservation",
        name: name.trim(),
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
    <div className="mt-10 grid gap-10">
      {featured && (
        <article
          className={`grid gap-6 rounded-card border p-5 sm:p-7 lg:grid-cols-2 lg:items-start ${
            battery === featured.id
              ? "border-accent bg-accent-soft/30 shadow-glow"
              : "border-border bg-surface"
          }`}
        >
          <BatteryGallery battery={featured} />

          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {featured.badge && (
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-background">
                  {featured.badge}
                </span>
              )}
              <span className="rounded-full border border-growth/50 bg-growth/10 px-3 py-1 text-xs font-semibold text-foreground">
                <span aria-hidden="true">{"\u{1F1EF}\u{1F1F2}"}</span> Built
                in Jamaica
              </span>
              <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-secondary">
                {roundIsFull ? "Round full" : "Open"}
              </span>
            </div>

            <h2 className="text-3xl font-semibold leading-tight text-foreground">
              {featured.name}
            </h2>
            <p className="text-base leading-7 text-muted">{featured.summary}</p>

            {featured.priceLabel && (
              <p className="text-4xl font-semibold text-accent">
                {featured.priceLabel}
              </p>
            )}

            <ul className="grid gap-2 sm:grid-cols-2">
              {featured.specs.map((spec) => (
                <li
                  className="flex items-start gap-2 text-sm leading-6 text-foreground"
                  key={spec}
                >
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-1 size-4 shrink-0 text-accent"
                  />
                  {spec}
                </li>
              ))}
            </ul>

            {featured.goodFor && (
              <div className="grid gap-2">
                <p className="text-sm font-semibold text-foreground">
                  Keeps these on
                </p>
                <ul className="flex flex-wrap gap-2">
                  {featured.goodFor.map((appliance) => (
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

            {featured.notFor && (
              <p className="flex items-start gap-2 text-sm leading-6 text-secondary">
                <XCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
                Not for: {featured.notFor}
              </p>
            )}

            {slotsLeft !== null && (
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Clock3 aria-hidden="true" className="size-4 text-accent" />
                {roundIsFull
                  ? "This round is full. Join the list for the next one."
                  : `${slotsLeft} of ${totalSlots} build slots left this round`}
              </p>
            )}

            {featured.paymentNote && (
              <p className="text-sm leading-6 text-secondary">
                {featured.paymentNote}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <PrimaryButton
                aria-pressed={battery === featured.id}
                className="w-full sm:w-full"
                onClick={() => chooseBattery(featured.id)}
              >
                {roundIsFull ? "Join the list" : "Reserve this battery"}
              </PrimaryButton>
              <ButtonLink
                className="w-full gap-2 sm:w-full"
                href="/estimate?source=reserve"
                variant="secondary"
              >
                Check what I need
                <ArrowRight aria-hidden="true" className="size-4" />
              </ButtonLink>
            </div>
          </div>
        </article>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {others.map((item) => (
          <article
            className={`grid content-start gap-3 rounded-card border p-5 ${
              battery === item.id
                ? "border-accent bg-accent-soft/30"
                : "border-border bg-surface"
            }`}
            key={item.id}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">
                {item.name}
              </h2>
              <span className="shrink-0 rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-secondary">
                Coming soon
              </span>
            </div>
            <p className="text-sm leading-6 text-muted">{item.summary}</p>
            <p className="text-sm leading-6 text-secondary">
              Not built or tested yet, so we don&apos;t take reservations for it.
              Join the list and we&apos;ll tell you first.
            </p>
            <PrimaryButton
              aria-pressed={battery === item.id}
              className="w-full sm:w-fit"
              onClick={() => chooseBattery(item.id)}
              variant="secondary"
            >
              Join the {item.id.toUpperCase()} list
            </PrimaryButton>
          </article>
        ))}
      </div>

      <form
        className="grid scroll-mt-24 gap-6 rounded-card border border-border bg-surface p-6 sm:p-8"
        noValidate
        onSubmit={handleSubmit}
        ref={formRef}
      >
        {submitState.status === "saved" ? (
          <div aria-live="polite" className="grid gap-3">
            <CheckCircle2 aria-hidden="true" className="size-8 text-accent" />
            <h2 className="text-2xl font-semibold text-foreground">
              Got it, {submitState.name}.
            </h2>
            <p className="text-base leading-7 text-muted">
              {submitState.kind === "reservation"
                ? "Your reservation request is in. Daniel from Lumosyn will message you on WhatsApp within 48 hours to talk it through. Nothing to pay until your build starts."
                : `You're on the list for the ${selected.name}. We'll message you on WhatsApp when it's ready.`}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-2">
              <h2 className="text-2xl font-semibold text-foreground">
                {isOpenReservation
                  ? `Reserve the ${selected.name}`
                  : `Join the list for the ${selected.name}`}
              </h2>
              <p className="text-sm leading-6 text-secondary">
                {isOpenReservation
                  ? "Nothing to pay today. We talk first to make sure it fits your home."
                  : "No payment and no commitment. We'll tell you when it's ready."}
              </p>
              <p className="text-sm leading-6 text-muted">
                Not sure what you need?{" "}
                <a
                  className="font-semibold text-accent underline-offset-4 hover:underline"
                  href="/estimate?source=reserve"
                >
                  Take the free 2-minute estimate first.
                </a>
              </p>
            </div>

            <fieldset className="grid gap-2">
              <legend className={labelClasses}>Battery</legend>
              <div className="flex flex-wrap gap-2">
                {RESERVATION_BATTERIES.map((item) => (
                  <label
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${
                      battery === item.id
                        ? "border-accent bg-accent text-background"
                        : "border-border bg-background text-foreground hover:border-accent/60"
                    }`}
                    key={item.id}
                  >
                    <input
                      checked={battery === item.id}
                      className="sr-only"
                      name="battery"
                      onChange={() => setBattery(item.id)}
                      type="radio"
                      value={item.id}
                    />
                    {item.id.toUpperCase()}
                    {item.status === "coming_soon" ? " (list)" : ""}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid gap-2">
                <label className={labelClasses} htmlFor="reserve-name">
                  Your name
                </label>
                <input
                  autoComplete="given-name"
                  className={inputClasses}
                  id="reserve-name"
                  maxLength={RESERVATION_NAME_MAX_LENGTH}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your name"
                  type="text"
                  value={name}
                />
                {fieldError(missing.name, "Add your name.")}
              </div>

              <div className="grid gap-2">
                <label className={labelClasses} htmlFor="reserve-whatsapp">
                  WhatsApp number
                </label>
                <input
                  autoComplete="tel"
                  className={inputClasses}
                  id="reserve-whatsapp"
                  inputMode="tel"
                  onChange={(event) =>
                    setWhatsapp(formatWhatsAppInput(event.target.value))
                  }
                  placeholder="876-123-4567"
                  type="tel"
                  value={whatsapp}
                />
                {fieldError(
                  missing.whatsapp,
                  "Add a Jamaican WhatsApp number starting with 876.",
                )}
              </div>

              <div className="grid gap-2">
                <label className={labelClasses} htmlFor="reserve-parish">
                  Parish
                </label>
                <select
                  className={inputClasses}
                  id="reserve-parish"
                  onChange={(event) => setParish(event.target.value)}
                  value={parish}
                >
                  <option value="">Choose your parish</option>
                  {RESERVATION_PARISHES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {fieldError(missing.parish, "Choose your parish.")}
              </div>

              <div className="grid gap-2">
                <label className={labelClasses} htmlFor="reserve-inverter">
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

            <div className="grid gap-2">
              <label className={labelClasses} htmlFor="reserve-install">
                Do you want us to install it?
              </label>
              <select
                className={inputClasses}
                id="reserve-install"
                onChange={(event) => setInstallPreference(event.target.value)}
                value={installPreference}
              >
                <option value="">Choose one</option>
                {RESERVATION_INSTALL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {installPreference === RESERVATION_INSTALL_OPTIONS[1] && (
                <p className="text-sm leading-6 text-secondary">
                  No problem. We&apos;ll walk you and your installer through the
                  connection.
                </p>
              )}
              {fieldError(missing.installPreference, "Choose one.")}
            </div>

            <div className="grid gap-2">
              <label className={labelClasses} htmlFor="reserve-loads">
                What do you want to keep on when the light goes?
              </label>
              <textarea
                className={`${inputClasses} min-h-24`}
                id="reserve-loads"
                maxLength={RESERVATION_LOADS_MAX_LENGTH}
                onChange={(event) => setLoads(event.target.value)}
                placeholder="For example: fridge, 4 lights, 2 fans, TV, router"
                value={loads}
              />
              {fieldError(missing.loads, "Tell us what you want to run.")}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid gap-2">
                <label className={labelClasses} htmlFor="reserve-backup">
                  How long do you need backup?
                </label>
                <select
                  className={inputClasses}
                  id="reserve-backup"
                  onChange={(event) => setBackupNeeded(event.target.value)}
                  value={backupNeeded}
                >
                  <option value="">Choose one</option>
                  {RESERVATION_BACKUP_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {fieldError(missing.backupNeeded, "Choose one.")}
              </div>

              <div className="grid gap-2">
                <label className={labelClasses} htmlFor="reserve-timing">
                  When do you need it?
                </label>
                <select
                  className={inputClasses}
                  id="reserve-timing"
                  onChange={(event) => setNeededBy(event.target.value)}
                  value={neededBy}
                >
                  <option value="">Choose one</option>
                  {RESERVATION_TIMING_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {fieldError(missing.neededBy, "Choose one.")}
              </div>
            </div>

            {isOpenReservation && (
              <div className="grid gap-2">
                <label className={labelClasses} htmlFor="reserve-window">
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
                {isOpenReservation ? "reservation" : "battery"}.
              </label>
              {fieldError(missing.consent, "Tick this so we can reach you.")}
            </div>

            {submitState.status === "failed" && (
              <p
                aria-live="polite"
                className="text-sm font-semibold text-red-300"
              >
                We couldn&apos;t save that right now. Please try again in a
                moment.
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
                : isOpenReservation
                  ? "Reserve my battery"
                  : "Join the list"}
            </PrimaryButton>
          </>
        )}
      </form>
    </div>
  );
}
