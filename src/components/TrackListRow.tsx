"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  Heart,
  ListPlus,
  Loader2,
  Play,
  Plus,
} from "lucide-react";
import type { MusicTrack } from "@/lib/music-types";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";
import {
  addTrackToUserPlaylist,
  createUserPlaylist,
  getUserPlaylists,
  isTrackLiked,
  LIBRARY_UPDATED_EVENT,
  toggleLikeTrack,
  type UserPlaylist,
} from "@/lib/library-storage";
import { getOfflineTrack, storeOfflineTrack } from "@/lib/download-storage";

interface TrackListRowProps {
  track: MusicTrack;
  index?: number;
  queueContext?: MusicTrack[];
  showCover?: boolean;
  extraAction?: React.ReactNode;
}

export default function TrackListRow({
  track,
  index,
  queueContext,
  showCover = true,
  extraAction,
}: TrackListRowProps) {
  const { session, playback, playTrack, addToQueue } = useGlobalPlayer();
  const [liked, setLiked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const isActive = session?.track.id === track.id;
  const isPlaying = isActive && playback.playing;

  useEffect(() => {
    const sync = () => {
      setLiked(isTrackLiked(track.id));
      setPlaylists(getUserPlaylists());
    };
    sync();
    window.addEventListener(LIBRARY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, sync);
  }, [track.id]);

  useEffect(() => {
    if (track.source !== "audius") return;
    getOfflineTrack(track.id)
      .then((item) => setDownloaded(Boolean(item)))
      .catch(() => {});
  }, [track.id, track.source]);

  const handleSaveOffline = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (track.source !== "audius" || downloading) return;
    setDownloading(true);
    try {
      const cleanId = track.id.replace(/^aud_/, "");
      const res = await fetch(
        `/api/audio-proxy?audiusId=${encodeURIComponent(cleanId)}`
      );
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const artist = track.artists.map((a) => a.name).join(", ");
      const safeName = `${track.title} - ${artist}`
        .replace(/[^a-zA-Z0-9 _.-]/g, "")
        .trim();
      await storeOfflineTrack(
        {
          id: track.id,
          title: track.title,
          artist,
          thumbnail: track.thumbnail,
          fileName: `${safeName || track.id}.mp3`,
          mimeType: blob.type || "audio/mpeg",
          size: blob.size,
          createdAt: Date.now(),
        },
        blob
      );
      setDownloaded(true);
    } catch {
      // ignore download error
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition ${
        isActive
          ? "apple-glass-pill-active border-white/25"
          : "border-white/[0.08] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.07]"
      }`}
    >
      {/* Index / Play button */}
      <button
        type="button"
        onClick={() =>
          playTrack(track, queueContext, { expand: false, navigate: false })
        }
        aria-label={`Play ${track.title}`}
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-mono font-semibold text-white/55 transition group-hover:text-white"
      >
        {isPlaying ? (
          <span className="flex h-4 items-end gap-0.5">
            <span className="pluto-eq-bar h-3 w-0.5 rounded-full bg-[#38bdf8]" />
            <span
              className="pluto-eq-bar h-4 w-0.5 rounded-full bg-[#38bdf8]"
              style={{ animationDelay: "180ms" }}
            />
            <span
              className="pluto-eq-bar h-2 w-0.5 rounded-full bg-[#38bdf8]"
              style={{ animationDelay: "320ms" }}
            />
          </span>
        ) : (
          <>
            <span className={index !== undefined ? "group-hover:hidden" : "hidden"}>
              {index !== undefined ? index + 1 : ""}
            </span>
            <Play
              className={`h-4 w-4 fill-current text-[#38bdf8] ${
                index !== undefined ? "hidden group-hover:block" : "block"
              }`}
            />
          </>
        )}
      </button>

      {showCover && (
        <button
          type="button"
          onClick={() =>
            playTrack(track, queueContext, { expand: false, navigate: false })
          }
          className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white/[0.05]"
        >
          {track.thumbnail && (
            <img
              src={track.thumbnail}
              alt={track.title}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
        </button>
      )}

      {/* Title & Artist */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={`/listen/${encodeURIComponent(track.id)}`}
            onClick={() =>
              playTrack(track, queueContext, { expand: true, navigate: false })
            }
            className={`truncate text-xs sm:text-sm font-semibold hover:underline underline-offset-2 ${
              isActive ? "text-[#7dd3fc]" : "text-[#f8fafc]"
            }`}
          >
            {track.title}
          </Link>
          {track.explicit && (
            <span className="shrink-0 rounded bg-white/15 px-1 py-0.2 font-mono text-[9px] font-bold text-white/75">
              E
            </span>
          )}
          {track.source === "audius" && (
            <span className="hidden sm:inline-block shrink-0 rounded-full border border-[#38bdf8]/30 bg-[#38bdf8]/15 px-2 py-0.5 text-[10px] font-semibold text-[#7dd3fc]">
              Free Audio
            </span>
          )}
        </div>

        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-white/55 truncate">
          {track.artists.map((artist, i) => (
            <span key={`${artist.name}-${i}`} className="inline-flex items-center">
              {i > 0 && <span className="mr-1">,</span>}
              {artist.id ? (
                <Link
                  href={`/artist/${encodeURIComponent(artist.id)}`}
                  className="hover:text-white hover:underline"
                >
                  {artist.name}
                </Link>
              ) : (
                <span>{artist.name}</span>
              )}
            </span>
          ))}
          {track.album?.name && (
            <>
              <span className="mx-1 text-white/30">·</span>
              {track.album.id ? (
                <Link
                  href={`/album/${encodeURIComponent(track.album.id)}`}
                  className="truncate hover:text-white hover:underline"
                >
                  {track.album.name}
                </Link>
              ) : (
                <span className="truncate">{track.album.name}</span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0">
        {track.duration && (
          <span className="hidden sm:inline-block mr-2 font-mono text-xs text-white/50">
            {track.duration}
          </span>
        )}

        <button
          type="button"
          onClick={() => setLiked(toggleLikeTrack(track))}
          aria-label={liked ? "Unlike song" : "Like song"}
          className={`mw-interactive flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/[0.1] ${
            liked ? "text-[#38bdf8]" : "text-white/50 hover:text-white"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
        </button>

        <button
          type="button"
          onClick={() => {
            addToQueue(track);
            setAddedNotice("Queued");
            window.setTimeout(() => setAddedNotice(null), 1500);
          }}
          title="Add to queue"
          aria-label="Add to queue"
          className="mw-interactive hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition hover:bg-white/[0.1] hover:text-white"
        >
          <ListPlus className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setPlaylists(getUserPlaylists());
              setMenuOpen((o) => !o);
            }}
            title="Add to playlist"
            aria-label="Add to playlist"
            className="mw-interactive flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition hover:bg-white/[0.1] hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          {menuOpen && (
            <div className="apple-glass-elevated absolute right-0 top-9 z-50 w-56 rounded-2xl p-2.5 shadow-2xl space-y-2">
              <p className="px-1.5 text-[11px] font-semibold text-white/60">
                Add to playlist
              </p>
              <div className="max-h-36 space-y-1 overflow-y-auto">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      addTrackToUserPlaylist(pl.id, track);
                      setMenuOpen(false);
                      setAddedNotice(`Added to ${pl.name}`);
                      window.setTimeout(() => setAddedNotice(null), 1800);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-white/85 hover:bg-white/[0.12]"
                  >
                    <span className="truncate">{pl.name}</span>
                    <span className="font-mono text-[10px] text-white/45">
                      {pl.tracks.length}
                    </span>
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newPlaylistName.trim()) return;
                  const created = createUserPlaylist(newPlaylistName, track);
                  setNewPlaylistName("");
                  setMenuOpen(false);
                  setAddedNotice(`Saved to ${created.name}`);
                  window.setTimeout(() => setAddedNotice(null), 1800);
                }}
                className="flex gap-1.5 pt-1 border-t border-white/10"
              >
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="New playlist..."
                  className="apple-glass-input h-7 flex-1 min-w-0 rounded-full px-2.5 text-[11px] text-white placeholder-white/40"
                />
                <button
                  type="submit"
                  className="apple-glass-cta rounded-full px-2.5 text-[10px] font-bold"
                >
                  Save
                </button>
              </form>
            </div>
          )}
        </div>

        {track.source === "audius" && (
          <button
            type="button"
            onClick={handleSaveOffline}
            disabled={downloading}
            title={downloaded ? "Saved offline" : "Save offline"}
            aria-label={downloaded ? "Saved offline" : "Save offline"}
            className={`mw-interactive flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/[0.1] ${
              downloaded ? "text-emerald-300" : "text-white/55 hover:text-white"
            }`}
          >
            {downloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7dd3fc]" />
            ) : downloaded ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        {extraAction}
      </div>

      {addedNotice && (
        <span className="apple-glass-pill pointer-events-none absolute right-3 -top-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-[#7dd3fc]">
          {addedNotice}
        </span>
      )}
    </div>
  );
}
