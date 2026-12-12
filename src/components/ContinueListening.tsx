"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import {
  getListeningHistory,
  LIBRARY_UPDATED_EVENT,
  type ListeningHistoryItem,
} from "@/lib/library-storage";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";

export default function ContinueListening() {
  const [items, setItems] = useState<ListeningHistoryItem[]>([]);
  const { playTrack } = useGlobalPlayer();

  useEffect(() => {
    const refresh = () => setItems(getListeningHistory(6));
    refresh();
    window.addEventListener(LIBRARY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="space-y-3.5">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-[#f8fafc] sm:text-xl md:text-2xl">
          Continue listening
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm text-[#94a3b8]">
          Pick up right where your queue left off.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((item) => {
          const artist = item.track.artists.map((a) => a.name).join(", ");
          return (
            <div
              key={item.id}
              className="apple-glass group relative flex flex-col overflow-hidden rounded-2xl transition hover:-translate-y-1 hover:border-white/25 active:scale-[0.98]"
            >
              <Link
                href={`/listen/${encodeURIComponent(item.track.id)}`}
                className="relative aspect-[16/10] w-full overflow-hidden bg-white/[0.04]"
              >
                {item.track.thumbnail ? (
                  <img
                    src={item.track.thumbnail}
                    alt={item.track.title}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-[#05070c]/90 via-black/15 to-transparent" />
                {item.track.duration && (
                  <div className="apple-glass-pill absolute bottom-2 left-2 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {item.track.duration}
                  </div>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    playTrack(item.track, items.map((i) => i.track), {
                      expand: false,
                      navigate: false,
                    });
                  }}
                  aria-label={`Play ${item.track.title}`}
                  className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition group-hover:opacity-100"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/90 text-[#05070c] shadow-lg backdrop-blur-xl">
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  </div>
                </button>
              </Link>
              <Link
                href={`/listen/${encodeURIComponent(item.track.id)}`}
                className="p-2.5 min-w-0"
              >
                <p className="truncate text-xs font-semibold text-[#f8fafc] group-hover:text-white">
                  {item.track.title}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-white/55">
                  {artist}
                </p>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
