"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Info, Play, Sparkles } from "lucide-react";
import type { HeroSlide } from "@/lib/music-types";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";

export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [idx, setIdx] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const { playTrack } = useGlobalPlayer();

  useEffect(() => {
    if (
      slides.length <= 1 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setIdx((prev) => (prev + 1) % slides.length);
      }
    }, 7000);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;
  const current = slides[idx];
  const isExpanded = expandedId === current.id;
  const hasLongDesc = current.description.length > 180;

  return (
    <section
      className="group/hero relative w-full overflow-hidden select-none bg-[#07090f]"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || slides.length <= 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(dx) > 45) {
          setIdx((prev) =>
            dx < 0
              ? (prev + 1) % slides.length
              : (prev - 1 + slides.length) % slides.length
          );
        }
        touchStartX.current = null;
      }}
    >
      <div className="hero-slide relative w-full">
        {current.desktopImage && (
          <div className="hero-art hero-art-desktop">
            <img
              key={current.id}
              src={current.desktopImage}
              alt={current.title}
              decoding="async"
              fetchPriority={idx === 0 ? "high" : "auto"}
              className="mw-hero-image h-full w-full object-cover object-center"
            />
          </div>
        )}

        {current.mobileImage && (
          <div className="hero-art hero-art-mobile">
            <img
              key={`mobile-${current.id}`}
              src={current.mobileImage}
              alt={current.title}
              decoding="async"
              fetchPriority={idx === 0 ? "high" : "auto"}
              className="mw-hero-image h-full w-full object-cover object-center"
            />
          </div>
        )}

        <div className="hero-shade absolute inset-0 pointer-events-none" />

        {/* Subtle desktop floating album cover accent on the right */}
        {current.mobileImage && (
          <div className="pointer-events-none absolute right-10 bottom-14 z-10 hidden lg:block xl:right-14">
            <div className="apple-glass-elevated h-44 w-44 xl:h-52 xl:w-52 overflow-hidden rounded-3xl p-1.5 shadow-2xl">
              <img
                src={current.mobileImage}
                alt=""
                aria-hidden="true"
                className="h-full w-full rounded-[1.25rem] object-cover"
              />
            </div>
          </div>
        )}

        <div
          key={`hero-copy-${current.id}`}
          className="mw-hero-copy relative z-10 flex h-full w-full items-end px-4 pb-10 sm:px-6 sm:pb-12 lg:px-10 xl:px-14"
        >
          <div className="w-full max-w-2xl space-y-2.5 sm:space-y-3.5">
            <div className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-white/90">
              <Sparkles className="h-3 w-3 text-[#7dd3fc]" />
              {current.badge}
            </div>

            <h1 className="line-clamp-2 text-[1.75rem] leading-[1.08] font-bold tracking-tight text-white sm:text-[2.5rem] lg:text-[3.25rem]">
              {current.title}
            </h1>

            <p className="text-xs sm:text-sm font-medium text-[#94a3b8]">
              {current.subtitle}
            </p>

            <div className="hero-description-slot text-xs sm:text-sm leading-relaxed text-[#f8fafc]/80">
              <p
                className={
                  isExpanded
                    ? "hero-description is-expanded"
                    : "hero-description"
                }
              >
                {current.description}
              </p>
              {hasLongDesc && (
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : current.id)}
                  aria-expanded={isExpanded}
                  className="hero-description-toggle"
                >
                  {isExpanded ? "Show less" : "Show more"}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 pt-1">
              {current.playTrack ? (
                <button
                  type="button"
                  onClick={() =>
                    playTrack(current.playTrack!, undefined, {
                      expand: true,
                      navigate: true,
                    })
                  }
                  className="mw-interactive hero-cta flex-1 sm:flex-none"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play Now
                </button>
              ) : (
                <Link
                  href={current.href}
                  className="mw-interactive hero-cta flex-1 sm:flex-none"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Listen Now
                </Link>
              )}

              <Link
                href={current.href}
                className="mw-interactive hero-dl flex-1 sm:flex-none"
              >
                <Info className="h-4 w-4" />
                {current.kind === "album" ? "View Album" : "Open Track"}
              </Link>
            </div>
          </div>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setIdx((prev) => (prev - 1 + slides.length) % slides.length)
              }
              aria-label="Previous slide"
              className="mw-interactive apple-glass-pill absolute left-3 top-1/2 z-20 -translate-y-1/2 hidden md:flex h-10 w-10 items-center justify-center rounded-full text-white opacity-0 transition group-hover/hero:opacity-100 hover:bg-white/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setIdx((prev) => (prev + 1) % slides.length)}
              aria-label="Next slide"
              className="mw-interactive apple-glass-pill absolute right-3 top-1/2 z-20 -translate-y-1/2 hidden md:flex h-10 w-10 items-center justify-center rounded-full text-white opacity-0 transition group-hover/hero:opacity-100 hover:bg-white/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 lg:right-10 xl:right-14">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                    i === idx
                      ? "w-5 bg-white/95"
                      : "w-1.5 bg-white/30 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
