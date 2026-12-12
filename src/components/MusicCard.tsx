"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Disc3, Film, ListMusic, Music2, Play, User } from "lucide-react";
import type { MusicCardItem, MusicTrack } from "@/lib/music-types";
import {
  prefetchAlbumDetail,
  prefetchArtistDetail,
  prefetchPlaylistDetail,
  prefetchTrackSession,
  setMusicPreview,
} from "@/lib/client-music-cache";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";

interface MusicCardProps {
  item: MusicCardItem;
  rank?: number;
  queueContext?: MusicTrack[];
}

export default function MusicCard({
  item,
  rank,
  queueContext,
}: MusicCardProps) {
  const router = useRouter();
  const { playTrack, session, playback } = useGlobalPlayer();

  const isPlayable = Boolean(item.track);
  const isArtist = item.kind === "artist";
  const isCurrentPlaying = Boolean(
    item.track && session?.track.id === item.track.id && playback.playing
  );

  const warmNavigation = () => {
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

  const handleQuickPlay = (e: React.MouseEvent) => {
    if (!item.track) return;
    e.preventDefault();
    e.stopPropagation();
    playTrack(item.track, queueContext, { expand: false, navigate: false });
  };

  const renderBadgeIcon = () => {
    if (item.kind === "album") return <Disc3 className="h-3 w-3 text-[#7dd3fc]" />;
    if (item.kind === "playlist")
      return <ListMusic className="h-3 w-3 text-[#7dd3fc]" />;
    if (item.kind === "video" || item.isVideo)
      return <Film className="h-3 w-3 text-[#7dd3fc]" />;
    if (item.kind === "artist") return <User className="h-3 w-3 text-[#7dd3fc]" />;
    return <Music2 className="h-3 w-3 text-[#7dd3fc]" />;
  };

  return (
    <Link
      href={item.href}
      prefetch={false}
      onMouseEnter={warmNavigation}
      onTouchStart={warmNavigation}
      onClick={() => {
        setMusicPreview({
          id: item.id,
          kind: item.kind,
          title: item.title,
          subtitle: item.subtitle,
          image: item.image,
          badge: item.badge,
        });
      }}
      className={`mw-card mw-reveal-item group relative flex flex-col w-full shrink-0 active:scale-[0.98] ${
        rank !== undefined ? "pl-5 sm:pl-6" : ""
      }`}
    >
      <div className="relative w-full">
        {rank !== undefined && (
          <span
            aria-hidden="true"
            className="rank-numeral pointer-events-none absolute -left-5 sm:-left-6 bottom-0 z-20 select-none"
          >
            {rank}
          </span>
        )}

        <div
          className={`relative aspect-square w-full overflow-hidden border border-white/[0.12] bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[border-color,box-shadow] duration-300 ease-out group-hover:border-white/30 group-hover:shadow-[0_18px_38px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.28)] ${
            isArtist ? "rounded-full" : "rounded-2xl"
          }`}
        >
          {item.image ? (
            <img
              src={item.image}
              alt={item.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.055]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-white/40">
              <Music2 className="h-8 w-8 text-white/25" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#05070c]/80 via-transparent to-transparent opacity-65" />

          <div
            className={`absolute inset-0 flex items-center justify-center bg-black/35 transition-opacity duration-300 ${
              isCurrentPlaying
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100"
            }`}
          >
            {isPlayable ? (
              <button
                type="button"
                onClick={handleQuickPlay}
                aria-label={`Play ${item.title}`}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/60 bg-white/95 text-[#05070c] shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-transform duration-300 hover:scale-110"
              >
                {isCurrentPlaying ? (
                  <span className="flex h-4 items-end gap-0.5">
                    <span className="pluto-eq-bar h-3 w-0.5 rounded-full bg-[#05070c]" />
                    <span
                      className="pluto-eq-bar h-4 w-0.5 rounded-full bg-[#05070c]"
                      style={{ animationDelay: "180ms" }}
                    />
                    <span
                      className="pluto-eq-bar h-2.5 w-0.5 rounded-full bg-[#05070c]"
                      style={{ animationDelay: "340ms" }}
                    />
                  </span>
                ) : (
                  <Play className="h-5 w-5 fill-current ml-0.5" />
                )}
              </button>
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/60 bg-white/90 text-[#05070c] shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-transform duration-300 group-hover:scale-110">
                <Play className="h-5 w-5 fill-current ml-0.5" />
              </div>
            )}
          </div>

          {item.badge && !isArtist && (
            <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
              {renderBadgeIcon()}
              <span>{item.badge}</span>
            </div>
          )}
        </div>
      </div>

      <div className={`pt-2 ${isArtist ? "text-center" : ""}`}>
        <h3 className="h-8 sm:h-10 line-clamp-2 text-xs sm:text-sm font-semibold leading-[1.3] text-[#f8fafc] transition group-hover:text-white">
          {item.title}
        </h3>
        <p className="mt-1 h-4 truncate text-[11px] font-medium text-white/55">
          {item.subtitle || "\u00A0"}
        </p>
      </div>
    </Link>
  );
}
