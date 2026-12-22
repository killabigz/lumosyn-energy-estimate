import Image from "next/image";
import { ArrowRight, BatteryCharging, CheckCircle2 } from "lucide-react";
import { ButtonLink } from "@/components/ui/PrimaryButton";

type LandingHeroProps = {
  estimateHref?: string;
};

const proofPoints = [
  "Built and tested in Jamaica",
  "6-year warranty",
  "Nothing to pay today",
];

export function LandingHero({ estimateHref = "/estimate" }: LandingHeroProps) {
  return (
    <section className="relative overflow-hidden">
      {/* Warm glow behind the battery, on the dark background. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[70%] bg-[radial-gradient(ellipse_at_center,rgba(244,197,66,0.18),transparent_65%)] lg:inset-y-0 lg:left-1/2 lg:h-auto"
      />

      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-12 lg:px-8 lg:py-24">
        <div className="motion-fade-up">
          <p className="inline-flex items-center gap-2 rounded-full border border-growth/50 bg-growth/10 px-3 py-1 text-xs font-semibold text-foreground">
            <span aria-hidden="true">{"\u{1F1EF}\u{1F1F2}"}</span> Lumosyn
            batteries
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-normal text-foreground sm:text-5xl lg:text-6xl">
            Jamaican-built batteries.{" "}
            <span className="text-accent">Lights on when the power goes.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
            Take the 2-minute check to see what your home needs to keep the
            fridge, fans and lights running. Then reserve your battery in one
            tap.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink className="gap-2" href={estimateHref}>
              <BatteryCharging aria-hidden="true" size={18} strokeWidth={2.4} />
              Check what I need
            </ButtonLink>
            <ButtonLink className="gap-2" href="/reserve" variant="secondary">
              See the battery
              <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
            {proofPoints.map((point) => (
              <li
                className="flex items-center gap-2 text-sm font-semibold text-secondary"
                key={point}
              >
                <CheckCircle2 aria-hidden="true" className="size-4 text-accent" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <figure className="motion-fade-up motion-delay-1">
          <div className="relative aspect-[2/1] overflow-hidden rounded-card border border-border/80 bg-black shadow-glow">
            <Image
              alt="The Lumosyn 24V home battery, built in Jamaica"
              className="object-cover"
              fill
              priority
              sizes="(min-width: 1024px) 600px, 100vw"
              src="/products/lumosyn-24v-front.jpg"
            />
          </div>
          <figcaption className="mt-3 text-sm text-secondary">
            Our 24V home battery. A real photo, not a stock image.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
