"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Heart, MoreHorizontal, Play, Plus } from "lucide-react";
import type { HeroSlide } from "@/lib/music-types";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";

export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const { playTrack } = useGlobalPlayer();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  if (slides.length === 0) return null;

  const toggleLike = (id: string) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <section className="space-y-3">
      <h2 className="px-5 text-[19px] font-bold tracking-tight text-white sm:px-6 sm:text-[21px] lg:px-10 xl:px-14">
        Curated &amp; trending
      </h2>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex snap-x snap-proximity gap-3.5 overflow-x-auto px-5 pb-1 sm:px-6 lg:px-10 xl:px-14"
      >
        {slides.map((slide) => {
          const liked = likedIds.includes(slide.id);
          return (
            <article
              key={slide.id}
              className="pluto-feature-card relative flex w-[300px] min-w-[300px] snap-start flex-col justify-between p-4 shadow-[0_18px_38px_-20px_rgba(0,0,0,0.9)] sm:w-[330px] sm:min-w-[330px] sm:p-5"
            >
              {slide.mobileImage && (
                <img
                  src={slide.mobileImage}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 h-[72%] w-[44%] object-cover opacity-95"
                  style={{
                    maskImage:
                      "linear-gradient(to left, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to left, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)",
                  }}
                />
              )}

              <div className="relative z-10 max-w-[64%] pb-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#1c1428]/60">
                  {slide.badge}
                </p>
                <h3 className="mt-1 text-[19px] font-extrabold leading-[1.15] tracking-tight text-[#15101f] sm:text-[21px]">
                  {slide.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 min-h-[2.1rem] text-[11px] font-medium leading-snug text-[#241a34]/75">
                  {slide.description}
                </p>
              </div>

              <div className="relative z-10 mt-4 flex items-center gap-2">
                {slide.playTrack ? (
                  <button
                    type="button"
                    onClick={() => playTrack(slide.playTrack!)}
                    aria-label={`Play ${slide.title}`}
                    className="mw-interactive flex h-10 w-10 items-center justify-center rounded-full bg-[#14101c] text-white shadow-lg transition active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                  </button>
                ) : (
                  <Link
                    href={slide.href}
                    aria-label={`Open ${slide.title}`}
                    className="mw-interactive flex h-10 w-10 items-center justify-center rounded-full bg-[#14101c] text-white shadow-lg"
                  >
                    <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => toggleLike(slide.id)}
                  aria-label={liked ? "Remove from favourites" : "Add to favourites"}
                  className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full bg-[#14101c]/15 text-[#15101f] transition active:scale-95"
                >
                  <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
                </button>

                <Link
                  href={slide.playTrack ? `/album/${slide.badge}` : slide.href}
                  aria-hidden="true"
                  tabIndex={-1}
                  className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full bg-[#14101c]/15 text-[#15101f] transition active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                </Link>

                <Link
                  href={slide.href}
                  aria-label={`Open ${slide.title}`}
                  className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full bg-[#14101c]/15 text-[#15101f] transition active:scale-95"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
