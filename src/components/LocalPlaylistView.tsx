"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, ListMusic, Play, Shuffle, Trash2 } from "lucide-react";
import TrackListRow from "@/components/TrackListRow";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";
import {
  getUserPlaylistById,
  LIBRARY_UPDATED_EVENT,
  removeTrackFromUserPlaylist,
  type UserPlaylist,
} from "@/lib/library-storage";

export default function LocalPlaylistView({ id }: { id: string }) {
  const { playTrack } = useGlobalPlayer();
  const [playlist, setPlaylist] = useState<UserPlaylist | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const sync = () => {
      setPlaylist(getUserPlaylistById(id));
      setLoaded(true);
    };
    sync();
    window.addEventListener(LIBRARY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, sync);
  }, [id]);

  if (!loaded) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 animate-pulse">
        <div className="h-56 rounded-3xl bg-white/[0.05]" />
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-4">
        <ListMusic className="h-10 w-10 text-[#7dd3fc]" />
        <h1 className="text-xl font-bold text-white">Playlist not found</h1>
        <Link href="/library" className="hero-cta">
          Go to Library
        </Link>
      </div>
    );
  }

  const cover = playlist.tracks[0]?.thumbnail || "";

  return (
    <div className="mw-page-enter w-full space-y-8 px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-10 xl:px-14">
      <section className="apple-glass relative overflow-hidden rounded-3xl p-5 sm:p-8">
        {cover && (
          <img
            src={cover}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
          />
        )}
        <div className="relative z-10 flex flex-col items-center gap-6 text-center sm:flex-row sm:items-start sm:text-left">
          <div className="flex h-48 w-48 sm:h-56 sm:w-56 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/[0.05] shadow-2xl">
            {cover ? (
              <img
                src={cover}
                alt={playlist.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <ListMusic className="h-14 w-14 text-[#7dd3fc]" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-4">
            <span className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white">
              <ListMusic className="h-3.5 w-3.5 text-[#7dd3fc]" />
              Your Playlist · {playlist.tracks.length}{" "}
              {playlist.tracks.length === 1 ? "track" : "tracks"}
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {playlist.name}
            </h1>

            {playlist.tracks.length > 0 && (
              <div className="flex flex-wrap justify-center sm:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    playTrack(playlist.tracks[0], playlist.tracks, {
                      expand: true,
                      navigate: true,
                    })
                  }
                  className="mw-interactive hero-cta"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play Mix
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const shuffled = [...playlist.tracks].sort(
                      () => Math.random() - 0.5
                    );
                    playTrack(shuffled[0], shuffled, {
                      expand: true,
                      navigate: true,
                    });
                  }}
                  className="mw-interactive hero-dl"
                >
                  <Shuffle className="h-4 w-4 text-[#7dd3fc]" />
                  Shuffle
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {playlist.tracks.length === 0 ? (
        <div className="apple-glass rounded-3xl p-8 text-center space-y-4">
          <p className="text-sm text-white/60">
            This playlist has no tracks yet. Search for songs and tap{" "}
            <strong className="text-white">+</strong> to add them.
          </p>
          <Link href="/search" className="hero-cta inline-flex">
            <Compass className="h-4 w-4" />
            Find Songs
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {playlist.tracks.map((track, idx) => (
            <TrackListRow
              key={`${track.id}-${idx}`}
              track={track}
              index={idx}
              queueContext={playlist.tracks}
              extraAction={
                <button
                  type="button"
                  onClick={() => removeTrackFromUserPlaylist(playlist.id, track.id)}
                  aria-label={`Remove ${track.title}`}
                  className="mw-interactive flex h-8 w-8 items-center justify-center rounded-full text-white/45 hover:bg-red-500/15 hover:text-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
