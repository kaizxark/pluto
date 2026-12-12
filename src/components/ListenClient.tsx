"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Disc3,
  Download,
  Film,
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  Minimize2,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
  Search,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import MusicComments from "@/components/MusicComments";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";
import type { MusicTrack, TrackPlaySession } from "@/lib/music-types";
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

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function ListenClient({
  initialSession,
}: {
  initialSession: TrackPlaySession;
}) {
  const {
    session,
    playback,
    playbackMode,
    shuffle,
    repeatMode,
    autoRadio,
    isSwitchingTrack,
    switchError,
    setPlaybackMode,
    setAutoRadio,
    toggleShuffle,
    cycleRepeat,
    openResolvedSession,
    switchTrackById,
    playTrack,
    togglePlay,
    seekTo,
    setVolume,
    toggleMute,
    nextTrack,
    prevTrack,
    minimizePlayer,
  } = useGlobalPlayer();

  const router = useRouter();
  const [sessionBound, setSessionBound] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"queue" | "lyrics" | "related">(
    "queue"
  );
  const [queueSearch, setQueueSearch] = useState("");
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [playlistNotice, setPlaylistNotice] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const activeLyricRef = useRef<HTMLButtonElement | null>(null);

  const currentData = sessionBound && session ? session : initialSession;
  const { track, queue, relatedTracks, relatedPlaylists, lyrics } = currentData;

  useEffect(() => {
    const t = window.setTimeout(() => {
      openResolvedSession(initialSession, true);
      setSessionBound(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [initialSession, openResolvedSession]);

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
    let cancelled = false;
    if (track.source !== "audius") {
      const t = window.setTimeout(() => {
        if (!cancelled) setDownloaded(false);
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(t);
      };
    }
    getOfflineTrack(track.id)
      .then((item) => {
        if (!cancelled) setDownloaded(Boolean(item));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [track.id, track.source]);

  const activeLyricIdx = useMemo(() => {
    if (!lyrics.synced.length) return -1;
    let idx = -1;
    for (let i = 0; i < lyrics.synced.length; i++) {
      if (lyrics.synced[i].time <= playback.currentTime + 0.35) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyrics.synced, playback.currentTime]);

  useEffect(() => {
    if (sidebarTab === "lyrics" && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeLyricIdx, sidebarTab]);

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    if (!q) return queue;
    return queue.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.artists.some((a) => a.name.toLowerCase().includes(q))
    );
  }, [queue, queueSearch]);

  const duration = playback.duration || track.durationSeconds || 0;
  const progressPct =
    duration > 0 ? Math.min(100, (playback.currentTime / duration) * 100) : 0;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadOffline = async () => {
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
      // ignore error
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mw-page-enter w-full px-3.5 py-4 pb-28 sm:px-6 sm:py-6 lg:px-10 xl:px-14">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8 xl:col-span-9 min-w-0">
          <div className="flex items-center justify-between px-1 pb-1">
            <button
              type="button"
              onClick={() =>
                window.history.length > 1 ? router.back() : router.push("/")
              }
              aria-label="Go back"
              className="mw-interactive flex h-10 w-10 items-center justify-center rounded-full bg-[#1b1b1f] text-white/85 ring-1 ring-white/[0.08] transition hover:bg-[#24242a] hover:text-white"
            >
              <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </button>
            <span className="text-[13px] font-semibold text-white/70">
              Now Playing
            </span>
            <button
              type="button"
              onClick={() => setLiked(toggleLikeTrack(track))}
              aria-label={liked ? "Unlike song" : "Like song"}
              className="mw-interactive flex h-10 w-10 items-center justify-center rounded-full bg-[#1b1b1f] text-white/85 ring-1 ring-white/[0.08] transition hover:bg-[#24242a] hover:text-white"
            >
              <Heart
                className={`h-[18px] w-[18px] ${
                  liked ? "fill-[#d9f45f] text-[#d9f45f]" : ""
                }`}
                strokeWidth={2.1}
              />
            </button>
          </div>

          {/* Persistent overlay aligns over this square now-playing stage */}
          <div className="flex justify-center">
            <div
              id="pluto-player-slot"
              className={`mw-watch-slot relative w-full rounded-2xl bg-black/80 ${
                playbackMode === "video"
                  ? "aspect-video max-w-[56rem]"
                  : "aspect-square max-w-[26rem]"
              }`}
            />
          </div>

          {/* Liquid Glass Transport Deck */}
          <div className="space-y-3 px-1 py-1.5">
            {/* Interactive Seekbar */}
            <div className="flex items-center gap-3 text-[11px] font-mono text-white/60">
              <span className="w-10 text-right tabular-nums">
                {formatSec(playback.currentTime)}
              </span>
              <div className="relative flex flex-1 items-center">
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, duration)}
                  step={0.5}
                  value={Math.min(playback.currentTime, Math.max(1, duration))}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Seek track position"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#d9f45f]"
                  style={{
                    background: `linear-gradient(to right, #d9f45f ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
                  }}
                />
              </div>
              <span className="w-10 tabular-nums">{formatSec(duration)}</span>
            </div>

            {/* Playback Buttons & Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label="Toggle shuffle"
                  className={`mw-interactive flex h-9 w-9 items-center justify-center rounded-full transition ${
                    shuffle
                      ? "apple-glass-pill-active text-[#d9f45f]"
                      : "text-white/60 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  <Shuffle className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label="Previous track"
                  className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full text-white/85 transition hover:bg-white/[0.1]"
                >
                  <SkipBack className="h-4 w-4 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playback.playing ? "Pause" : "Play"}
                  className="mw-interactive apple-glass-cta flex h-11 w-11 items-center justify-center rounded-full shadow-xl transition"
                >
                  {playback.playing ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current translate-x-[1px]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Next track"
                  className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full text-white/85 transition hover:bg-white/[0.1]"
                >
                  <SkipForward className="h-4 w-4 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-label={`Repeat: ${repeatMode}`}
                  className={`mw-interactive flex h-9 w-9 items-center justify-center rounded-full transition ${
                    repeatMode !== "off"
                      ? "apple-glass-pill-active text-[#d9f45f]"
                      : "text-white/60 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {repeatMode === "one" ? (
                    <Repeat1 className="h-4 w-4" />
                  ) : (
                    <Repeat className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Volume control */}
                <div className="hidden sm:flex items-center gap-1.5 apple-glass-pill rounded-full px-2.5 py-1">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={playback.muted ? "Unmute" : "Mute"}
                    className="text-white/75 hover:text-white"
                  >
                    {playback.muted || playback.volume === 0 ? (
                      <VolumeX className="h-3.5 w-3.5 text-[#d9f45f]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[#d9f45f]" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={playback.muted ? 0 : playback.volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label="Volume"
                    className="h-1 w-16 cursor-pointer accent-[#d9f45f]"
                  />
                </div>

                {track.source !== "audius" && (
                  <button
                    type="button"
                    onClick={() =>
                      setPlaybackMode(
                        playbackMode === "song" ? "video" : "song"
                      )
                    }
                    className="mw-interactive apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white/85 hover:text-white"
                  >
                    {playbackMode === "video" ? (
                      <>
                        <Music className="h-3.5 w-3.5 text-[#d9f45f]" />
                        <span>Artwork</span>
                      </>
                    ) : (
                      <>
                        <Film className="h-3.5 w-3.5 text-[#d9f45f]" />
                        <span>Video</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAutoRadio((v) => !v)}
                  className={`mw-interactive inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    autoRadio
                      ? "apple-glass-pill-active text-white"
                      : "apple-glass-pill text-white/60 hover:text-white"
                  }`}
                >
                  <Radio className="h-3.5 w-3.5 text-[#d9f45f]" />
                  <span>Radio: {autoRadio ? "On" : "Off"}</span>
                </button>

                <button
                  type="button"
                  onClick={minimizePlayer}
                  className="mw-interactive apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white/85 hover:text-white"
                >
                  <Minimize2 className="h-3.5 w-3.5 text-[#d9f45f]" />
                  <span>Mini</span>
                </button>
              </div>
            </div>
          </div>

          {switchError && (
            <p role="alert" className="text-xs text-rose-300">
              {switchError}
            </p>
          )}

          {/* Track Metadata & Actions Card */}
          <div className="flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5 min-w-0">
              {track.thumbnail && (
                <img
                  src={track.thumbnail}
                  alt={track.title}
                  className="h-14 w-14 shrink-0 rounded-xl object-cover border border-white/15"
                />
              )}
              <div className="min-w-0">
                <h1 className="truncate text-base sm:text-xl font-bold text-[#f8fafc]">
                  {track.title}
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#d9f45f]">
                  {track.artists.map((artist, i) => (
                    <span
                      key={`${artist.name}-${i}`}
                      className="inline-flex items-center"
                    >
                      {i > 0 && <span className="mr-1 text-white/40">,</span>}
                      {artist.id ? (
                        <Link
                          href={`/artist/${encodeURIComponent(artist.id)}`}
                          className="font-semibold hover:underline"
                        >
                          {artist.name}
                        </Link>
                      ) : (
                        <span className="font-semibold">{artist.name}</span>
                      )}
                    </span>
                  ))}
                  {track.album?.name && (
                    <>
                      <span className="text-white/40">·</span>
                      {track.album.id ? (
                        <Link
                          href={`/album/${encodeURIComponent(track.album.id)}`}
                          className="inline-flex items-center gap-1 text-white/75 hover:text-white hover:underline"
                        >
                          <Disc3 className="h-3 w-3" />
                          {track.album.name}
                        </Link>
                      ) : (
                        <span className="text-white/75">{track.album.name}</span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLiked(toggleLikeTrack(track))}
                className={`mw-interactive inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  liked
                    ? "apple-glass-pill-active text-[#d9f45f]"
                    : "apple-glass-pill text-white/85 hover:text-white"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
                <span>{liked ? "Liked" : "Like"}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setPlaylists(getUserPlaylists());
                    setPlaylistMenuOpen((o) => !o);
                  }}
                  className="mw-interactive apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white/85 hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5 text-[#d9f45f]" />
                  <span>{playlistNotice || "Add to Playlist"}</span>
                </button>

                {playlistMenuOpen && (
                  <div className="apple-glass-elevated absolute right-0 top-11 z-50 w-60 rounded-2xl p-3 shadow-2xl space-y-2">
                    <p className="text-[11px] font-semibold text-white/65">
                      Save to playlist
                    </p>
                    <div className="max-h-36 space-y-1 overflow-y-auto">
                      {playlists.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            addTrackToUserPlaylist(pl.id, track);
                            setPlaylistMenuOpen(false);
                            setPlaylistNotice(`Saved to ${pl.name}`);
                            window.setTimeout(() => setPlaylistNotice(null), 2000);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-white/90 hover:bg-white/[0.12]"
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
                        setPlaylistMenuOpen(false);
                        setPlaylistNotice(`Saved to ${created.name}`);
                        window.setTimeout(() => setPlaylistNotice(null), 2000);
                      }}
                      className="flex gap-1.5 pt-1 border-t border-white/10"
                    >
                      <input
                        type="text"
                        value={newPlaylistName}
                        onChange={(e) => setNewPlaylistName(e.target.value)}
                        placeholder="New playlist..."
                        className="apple-glass-input h-8 flex-1 min-w-0 rounded-full px-3 text-xs text-white placeholder-white/40"
                      />
                      <button
                        type="submit"
                        className="apple-glass-cta rounded-full px-3 text-[11px] font-bold"
                      >
                        Create
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {track.source === "audius" && (
                <button
                  type="button"
                  onClick={handleDownloadOffline}
                  disabled={downloading}
                  className="mw-interactive apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white/85 hover:text-white disabled:opacity-50"
                >
                  {downloading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d9f45f]" />
                  ) : downloaded ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Download className="h-3.5 w-3.5 text-[#d9f45f]" />
                  )}
                  <span>{downloaded ? "Saved Offline" : "Save Offline"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShare}
                className="mw-interactive apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white/85 hover:text-white"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Share2 className="h-3.5 w-3.5 text-[#d9f45f]" />
                )}
                <span>{copied ? "Copied" : "Share"}</span>
              </button>
            </div>
          </div>

          <MusicComments trackKey={track.id} title={track.title} />
        </div>

        {/* Right Sidebar: Up Next / Synced Lyrics / Related */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="apple-glass flex h-[430px] sm:h-[500px] lg:h-[580px] flex-col overflow-hidden rounded-2xl">
            <div className="border-b border-white/[0.08] p-2.5">
              <div className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.04] p-1 border border-white/[0.08]">
                {(
                  [
                    { id: "queue", label: "Up Next", icon: ListMusic },
                    { id: "lyrics", label: "Lyrics", icon: Mic2 },
                    { id: "related", label: "Related", icon: Sparkles },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = sidebarTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSidebarTab(tab.id)}
                      className={`mw-interactive inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-semibold transition ${
                        active
                          ? "apple-glass-pill-active text-white"
                          : "text-white/60 hover:text-white"
                      }`}
                    >
                      <Icon className="h-3 w-3 text-[#d9f45f]" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {sidebarTab === "queue" && (
              <>
                {queue.length > 10 && (
                  <div className="border-b border-white/[0.08] p-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-white/50" />
                      <input
                        type="text"
                        value={queueSearch}
                        onChange={(e) => setQueueSearch(e.target.value)}
                        placeholder="Filter queue..."
                        className="apple-glass-input h-8 w-full rounded-full pl-8 pr-3 text-xs text-[#f8fafc] placeholder-white/40"
                      />
                    </div>
                  </div>
                )}

                <div className="mw-reveal-grid flex-1 overflow-y-auto p-2 space-y-1">
                  {filteredQueue.map((item, idx) => {
                    const isActive = item.id === track.id;
                    const artist = item.artists.map((a) => a.name).join(", ");
                    return (
                      <button
                        key={`${item.id}-${idx}`}
                        type="button"
                        onClick={() => void switchTrackById(item.id, item)}
                        disabled={isSwitchingTrack}
                        aria-pressed={isActive}
                        className={`mw-reveal-item mw-interactive flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                          isActive
                            ? "apple-glass-pill-active text-white"
                            : "hover:bg-white/[0.08] text-white/70 hover:text-white"
                        }`}
                      >
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white/[0.06]">
                          {item.thumbnail && (
                            <img
                              src={item.thumbnail}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate font-semibold ${
                              isActive ? "text-[#d9f45f]" : "text-[#f8fafc]"
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-white/50">
                            {artist}
                          </p>
                        </div>
                        {item.duration && (
                          <span className="shrink-0 font-mono text-[10px] text-white/45">
                            {item.duration}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {sidebarTab === "lyrics" && (
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {lyrics.synced.length > 0 ? (
                  <div className="space-y-1.5">
                    {lyrics.synced.map((line, i) => {
                      const isActive = i === activeLyricIdx;
                      return (
                        <button
                          key={`${line.time}-${i}`}
                          ref={isActive ? activeLyricRef : undefined}
                          type="button"
                          onClick={() => seekTo(line.time)}
                          className={`block w-full rounded-xl px-2.5 py-1.5 text-left transition ${
                            isActive
                              ? "bg-white/[0.1] text-base font-bold text-[#d9f45f]"
                              : "text-sm font-medium text-white/55 hover:bg-white/[0.05] hover:text-white/90"
                          }`}
                        >
                          {line.text}
                        </button>
                      );
                    })}
                  </div>
                ) : lyrics.plain ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-white/80">
                    {lyrics.plain}
                  </p>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-center text-xs text-white/50 px-4">
                    <Mic2 className="mb-2 h-6 w-6 text-white/25" />
                    <p>Lyrics aren&apos;t available for this track yet.</p>
                  </div>
                )}
              </div>
            )}

            {sidebarTab === "related" && (
              <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
                {relatedTracks.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                      Similar Tracks
                    </p>
                    {relatedTracks.map((rt: MusicTrack) => (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() =>
                          playTrack(rt, [rt, ...relatedTracks])
                        }
                        className="mw-interactive flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-white/[0.08]"
                      >
                        {rt.thumbnail && (
                          <img
                            src={rt.thumbnail}
                            alt={rt.title}
                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#f8fafc]">
                            {rt.title}
                          </p>
                          <p className="truncate text-[11px] text-white/50">
                            {rt.artists.map((a) => a.name).join(", ")}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {relatedPlaylists.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                      Recommended Playlists
                    </p>
                    {relatedPlaylists.map((pl) => (
                      <Link
                        key={pl.id}
                        href={`/playlist/${encodeURIComponent(pl.id)}`}
                        className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs hover:bg-white/[0.08]"
                      >
                        {pl.thumbnail && (
                          <img
                            src={pl.thumbnail}
                            alt={pl.title}
                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#f8fafc]">
                            {pl.title}
                          </p>
                          <p className="truncate text-[11px] text-white/50">
                            {pl.subtitle || "Playlist"}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {relatedTracks.length === 0 && relatedPlaylists.length === 0 && (
                  <div className="flex h-full items-center justify-center text-xs text-white/50">
                    Start listening to discover related tracks.
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
