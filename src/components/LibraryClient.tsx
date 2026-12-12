"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  Bookmark,
  Compass,
  HardDriveDownload,
  Heart,
  Library,
  ListMusic,
  Loader2,
  Music2,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import TrackListRow from "@/components/TrackListRow";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";
import {
  createUserPlaylist,
  deleteUserPlaylist,
  getLikedTracks,
  getSavedCollections,
  getUserPlaylists,
  LIBRARY_UPDATED_EVENT,
  toggleSaveCollection,
  type SavedCollectionItem,
  type UserPlaylist,
} from "@/lib/library-storage";
import {
  downloadStorageUpdatedEvent,
  getOfflineTrack,
  listOfflineTracks,
  removeOfflineTrack,
  type StoredOfflineTrackMeta,
} from "@/lib/download-storage";
import type { MusicTrack } from "@/lib/music-types";

type LibraryTab = "liked" | "playlists" | "saved" | "offline";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default function LibraryClient({
  defaultTab = "liked",
}: {
  defaultTab?: LibraryTab;
}) {
  const { playTrack } = useGlobalPlayer();
  const [activeTab, setActiveTab] = useState<LibraryTab>(defaultTab);
  const [likedTracks, setLikedTracks] = useState<MusicTrack[]>([]);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [savedCollections, setSavedCollections] = useState<SavedCollectionItem[]>([]);
  const [offlineTracks, setOfflineTracks] = useState<StoredOfflineTrackMeta[]>([]);
  const [offlineLoading, setOfflineLoading] = useState(true);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [busyOfflineId, setBusyOfflineId] = useState<string | null>(null);

  const syncLibrary = useCallback(() => {
    setLikedTracks(getLikedTracks());
    setPlaylists(getUserPlaylists());
    setSavedCollections(getSavedCollections());
  }, []);

  const syncOffline = useCallback(async () => {
    try {
      const list = await listOfflineTracks();
      setOfflineTracks(list);
    } catch {
      // ignore
    } finally {
      setOfflineLoading(false);
    }
  }, []);

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      syncLibrary();
      void syncOffline();
    }, 0);
    const dlEvent = downloadStorageUpdatedEvent();
    window.addEventListener(LIBRARY_UPDATED_EVENT, syncLibrary);
    window.addEventListener(dlEvent, syncOffline);
    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener(LIBRARY_UPDATED_EVENT, syncLibrary);
      window.removeEventListener(dlEvent, syncOffline);
    };
  }, [syncLibrary, syncOffline]);

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    createUserPlaylist(newPlaylistName);
    setNewPlaylistName("");
    syncLibrary();
  };

  const handlePlayOffline = (item: StoredOfflineTrackMeta) => {
    const asTrack: MusicTrack = {
      id: item.id,
      source: "audius",
      title: item.title,
      artists: [{ name: item.artist }],
      thumbnail: item.thumbnail || "",
      downloadable: true,
    };
    const queue = offlineTracks.map((t) => ({
      id: t.id,
      source: "audius" as const,
      title: t.title,
      artists: [{ name: t.artist }],
      thumbnail: t.thumbnail || "",
      downloadable: true,
    }));
    playTrack(asTrack, queue, { expand: false, navigate: false });
  };

  const handleExportOffline = async (id: string) => {
    setBusyOfflineId(id);
    try {
      const stored = await getOfflineTrack(id);
      if (stored) saveBlob(stored.blob, stored.fileName);
    } finally {
      setBusyOfflineId(null);
    }
  };

  const totalOfflineBytes = offlineTracks.reduce((acc, t) => acc + t.size, 0);

  return (
    <section className="mw-page-enter mx-auto w-full max-w-6xl space-y-7 px-4 py-8 pb-32 sm:px-6 sm:py-10 lg:px-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#7dd3fc]">
            <Library className="h-4 w-4" />
            Your collection
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Library
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-white/60">
            Liked songs, custom playlists, saved releases, and offline audio saved on this device.
          </p>
        </div>

        {likedTracks.length > 0 && (
          <button
            type="button"
            onClick={() =>
              playTrack(likedTracks[0], likedTracks, {
                expand: true,
                navigate: true,
              })
            }
            className="mw-interactive apple-glass-cta inline-flex w-fit items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <Play className="h-4 w-4 fill-current" />
            Play Liked Songs ({likedTracks.length})
          </button>
        )}
      </div>

      {/* Segmented Tabs */}
      <div className="apple-glass-pill grid grid-cols-2 sm:inline-flex items-center gap-1 rounded-2xl sm:rounded-full p-1">
        {(
          [
            { id: "liked", label: `Liked (${likedTracks.length})`, icon: Heart },
            { id: "playlists", label: `Playlists (${playlists.length})`, icon: ListMusic },
            { id: "saved", label: `Saved (${savedCollections.length})`, icon: Bookmark },
            { id: "offline", label: `Offline (${offlineTracks.length})`, icon: HardDriveDownload },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`mw-interactive inline-flex h-9 items-center justify-center gap-1.5 rounded-xl sm:rounded-full px-3.5 text-xs font-semibold transition ${
                active
                  ? "apple-glass-pill-active text-white"
                  : "text-white/60 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#7dd3fc]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "liked" && (
        <div className="space-y-3">
          {likedTracks.length === 0 ? (
            <div className="apple-glass rounded-3xl p-8 sm:p-10 text-center space-y-4">
              <p className="text-sm text-white/60">
                No liked tracks yet. Tap the heart icon on any song to save it here.
              </p>
              <Link
                href="/search"
                className="mw-interactive apple-glass-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <Compass className="h-4 w-4" />
                Explore Music
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {likedTracks.map((track, i) => (
                <TrackListRow
                  key={track.id}
                  track={track}
                  index={i}
                  queueContext={likedTracks}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "playlists" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreatePlaylist}
            className="apple-glass flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="Create a new playlist (e.g. Late Night Drive)..."
              className="apple-glass-input h-10 flex-1 rounded-full px-4 text-sm text-white placeholder-white/40"
            />
            <button
              type="submit"
              disabled={!newPlaylistName.trim()}
              className="mw-interactive apple-glass-cta inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              Create Playlist
            </button>
          </form>

          {playlists.length === 0 ? (
            <div className="apple-glass rounded-3xl p-8 text-center text-sm text-white/60">
              No custom playlists yet. Create one above or click <strong className="text-white">+</strong> on any track.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {playlists.map((pl) => {
                const cover = pl.tracks[0]?.thumbnail || "";
                return (
                  <div
                    key={pl.id}
                    className="apple-glass flex flex-col justify-between gap-4 rounded-2xl p-4"
                  >
                    <Link
                      href={`/playlist/${encodeURIComponent(pl.id)}`}
                      className="flex items-center gap-3.5 min-w-0 group"
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white/[0.05] flex items-center justify-center">
                        {cover ? (
                          <img
                            src={cover}
                            alt={pl.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ListMusic className="h-6 w-6 text-[#7dd3fc]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-white group-hover:text-[#7dd3fc]">
                          {pl.name}
                        </h3>
                        <p className="mt-0.5 font-mono text-xs text-white/55">
                          {pl.tracks.length}{" "}
                          {pl.tracks.length === 1 ? "track" : "tracks"}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2">
                      {pl.tracks.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            playTrack(pl.tracks[0], pl.tracks, {
                              expand: false,
                              navigate: false,
                            })
                          }
                          className="mw-interactive apple-glass-pill inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.14]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current text-[#7dd3fc]" />
                          Play Mix
                        </button>
                      )}
                      <Link
                        href={`/playlist/${encodeURIComponent(pl.id)}`}
                        className="mw-interactive apple-glass-pill inline-flex flex-1 items-center justify-center rounded-full px-3 py-2 text-xs font-semibold text-white/80 hover:text-white"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteUserPlaylist(pl.id)}
                        aria-label={`Delete ${pl.name}`}
                        className="mw-interactive apple-glass-pill inline-flex items-center justify-center rounded-full p-2 text-white/60 hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "saved" && (
        <div>
          {savedCollections.length === 0 ? (
            <div className="apple-glass rounded-3xl p-8 text-center text-sm text-white/60">
              Save albums, playlists, or follow artists to access them quickly here.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {savedCollections.map((item) => (
                <div
                  key={item.id}
                  className="apple-glass group relative flex flex-col overflow-hidden rounded-2xl p-3"
                >
                  <Link href={item.href} className="space-y-2.5">
                    <div
                      className={`aspect-square w-full overflow-hidden border border-white/15 bg-white/[0.04] ${
                        item.kind === "artist" ? "rounded-full" : "rounded-xl"
                      }`}
                    >
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div>
                      <p className="truncate text-xs sm:text-sm font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-white/55 capitalize">
                        {item.kind} {item.subtitle ? `· ${item.subtitle}` : ""}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleSaveCollection(item)}
                    aria-label={`Remove ${item.title}`}
                    className="mt-2 self-end rounded-full p-1.5 text-white/45 hover:bg-red-500/15 hover:text-red-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "offline" && (
        <div className="space-y-4">
          {offlineTracks.length > 0 && (
            <div className="apple-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-white/70">
              <Music2 className="h-3.5 w-3.5 text-[#7dd3fc]" />
              {offlineTracks.length}{" "}
              {offlineTracks.length === 1 ? "track" : "tracks"} ·{" "}
              {formatBytes(totalOfflineBytes)} stored locally
            </div>
          )}

          {offlineLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div key={i} className="apple-glass h-28 rounded-2xl" />
              ))}
            </div>
          ) : offlineTracks.length === 0 ? (
            <div className="apple-glass rounded-3xl p-8 sm:p-10 text-center space-y-4">
              <p className="text-sm text-white/60">
                No offline audio saved yet. Explore <strong className="text-white">Free Audio (Audius)</strong> tracks and tap the download icon to store MP3s for offline listening.
              </p>
              <Link
                href="/search?filter=audius"
                className="mw-interactive apple-glass-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <Compass className="h-4 w-4" />
                Browse Free Offline Audio
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {offlineTracks.map((item) => {
                const isBusy = busyOfflineId === item.id;
                return (
                  <div
                    key={item.id}
                    className="apple-glass flex flex-col justify-between gap-4 rounded-2xl p-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handlePlayOffline(item)}
                        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white/[0.05] group"
                      >
                        {item.thumbnail && (
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition">
                          <Play className="h-4 w-4 fill-current text-white" />
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-[#7dd3fc]">
                          {item.artist}
                        </p>
                        <p className="font-mono text-[10px] text-white/45">
                          {formatBytes(item.size)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlayOffline(item)}
                        className="mw-interactive apple-glass-cta inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Play
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleExportOffline(item.id)}
                        className="mw-interactive apple-glass-pill inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.14]"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ArrowDownToLine className="h-3.5 w-3.5 text-[#7dd3fc]" />
                        )}
                        Save File
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeOfflineTrack(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="mw-interactive apple-glass-pill inline-flex items-center justify-center rounded-full p-2 text-white/60 hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
