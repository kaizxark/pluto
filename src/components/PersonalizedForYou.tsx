"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, Sparkles } from "lucide-react";
import MusicCard from "@/components/MusicCard";
import type { MusicCardItem, MusicTrack } from "@/lib/music-types";
import {
  getPlutoPreferences,
  LIBRARY_UPDATED_EVENT,
} from "@/lib/library-storage";

const genreCache = new Map<string, MusicCardItem[]>();

export default function PersonalizedForYou() {
  const [genres, setGenres] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("you");
  const [items, setItems] = useState<MusicCardItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const syncPrefs = () => {
      const p = getPlutoPreferences();
      setGenres(p.favoriteGenres);
      setDisplayName(p.displayName || "you");
    };
    syncPrefs();
    window.addEventListener(LIBRARY_UPDATED_EVENT, syncPrefs);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, syncPrefs);
  }, []);

  const primaryGenre = genres[0] || "";
  const genresKey = genres.slice(0, 2).join(",");

  useEffect(() => {
    if (!primaryGenre) {
      return;
    }

    const cachedItems = genreCache.get(primaryGenre);
    if (cachedItems) {
      setItems(cachedItems);
      return;
    }

    const controller = new AbortController();
    const t = window.setTimeout(() => {
      if (!controller.signal.aborted) setLoading(true);
    }, 0);
    fetch(
      `/api/search?genre=${encodeURIComponent(primaryGenre)}&filter=songs`,
      { signal: controller.signal }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (controller.signal.aborted) return;
        const nextItems = Array.isArray(data?.items) ? data.items.slice(0, 14) : [];
        genreCache.set(primaryGenre, nextItems);
        setItems(nextItems);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [primaryGenre, genresKey]);

  if (genres.length === 0) {
    return (
      <section className="apple-glass rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="apple-glass-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#d9f45f]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#f8fafc]">
                Personalise your feed
              </h2>
              <p className="text-xs text-white/60">
                Pick your favourite music genres &amp; moods in your profile to unlock tailored drops here.
              </p>
            </div>
          </div>
          <Link
            href="/profile"
            className="mw-interactive apple-glass-pill inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white transition hover:bg-white/[0.14]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#d9f45f]" />
            Choose genres
          </Link>
        </div>
      </section>
    );
  }

  const queueTracks = items
    .map((i) => i.track)
    .filter((t): t is MusicTrack => Boolean(t));

  return (
    <section className="space-y-3.5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d9f45f]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Personalised for {displayName}</span>
          </div>
          <h2 className="text-base font-semibold tracking-tight text-[#f8fafc] sm:text-xl md:text-2xl">
            Because you like {genres.slice(0, 2).join(" & ")}
          </h2>
        </div>
        <Link
          href="/profile"
          className="text-xs font-semibold text-[#94a3b8] hover:text-[#d9f45f] transition"
        >
          Tune genres
        </Link>
      </div>

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="aspect-square animate-pulse rounded-2xl bg-white/[0.05] border border-white/10"
            />
          ))}
        </div>
      ) : (
        <div className="no-scrollbar -mx-4 -mt-2 flex gap-3.5 overflow-x-auto px-4 pt-2 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10 xl:-mx-14 xl:px-14">
          {items.map((item) => (
            <div
              key={item.id}
              className="w-[144px] sm:w-[170px] shrink-0"
            >
              <MusicCard item={item} queueContext={queueTracks} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
