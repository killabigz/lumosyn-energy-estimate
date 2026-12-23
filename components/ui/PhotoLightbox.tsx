"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { ReservationBatteryImage } from "@/lib/reservations/config";

type PhotoLightboxProps = {
  images: readonly ReservationBatteryImage[];
  onClose: () => void;
  startIndex: number;
};

const CLOSE_ANIMATION_MS = 160;

// Full-screen photo viewer. Tap a photo to open it, swipe (or use the arrows)
// to move between photos, and tap anywhere outside the photo to close.
// Rendered in a portal so page animations and the sticky header can't trap it.
export function PhotoLightbox({ images, onClose, startIndex }: PhotoLightboxProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const activeIndexRef = useRef(startIndex);
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [isClosing, setIsClosing] = useState(false);

  const close = useCallback(() => {
    setIsClosing(true);
    window.setTimeout(onClose, CLOSE_ANIMATION_MS);
  }, [onClose]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;

      if (!track) {
        return;
      }

      const nextIndex = (index + images.length) % images.length;
      track.scrollTo({ behavior: "smooth", left: nextIndex * track.clientWidth });
    },
    [images.length],
  );

  useEffect(() => {
    const track = trackRef.current;

    if (track) {
      track.scrollLeft = startIndex * track.clientWidth;
    }

    closeButtonRef.current?.focus({ preventScroll: true });

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [startIndex]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
      } else if (event.key === "ArrowRight") {
        scrollToIndex(activeIndexRef.current + 1);
      } else if (event.key === "ArrowLeft") {
        scrollToIndex(activeIndexRef.current - 1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close, scrollToIndex]);

  function handleScroll() {
    const track = trackRef.current;

    if (!track || track.clientWidth === 0) {
      return;
    }

    const index = Math.round(track.scrollLeft / track.clientWidth);
    activeIndexRef.current = index;
    setActiveIndex(index);
  }

  const active = images[activeIndex];

  return createPortal(
    <div
      aria-label="Battery photos"
      aria-modal="true"
      className={`lightbox-backdrop fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-md ${
        isClosing ? "lightbox-closing" : ""
      }`}
      // Tapping anywhere that isn't the photo or a control closes the viewer.
      onClick={close}
      role="dialog"
    >
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
        <p className="text-sm font-semibold text-white/80">
          {activeIndex + 1} / {images.length}
        </p>
        <button
          aria-label="Close photos"
          className="grid size-11 place-items-center rounded-full bg-white/10 text-white outline-none transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-accent"
          onClick={(event) => {
            event.stopPropagation();
            close();
          }}
          ref={closeButtonRef}
          type="button"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div className="lightbox-stage relative min-h-0 flex-1">
        <div
          className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={handleScroll}
          ref={trackRef}
        >
          {images.map((image, index) => (
            <div
              className="flex h-full w-full shrink-0 snap-center items-center justify-center px-3 sm:px-16"
              key={image.src}
            >
              <Image
                alt={image.alt}
                className="h-auto max-h-full w-auto max-w-full rounded-card object-contain shadow-glow"
                height={image.height}
                onClick={(event) => event.stopPropagation()}
                priority={index === startIndex}
                sizes="100vw"
                src={image.src}
                width={image.width}
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <button
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white outline-none transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-accent sm:grid"
              onClick={(event) => {
                event.stopPropagation();
                scrollToIndex(activeIndex - 1);
              }}
              type="button"
            >
              <ChevronLeft aria-hidden="true" className="size-6" />
            </button>
            <button
              aria-label="Next photo"
              className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white outline-none transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-accent sm:grid"
              onClick={(event) => {
                event.stopPropagation();
                scrollToIndex(activeIndex + 1);
              }}
              type="button"
            >
              <ChevronRight aria-hidden="true" className="size-6" />
            </button>
          </>
        )}
      </div>

      <div className="grid justify-items-center gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-center">
        {active && <p className="max-w-xl text-sm leading-6 text-white/85">{active.alt}</p>}
        {images.length > 1 && (
          <div className="flex gap-2">
            {images.map((image, index) => (
              <button
                aria-current={index === activeIndex}
                aria-label={`Show photo ${index + 1}`}
                className={`h-2.5 rounded-full outline-none transition-all focus-visible:ring-2 focus-visible:ring-accent ${
                  index === activeIndex ? "w-6 bg-accent" : "w-2.5 bg-white/30"
                }`}
                key={image.src}
                onClick={(event) => {
                  event.stopPropagation();
                  scrollToIndex(index);
                }}
                type="button"
              />
            ))}
          </div>
        )}
        <p className="text-xs text-white/50">Tap outside the photo to close</p>
      </div>
    </div>,
    document.body,
  );
}
