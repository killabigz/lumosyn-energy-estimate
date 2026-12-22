"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReservationBatteryImage } from "@/lib/reservations/config";

type HeroGalleryProps = {
  images: readonly ReservationBatteryImage[];
};

// Swipeable photo strip for the homepage hero. Native scroll-snap, so swiping
// works on phones without any extra library.
export function HeroGallery({ images }: HeroGalleryProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  function scrollToIndex(index: number) {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    const nextIndex = (index + images.length) % images.length;
    track.scrollTo({ behavior: "smooth", left: nextIndex * track.clientWidth });
  }

  function handleScroll() {
    const track = trackRef.current;

    if (!track || track.clientWidth === 0) {
      return;
    }

    setActiveIndex(Math.round(track.scrollLeft / track.clientWidth));
  }

  return (
    <div className="grid gap-3">
      <div className="relative">
        <div
          aria-label="Photos of the Lumosyn 24V home battery"
          aria-roledescription="carousel"
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-card border border-border/80 bg-black shadow-glow [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={handleScroll}
          ref={trackRef}
          role="region"
          tabIndex={0}
        >
          {images.map((image, index) => (
            <div
              aria-label={`Photo ${index + 1} of ${images.length}`}
              aria-roledescription="slide"
              className="relative aspect-[2/1] w-full shrink-0 snap-center"
              key={image.src}
              role="group"
            >
              <Image
                alt={image.alt}
                className="object-contain"
                fill
                priority={index === 0}
                sizes="(min-width: 1024px) 600px, 100vw"
                src={image.src}
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <button
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-background/75 text-foreground outline-none backdrop-blur transition hover:bg-background focus-visible:ring-2 focus-visible:ring-accent sm:grid"
              onClick={() => scrollToIndex(activeIndex - 1)}
              type="button"
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button
              aria-label="Next photo"
              className="absolute right-2 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-background/75 text-foreground outline-none backdrop-blur transition hover:bg-background focus-visible:ring-2 focus-visible:ring-accent sm:grid"
              onClick={() => scrollToIndex(activeIndex + 1)}
              type="button"
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-secondary">
            Our 24V home battery. Real photos, not stock images.
            <span className="sm:hidden"> Swipe to see more.</span>
          </p>
          <div className="flex shrink-0 gap-2">
            {images.map((image, index) => (
              <button
                aria-current={index === activeIndex}
                aria-label={`Show photo ${index + 1}`}
                className={`h-2.5 rounded-full outline-none transition-all focus-visible:ring-2 focus-visible:ring-accent ${
                  index === activeIndex
                    ? "w-6 bg-accent"
                    : "w-2.5 bg-border hover:bg-secondary"
                }`}
                key={image.src}
                onClick={() => scrollToIndex(index)}
                type="button"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
