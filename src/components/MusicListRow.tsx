"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import type { MusicCardItem, MusicTrack } from "@/lib/music-types";
import {
  prefetchAlbumDetail,
  prefetchArtistDetail,
  prefetchPlaylistDetail,
  prefetchTrackSession,
  setMusicPreview,
} from "@/lib/client-music-cache";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";

interface MusicListRowProps {
  item: MusicCardItem;
  rank?: number;
  queueContext?: MusicTrack[];
}

export default function MusicListRow({
  item,
  rank,
  queueContext,
}: MusicListRowProps) {
  const router = useRouter();
  const { playTrack, session, playback } = useGlobalPlayer();

  const isPlayable = Boolean(item.track);
  const isArtist = item.kind === "artist";
  const isCurrentPlaying = Boolean(
    item.track && session?.track.id === item.track.id && playback.playing
  );

  const warm = () => {
    setMusicPreview({
      id: item.id,
      kind: item.kind,
      title: item.title,
      subtitle: item.subtitle,
      image: item.image,
      badge: item.badge,
    });
    if (item.kind === "track" || item.kind === "video") {
      void prefetchTrackSession(item.id, {
        title: item.title,
        artist: item.track?.artists.map((a) => a.name).join(", "),
        image: item.image,
      });
    } else if (item.kind === "album") {
      void prefetchAlbumDetail(item.id);
    } else if (item.kind === "artist") {
      void prefetchArtistDetail(item.id);
    } else if (item.kind === "playlist") {
      void prefetchPlaylistDetail(item.id);
    }
    router.prefetch(item.href);
  };

  const handlePlay = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (item.track) {
      playTrack(item.track, queueContext);
      return;
    }
    router.push(item.href);
  };

  return (
    <div className="group flex items-center gap-3 py-1.5">
      {rank !== undefined && (
        <span className="w-4 shrink-0 text-center text-[13px] font-bold tabular-nums text-white/35">
          {rank}
        </span>
      )}

      <Link
        href={item.href}
        onMouseEnter={warm}
        onTouchStart={warm}
        onClick={() => setMusicPreview({
          id: item.id,
          kind: item.kind,
          title: item.title,
          subtitle: item.subtitle,
          image: item.image,
          badge: item.badge,
        })}
        aria-label={item.title}
        className={`relative h-[52px] w-[52px] shrink-0 overflow-hidden bg-[#1f1f23] ${
          isArtist ? "rounded-full" : "rounded-[15px]"
        }`}
      >
        {item.image ? (
          <img
            src={item.image}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-white/30">
            ♪
          </span>
        )}
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          href={item.href}
          onMouseEnter={warm}
          onClick={() => setMusicPreview({
            id: item.id,
            kind: item.kind,
            title: item.title,
            subtitle: item.subtitle,
            image: item.image,
            badge: item.badge,
          })}
          className="block truncate text-[13.5px] font-semibold leading-tight text-white hover:underline underline-offset-2"
        >
          {item.title}
        </Link>
        <p className="mt-1 truncate text-[11px] font-medium text-white/45">
          {item.subtitle}
        </p>
      </div>

      <button
        type="button"
        onClick={handlePlay}
        aria-label={`Play ${item.title}`}
        className="mw-interactive flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-white/85 transition hover:border-white/40 hover:bg-white/10 hover:text-white"
      >
        {isCurrentPlaying ? (
          <span className="flex h-3.5 items-end gap-0.5">
            <span className="pluto-eq-bar h-2.5 w-0.5 rounded-full bg-[#d9f45f]" />
            <span
              className="pluto-eq-bar h-3.5 w-0.5 rounded-full bg-[#d9f45f]"
              style={{ animationDelay: "180ms" }}
            />
            <span
              className="pluto-eq-bar h-2 w-0.5 rounded-full bg-[#d9f45f]"
              style={{ animationDelay: "340ms" }}
            />
          </span>
        ) : (
          <Play className="h-3.5 w-3.5 fill-current translate-x-[1px]" />
        )}
      </button>
    </div>
  );
}
