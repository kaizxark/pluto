"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, Play, Shuffle } from "lucide-react";
import type { MusicTrack } from "@/lib/music-types";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";
import {
  isCollectionSaved,
  LIBRARY_UPDATED_EVENT,
  toggleSaveCollection,
} from "@/lib/library-storage";

interface CollectionActionsProps {
  collectionId: string;
  kind: "album" | "artist" | "playlist";
  title: string;
  subtitle?: string;
  image: string;
  href: string;
  tracks: MusicTrack[];
  playLabel?: string;
}

export default function CollectionActions({
  collectionId,
  kind,
  title,
  subtitle,
  image,
  href,
  tracks,
  playLabel = "Play All",
}: CollectionActionsProps) {
  const { playTrack } = useGlobalPlayer();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(isCollectionSaved(collectionId));
    sync();
    window.addEventListener(LIBRARY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, sync);
  }, [collectionId]);

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    playTrack(tracks[0], tracks, { expand: true, navigate: true });
  };

  const handleShufflePlay = () => {
    if (tracks.length === 0) return;
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled, { expand: true, navigate: true });
  };

  const handleToggleSave = () => {
    const nowSaved = toggleSaveCollection({
      id: collectionId,
      kind,
      title,
      subtitle,
      image,
      href,
    });
    setSaved(nowSaved);
  };

  return (
    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
      {tracks.length > 0 && (
        <>
          <button
            type="button"
            onClick={handlePlayAll}
            className="mw-interactive hero-cta"
          >
            <Play className="h-4 w-4 fill-current" />
            {playLabel}
          </button>

          <button
            type="button"
            onClick={handleShufflePlay}
            className="mw-interactive hero-dl"
          >
            <Shuffle className="h-4 w-4 text-[#7dd3fc]" />
            Shuffle
          </button>
        </>
      )}

      <button
        type="button"
        onClick={handleToggleSave}
        className={`mw-interactive inline-flex h-[2.65rem] sm:h-[2.85rem] items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-bold transition ${
          saved
            ? "apple-glass-pill-active text-white"
            : "apple-glass-pill text-white/85 hover:bg-white/[0.14] hover:text-white"
        }`}
      >
        {saved ? (
          <Check className="h-4 w-4 text-[#7dd3fc]" />
        ) : (
          <Bookmark className="h-4 w-4 text-[#7dd3fc]" />
        )}
        <span>
          {saved
            ? kind === "artist"
              ? "Following"
              : "In Library"
            : kind === "artist"
              ? "Follow"
              : "Save"}
        </span>
      </button>
    </div>
  );
}
