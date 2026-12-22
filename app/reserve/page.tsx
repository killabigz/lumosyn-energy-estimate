import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ReserveCheckout } from "@/components/reserve/ReserveCheckout";
import {
  buildEstimateHrefFromSearchParams,
  type SearchParamsRecord,
} from "@/lib/analytics/utm";
import { getReservationAvailability } from "@/lib/reservations/availability";
import { getReservationBattery } from "@/lib/reservations/config";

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

const steps = [
  {
    title: "Take the 2-minute check",
    body: "Tell us what you want to keep on, so we know the battery fits.",
  },
  {
    title: "Reserve with one tap",
    body: "Your answers carry over. Daniel messages you on WhatsApp within 48 hours.",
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

function buildReserveEstimateHref(params: SearchParamsRecord) {
  const href = buildEstimateHrefFromSearchParams(params, "/reserve");
  const [path, query = ""] = href.split("?");
  const search = new URLSearchParams(query);

  if (!search.get("source")) {
    search.set("source", "reserve");
  }

  return `${path}?${search.toString()}`;
}

export default async function ReservePage({ searchParams }: ReservePageProps) {
  const safeSearchParams = searchParams ? await searchParams : {};
  const rawBattery = safeSearchParams.battery;
  const battery =
    getReservationBattery(
      Array.isArray(rawBattery) ? rawBattery[0] : rawBattery,
    ) ?? getReservationBattery("24v");
  const availability = await getReservationAvailability();

  if (!battery) {
    throw new Error("The 24V battery is missing from the reservation config.");
  }

  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-6 sm:py-14 lg:px-8">
          <ReserveCheckout
            battery={battery}
            estimateHref={buildReserveEstimateHref(safeSearchParams)}
            slotsLeft={availability.slotsLeft}
            totalSlots={availability.totalSlots}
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
