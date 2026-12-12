"use client";

import { useEffect, useState } from "react";
import {
  getListeningHistory,
  LIBRARY_UPDATED_EVENT,
  type ListeningHistoryItem,
} from "@/lib/library-storage";
import MusicListRow from "@/components/MusicListRow";
import type { MusicCardItem } from "@/lib/music-types";

export default function ContinueListening() {
  const [items, setItems] = useState<ListeningHistoryItem[]>([]);

  useEffect(() => {
    const refresh = () => setItems(getListeningHistory(6));
    refresh();
    window.addEventListener(LIBRARY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
  }, []);

  if (items.length === 0) return null;

  const queueTracks = items.map((i) => i.track);

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-[19px] font-bold tracking-tight text-white sm:text-[21px]">
          Recently played
        </h2>
        <p className="mt-0.5 text-[12px] text-white/45">
          Pick up right where you left off.
        </p>
      </div>

      <div className="flex flex-col">
        {items.map((item) => {
          const artist = item.track.artists.map((a) => a.name).join(", ");
          const card: MusicCardItem = {
            id: item.track.id,
            kind: "track",
            title: item.track.title,
            subtitle: item.track.duration
              ? `By ${artist} · ${item.track.duration}`
              : `By ${artist}`,
            image: item.track.thumbnail,
            href: `/listen/${encodeURIComponent(item.track.id)}`,
            track: item.track,
          };
          return (
            <MusicListRow
              key={item.id}
              item={card}
              queueContext={queueTracks}
            />
          );
        })}
      </div>
    </section>
  );
}
