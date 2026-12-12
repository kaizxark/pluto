"use client";

import TrackListRow from "@/components/TrackListRow";
import type { MusicTrack } from "@/lib/music-types";

export default function CollectionTrackList({
  tracks,
  showCover = true,
}: {
  tracks: MusicTrack[];
  showCover?: boolean;
}) {
  if (tracks.length === 0) {
    return (
      <div className="apple-glass rounded-2xl p-8 text-center text-sm text-white/60">
        No tracks were returned for this collection.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tracks.map((track, idx) => (
        <TrackListRow
          key={`${track.id}-${idx}`}
          track={track}
          index={idx}
          queueContext={tracks}
          showCover={showCover}
        />
      ))}
    </div>
  );
}
