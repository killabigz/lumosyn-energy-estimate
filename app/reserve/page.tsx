import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ReservePanel } from "@/components/reserve/ReservePanel";
import {
  buildLandingPagePath,
  getLandingPageFromSearchParams,
  parseTrackingSearchParams,
  type SearchParamsRecord,
} from "@/lib/analytics/utm";
import { getReservationAvailability } from "@/lib/reservations/availability";
import {
  getReservationBattery,
  type ReservationBatteryId,
} from "@/lib/reservations/config";

export const metadata: Metadata = {
  title: "Reserve a Battery | Lumosyn",
  description:
    "Reserve a Lumosyn battery built and tested in Jamaica. Nothing to pay today.",
};

// Slot count changes when Daniel confirms a reservation, so render per request.
export const dynamic = "force-dynamic";

type ReservePageProps = {
  searchParams?: Promise<SearchParamsRecord>;
};

function readBatteryParam(params: SearchParamsRecord): ReservationBatteryId {
  const raw = params.battery;
  const value = Array.isArray(raw) ? raw[0] : raw;

  return getReservationBattery(value)?.id ?? "24v";
}

const steps = [
  {
    title: "Reserve",
    body: "Tell us what you want to run. It takes about two minutes.",
  },
  {
    title: "We talk on WhatsApp",
    body: "Daniel messages you within 48 hours to check the battery fits your home.",
  },
  {
    title: "Deposit when your build starts",
    body: "50% when we start building your battery. Nothing before that.",
  },
  {
    title: "Built, tested, delivered",
    body: "Every battery is tested before it leaves us.",
  },
];

export default async function ReservePage({ searchParams }: ReservePageProps) {
  const safeSearchParams = searchParams ? await searchParams : {};
  const trackingContext = parseTrackingSearchParams(safeSearchParams);
  const landingPage =
    getLandingPageFromSearchParams(safeSearchParams) ??
    buildLandingPagePath("/reserve", safeSearchParams);
  const availability = await getReservationAvailability();

  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="motion-fade-up max-w-3xl">
            <p className="text-sm font-semibold text-accent">Reserve</p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-normal text-foreground sm:text-5xl">
              Reserve your Lumosyn battery.
            </h1>
            <p className="mt-5 text-base leading-7 text-muted sm:text-lg">
              Built and tested in Jamaica. Nothing to pay today. We talk first
              to make sure the battery fits your home.
            </p>
          </div>

          <ReservePanel
            initialBattery={readBatteryParam(safeSearchParams)}
            slotsLeft={availability.slotsLeft}
            totalSlots={availability.totalSlots}
            trackingContext={{ ...trackingContext, landing_page: landingPage }}
          />

          <section aria-labelledby="how-it-works" className="mt-14">
            <h2
              className="text-2xl font-semibold text-foreground"
              id="how-it-works"
            >
              How it works
            </h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-4">
              {steps.map((step, index) => (
                <li
                  className="rounded-card border border-border bg-surface p-5"
                  key={step.title}
                >
                  <p className="text-sm font-semibold text-accent">
                    Step {index + 1}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
