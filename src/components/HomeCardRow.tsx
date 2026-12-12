"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import MusicListRow from "@/components/MusicListRow";
import type { MusicCardItem, MusicTrack } from "@/lib/music-types";
import { setMusicPreviewsFromCards } from "@/lib/client-music-cache";

interface HomeCardRowProps {
  title: string;
  subtitle?: string;
  items: MusicCardItem[];
  ranked?: boolean;
  filterable?: boolean;
  limit?: number;
  seeAllHref?: string;
}

export default function HomeCardRow({
  title,
  subtitle,
  items,
  ranked = false,
  filterable = false,
  limit = 6,
  seeAllHref = "/search",
}: HomeCardRowProps) {
  const [filter, setFilter] = useState<"ALL" | "SONGS" | "ALBUMS" | "VIDEOS">("ALL");

  useEffect(() => {
    if (items.length > 0) {
      setMusicPreviewsFromCards(items);
    }
  }, [items]);

  const filtered = filterable
    ? items.filter((item) => {
        if (filter === "ALL") return true;
        if (filter === "SONGS") return item.kind === "track" && !item.isVideo;
        if (filter === "ALBUMS") return item.kind === "album";
        if (filter === "VIDEOS") return item.kind === "video" || item.isVideo;
        return true;
      })
    : items;

  const visible = filtered.slice(0, ranked ? Math.max(limit, 10) : limit);

  const queueTracks = visible
    .map((i) => i.track)
    .filter((t): t is MusicTrack => Boolean(t));

  if (items.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold tracking-tight text-white sm:text-[21px]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[12px] text-white/45">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
        {filterable && (
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "SONGS", label: "Songs" },
                { id: "ALBUMS", label: "Albums" },
                { id: "VIDEOS", label: "Videos" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`mw-interactive rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                  filter === tab.id
                    ? "bg-[#d9f45f] text-[#0b0b0c]"
                    : "bg-[#1b1b1f] text-white/60 ring-1 ring-white/[0.07] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
          <Link
            href={seeAllHref}
            className="shrink-0 text-[11px] font-semibold text-white/45 transition hover:text-white"
          >
            See all
          </Link>
        </div>
      </div>

      <div className="flex flex-col">
        {visible.map((item, idx) => (
          <MusicListRow
            key={`${item.kind}-${item.id}`}
            item={item}
            rank={ranked ? idx + 1 : undefined}
            queueContext={queueTracks}
          />
        ))}
      </div>
    </section>
  );
}
