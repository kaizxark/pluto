"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Compass,
  Heart,
  History,
  ListMusic,
  LogOut,
  Play,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";
import {
  clearListeningHistory,
  getLikedTracks,
  getListeningHistory,
  getPlutoPreferences,
  getUserPlaylists,
  LIBRARY_UPDATED_EVENT,
  removeListeningHistoryItem,
  savePlutoPreferences,
  type ListeningHistoryItem,
  type PlutoPreferences,
} from "@/lib/library-storage";

const GENRE_OPTIONS = [
  "Pop",
  "Hip-Hop",
  "R&B",
  "Electronic",
  "Rock",
  "Indie",
  "K-Pop",
  "Bollywood",
  "Chill",
  "Workout",
  "Focus",
  "Party",
  "Jazz",
  "Classical",
];

type ProfileTab = "overview" | "history" | "preferences";

function formatRelativeTime(ts: number): string {
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

export default function ProfileClient() {
  const { user, signOut } = useAuth();
  const { playTrack } = useGlobalPlayer();
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [history, setHistory] = useState<ListeningHistoryItem[]>([]);
  const [likedCount, setLikedCount] = useState(0);
  const [playlistCount, setPlaylistCount] = useState(0);
  const [prefs, setPrefs] = useState<PlutoPreferences>({
    displayName: "Listener",
    favoriteGenres: [],
    preferredMode: "song",
    autoplayRadio: true,
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const sync = () => {
      setHistory(getListeningHistory(24));
      setLikedCount(getLikedTracks().length);
      setPlaylistCount(getUserPlaylists().length);
      setPrefs(getPlutoPreferences());
    };
    sync();
    window.addEventListener(LIBRARY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, sync);
  }, []);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    prefs.displayName ||
    "Listener";

  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;

  const latest = history[0] || null;
  const heroBackdrop = latest?.track.thumbnail || null;

  const toggleGenre = (genre: string) => {
    setPrefs((prev) => ({
      ...prev,
      favoriteGenres: prev.favoriteGenres.includes(genre)
        ? prev.favoriteGenres.filter((g) => g !== genre)
        : [...prev.favoriteGenres, genre],
    }));
  };

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    savePlutoPreferences(prefs);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="mw-page-enter mx-auto w-full min-w-0 max-w-6xl space-y-7 px-4 py-6 pb-32 sm:px-6 sm:py-8 sm:pb-24 lg:px-8">
      {/* Liquid Glass Header */}
      <section className="apple-glass-elevated relative overflow-hidden rounded-3xl">
        {heroBackdrop ? (
          <img
            src={heroBackdrop}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#38bdf8]/12 blur-3xl"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070c]/90 via-[#05070c]/55 to-transparent"
        />

        <div className="relative z-10 flex flex-col justify-between gap-5 p-5 sm:p-7 md:flex-row md:items-end">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover border border-white/20 shadow-2xl shrink-0"
              />
            ) : (
              <div className="apple-glass-pill flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl text-2xl sm:text-3xl font-bold text-white shadow-2xl">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <h1 className="truncate text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-[#f8fafc]">
                {displayName}
              </h1>
              <p className="text-xs font-medium text-white/75 leading-relaxed">
                {[
                  `${history.length} played`,
                  `${likedCount} liked`,
                  `${playlistCount} playlists`,
                  `${prefs.preferredMode.toUpperCase()} mode`,
                ].join(" · ")}
              </p>
            </div>
          </div>

          {user && (
            <button
              type="button"
              onClick={signOut}
              className="mw-interactive apple-glass-pill inline-flex shrink-0 self-start md:self-auto items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white/80 hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          )}
        </div>
      </section>

      {/* Segmented Switcher */}
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div
          role="tablist"
          aria-label="Profile sections"
          className="apple-glass-pill grid w-full grid-cols-3 sm:inline-flex sm:w-auto items-center gap-1 rounded-full p-1"
        >
          {(
            [
              { id: "overview", label: "Overview", icon: Sparkles },
              { id: "history", label: "History", icon: History },
              { id: "preferences", label: "Taste & Audio", icon: SlidersHorizontal },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`mw-interactive inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-4 text-xs font-semibold transition ${
                  active
                    ? "apple-glass-pill-active text-white"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <Link
          href="/search"
          className="hidden sm:inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-white/75 hover:text-white transition"
        >
          <Compass className="h-3.5 w-3.5 text-[#7dd3fc]" />
          Discover music
        </Link>
      </div>

      {activeTab === "overview" && (
        <div className="space-y-8">
          {latest ? (
            <div className="apple-glass group relative overflow-hidden rounded-2xl p-4 sm:p-5">
              {latest.track.thumbnail && (
                <img
                  src={latest.track.thumbnail}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-xl"
                />
              )}
              <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center">
                {latest.track.thumbnail && (
                  <img
                    src={latest.track.thumbnail}
                    alt={latest.track.title}
                    className="h-24 w-24 shrink-0 rounded-xl object-cover border border-white/15"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/60">
                    <Clock className="h-3 w-3 text-[#7dd3fc]" />
                    Played {formatRelativeTime(latest.updatedAt)}
                  </span>
                  <h2 className="truncate text-lg font-bold text-[#f8fafc]">
                    {latest.track.title}
                  </h2>
                  <p className="truncate text-xs text-[#7dd3fc]">
                    {latest.track.artists.map((a) => a.name).join(", ")}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        playTrack(
                          latest.track,
                          history.map((h) => h.track),
                          { expand: true, navigate: true }
                        )
                      }
                      className="mw-interactive apple-glass-cta inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Resume Track
                    </button>
                    <Link
                      href="/library"
                      className="mw-interactive apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <Heart className="h-3.5 w-3.5 text-[#7dd3fc]" />
                      Open Library
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="apple-glass rounded-3xl p-8 text-center space-y-4">
              <p className="text-sm text-white/65">
                Start playing any track to build your personal listening profile and instant resume queue.
              </p>
              <Link
                href="/"
                className="mw-interactive apple-glass-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <Compass className="h-4 w-4" />
                Explore Pluto
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Link
              href="/library"
              className="apple-glass flex items-center gap-3.5 rounded-2xl p-4 transition hover:border-white/25"
            >
              <div className="apple-glass-pill flex h-11 w-11 items-center justify-center rounded-xl text-[#7dd3fc]">
                <Heart className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-bold text-white">{likedCount}</p>
                <p className="text-xs text-white/55">Liked Songs</p>
              </div>
            </Link>
            <Link
              href="/library"
              className="apple-glass flex items-center gap-3.5 rounded-2xl p-4 transition hover:border-white/25"
            >
              <div className="apple-glass-pill flex h-11 w-11 items-center justify-center rounded-xl text-[#7dd3fc]">
                <ListMusic className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-bold text-white">{playlistCount}</p>
                <p className="text-xs text-white/55">Custom Playlists</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setActiveTab("preferences")}
              className="apple-glass flex items-center gap-3.5 rounded-2xl p-4 text-left transition hover:border-white/25"
            >
              <div className="apple-glass-pill flex h-11 w-11 items-center justify-center rounded-xl text-[#7dd3fc]">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-bold text-white">
                  {prefs.favoriteGenres.length}
                </p>
                <p className="text-xs text-white/55">Pinned Genres</p>
              </div>
            </button>
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-semibold text-white">
              Recently Played
            </h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => clearListeningHistory()}
                className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white/75 hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear all
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="apple-glass rounded-2xl p-8 text-center text-sm text-white/60">
              No listening history recorded yet.
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="apple-glass flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() =>
                      playTrack(
                        item.track,
                        history.map((h) => h.track),
                        { expand: false, navigate: false }
                      )
                    }
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    {item.track.thumbnail && (
                      <img
                        src={item.track.thumbnail}
                        alt={item.track.title}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {item.track.title}
                      </p>
                      <p className="truncate text-xs text-white/55">
                        {item.track.artists.map((a) => a.name).join(", ")} ·{" "}
                        {formatRelativeTime(item.updatedAt)}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeListeningHistoryItem(item.id)}
                    aria-label="Remove from history"
                    className="rounded-full p-2 text-white/45 hover:bg-red-500/15 hover:text-red-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "preferences" && (
        <form
          onSubmit={handleSavePrefs}
          className="apple-glass space-y-6 rounded-3xl p-5 sm:p-7"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="pluto-display-name"
                className="block text-xs font-semibold text-white/70"
              >
                Display Name
              </label>
              <input
                id="pluto-display-name"
                type="text"
                value={prefs.displayName}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, displayName: e.target.value }))
                }
                className="apple-glass-input h-11 w-full rounded-xl px-4 text-sm text-white"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-white/70">
                Default Player View
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(["song", "video"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, preferredMode: m }))}
                    className={`h-11 rounded-xl text-xs font-bold capitalize transition ${
                      prefs.preferredMode === m
                        ? "apple-glass-pill-active text-white"
                        : "apple-glass-pill text-white/60 hover:text-white"
                    }`}
                  >
                    {m} Mode
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-white/70">
              Favourite Genres &amp; Moods (powers Home recommendations)
            </span>
            <div className="flex flex-wrap gap-2">
              {GENRE_OPTIONS.map((g) => {
                const active = prefs.favoriteGenres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGenre(g)}
                    className={`mw-interactive rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "apple-glass-pill-active text-white"
                        : "apple-glass-pill text-white/60 hover:text-white"
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 cursor-pointer">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-white">
                Infinite Autoplay Radio
              </p>
              <p className="text-[11px] text-white/55">
                Automatically queue and play similar songs when your queue ends.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.autoplayRadio}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, autoplayRadio: e.target.checked }))
              }
              className="h-4 w-4 accent-[#38bdf8]"
            />
          </label>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="mw-interactive apple-glass-cta inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold"
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved
                </>
              ) : (
                "Save Preferences"
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
