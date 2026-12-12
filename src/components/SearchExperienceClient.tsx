"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, Play, Search, Sparkles, X } from "lucide-react";
import MusicCard from "@/components/MusicCard";
import type {
  MusicCardItem,
  MusicTrack,
  SearchFilter,
  SearchPageResult,
} from "@/lib/music-types";
import { setMusicPreviewsFromCards } from "@/lib/client-music-cache";
import { useGlobalPlayer } from "@/components/GlobalPlayerProvider";

const GENRES = [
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
  "Latin",
  "Metal",
];

const FILTERS: Array<{ id: SearchFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "songs", label: "Songs" },
  { id: "albums", label: "Albums" },
  { id: "artists", label: "Artists" },
  { id: "playlists", label: "Playlists" },
  { id: "audius", label: "Free Audio" },
  { id: "videos", label: "Music Videos" },
];

const clientCache = new Map<string, SearchPageResult>();

function cacheKeyOf(q: string, genre: string, filter: SearchFilter): string {
  return `${filter}::${genre.toLowerCase()}::${q.toLowerCase()}`;
}

export default function SearchExperienceClient({
  initialQuery = "",
  initialGenre = "",
  initialFilter = "all",
  initialData,
}: {
  initialQuery?: string;
  initialGenre?: string;
  initialFilter?: SearchFilter;
  initialData: SearchPageResult;
}) {
  const searchParams = useSearchParams();
  const { playTrack } = useGlobalPlayer();

  const urlQuery = (searchParams.get("q") ?? initialQuery).trim();
  const urlGenre = (searchParams.get("genre") ?? initialGenre).trim();
  const urlFilter = (searchParams.get("filter") as SearchFilter) || initialFilter;

  const [inputValue, setInputValue] = useState(urlGenre ? "" : urlQuery);
  const [activeQuery, setActiveQuery] = useState(urlGenre ? "" : urlQuery);
  const [activeGenre, setActiveGenre] = useState(urlGenre);
  const [activeFilter, setActiveFilter] = useState<SearchFilter>(urlFilter);

  const [results, setResults] = useState<MusicCardItem[]>(initialData.items);
  const [topResult, setTopResult] = useState<MusicCardItem | null>(
    initialData.topResult || null
  );
  const [continuation, setContinuation] = useState<string | null>(
    initialData.continuation || null
  );
  const [hasMore, setHasMore] = useState<boolean>(initialData.hasMore);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasError, setHasError] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqIdRef = useRef(0);
  const lastSigRef = useRef(
    `${urlFilter}::${urlQuery}::${urlGenre}`
  );

  useEffect(() => {
    if (initialData.items.length > 0) {
      setMusicPreviewsFromCards(initialData.items);
      clientCache.set(
        cacheKeyOf(initialQuery, initialGenre, initialFilter),
        initialData
      );
    }
  }, [initialData, initialQuery, initialGenre, initialFilter]);

  const executeSearch = useCallback(
    async (opts: {
      q?: string;
      genre?: string;
      filter?: SearchFilter;
      syncUrl?: boolean;
    }) => {
      const nextQ = (opts.q ?? "").trim();
      const nextGenre = (opts.genre ?? "").trim();
      const nextFilter = opts.filter ?? "all";

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      abortRef.current?.abort();

      const reqId = ++reqIdRef.current;
      lastSigRef.current = `${nextFilter}::${nextQ}::${nextGenre}`;
      setHasError(false);

      if (opts.syncUrl !== false) {
        const params = new URLSearchParams();
        if (nextGenre) params.set("genre", nextGenre);
        else if (nextQ) params.set("q", nextQ);
        if (nextFilter !== "all") params.set("filter", nextFilter);
        const qs = params.toString();
        window.history.replaceState(null, "", qs ? `/search?${qs}` : "/search");
      }

      setActiveFilter(nextFilter);
      if (nextGenre) {
        setActiveGenre(nextGenre);
        setActiveQuery("");
      } else {
        setActiveQuery(nextQ);
        setActiveGenre("");
      }

      const key = cacheKeyOf(nextQ, nextGenre, nextFilter);
      const hit = clientCache.get(key);
      if (hit) {
        setResults(hit.items);
        setTopResult(hit.topResult || null);
        setContinuation(hit.continuation || null);
        setHasMore(hit.hasMore);
        setLoading(false);
        return;
      }

      setResults([]);
      setTopResult(null);
      setLoading(true);

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const params = new URLSearchParams({ filter: nextFilter });
        if (nextQ) params.set("q", nextQ);
        if (nextGenre) params.set("genre", nextGenre);

        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as SearchPageResult;
        if (reqIdRef.current !== reqId) return;

        setMusicPreviewsFromCards(data.items);
        clientCache.set(key, data);
        setResults(data.items);
        setTopResult(data.topResult || null);
        setContinuation(data.continuation || null);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        if (reqIdRef.current !== reqId) return;
        setHasError(true);
      } finally {
        if (reqIdRef.current === reqId) setLoading(false);
      }
    },
    []
  );

  const loadMore = useCallback(async () => {
    if (!hasMore || !continuation || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        filter: activeFilter,
        continuation,
      });
      if (activeQuery) params.set("q", activeQuery);
      if (activeGenre) params.set("genre", activeGenre);

      const res = await fetch(`/api/search?${params.toString()}`);
      if (!res.ok) throw new Error("Failed");
      const data = (await res.json()) as SearchPageResult;

      setResults((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        const merged = [
          ...prev,
          ...data.items.filter((i) => !seen.has(i.id)),
        ];
        clientCache.set(
          cacheKeyOf(activeQuery, activeGenre, activeFilter),
          {
            items: merged,
            topResult,
            continuation: data.continuation,
            hasMore: data.hasMore,
          }
        );
        return merged;
      });
      setContinuation(data.continuation || null);
      setHasMore(Boolean(data.hasMore));
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }, [
    hasMore,
    continuation,
    loadingMore,
    activeFilter,
    activeQuery,
    activeGenre,
    topResult,
  ]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || loading || loadingMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void loadMore();
      },
      { rootMargin: "500px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, loadMore]);

  useEffect(() => {
    const sig = `${urlFilter}::${urlQuery}::${urlGenre}`;
    if (sig === lastSigRef.current) return;
    setInputValue(urlGenre ? "" : urlQuery);
    void executeSearch({
      q: urlGenre ? "" : urlQuery,
      genre: urlGenre,
      filter: urlFilter,
      syncUrl: false,
    });
  }, [urlQuery, urlGenre, urlFilter, executeSearch]);

  const handleInputChange = (val: string) => {
    setInputValue(val);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const trimmed = val.trim();
    if (!trimmed) {
      if (!activeGenre) {
        void executeSearch({ filter: activeFilter });
      }
      return;
    }
    debounceRef.current = setTimeout(() => {
      void executeSearch({ q: trimmed, filter: activeFilter });
    }, 260);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    inputRef.current?.blur();
    const trimmed = inputValue.trim();
    void executeSearch({ q: trimmed, filter: activeFilter });
  };

  const queueTracks = results
    .map((r) => r.track)
    .filter((t): t is MusicTrack => Boolean(t));

  return (
    <div className="mw-page-enter w-full space-y-6 px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-10 xl:px-14">
      <div className="relative w-full max-w-2xl">
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <Search className="pointer-events-none absolute left-4 z-10 h-4 w-4 text-white/55" />
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Search songs, artists, albums, playlists..."
            className="apple-glass-input h-12 w-full rounded-full pl-11 pr-28 text-sm font-medium text-[#f8fafc] placeholder-white/40"
          />
          {loading ? (
            <Loader2 className="absolute right-[88px] z-10 h-4 w-4 animate-spin text-[#7dd3fc]" />
          ) : inputValue ? (
            <button
              type="button"
              onClick={() => {
                setInputValue("");
                void executeSearch({ filter: activeFilter });
                inputRef.current?.focus();
              }}
              className="absolute right-[84px] z-10 rounded-full p-1.5 text-white/55 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="submit"
            className="mw-interactive apple-glass-cta absolute right-1.5 z-10 rounded-full px-4 py-2 text-xs font-bold transition"
          >
            Search
          </button>
        </form>
      </div>

      {/* Filter Pills */}
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {FILTERS.map((f) => {
          const active = activeFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() =>
                void executeSearch({
                  q: activeQuery,
                  genre: activeGenre,
                  filter: f.id,
                })
              }
              className={`mw-interactive shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "apple-glass-pill-active text-white"
                  : "apple-glass-pill text-white/65 hover:bg-white/[0.12] hover:text-white"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {activeGenre ? (
            <Sparkles className="h-5 w-5 text-[#7dd3fc]" />
          ) : (
            <Search className="h-5 w-5 text-[#7dd3fc]" />
          )}
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#f8fafc]">
            {activeGenre
              ? `${activeGenre} Mixes & Hits`
              : activeQuery
                ? `Results for "${activeQuery}"`
                : "Discover Music"}
          </h1>
        </div>
        {!loading && results.length > 0 && (
          <span className="font-mono text-xs text-white/55">
            {results.length} results
          </span>
        )}
      </div>

      {/* Mood & Genre Pills */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {GENRES.map((g) => {
          const isCurrent =
            activeGenre && g.toLowerCase() === activeGenre.toLowerCase();
          return (
            <button
              key={g}
              type="button"
              onClick={() => {
                setInputValue("");
                if (isCurrent) {
                  void executeSearch({ filter: activeFilter });
                } else {
                  void executeSearch({ genre: g, filter: activeFilter });
                }
              }}
              className={`mw-interactive shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                isCurrent
                  ? "apple-glass-pill-active text-white"
                  : "apple-glass-pill text-white/65 hover:bg-white/[0.12] hover:text-white"
              }`}
            >
              {g}
            </button>
          );
        })}
      </div>

      {/* Top Result Spotlight */}
      {!loading && topResult && (
        <div className="apple-glass relative overflow-hidden rounded-3xl p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href={topResult.href}
              className="flex items-center gap-4 min-w-0 group"
            >
              {topResult.image && (
                <img
                  src={topResult.image}
                  alt={topResult.title}
                  className={`h-20 w-20 sm:h-24 sm:w-24 shrink-0 object-cover border border-white/15 shadow-xl ${
                    topResult.kind === "artist" ? "rounded-full" : "rounded-2xl"
                  }`}
                />
              )}
              <div className="min-w-0 space-y-1">
                <span className="apple-glass-pill inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                  Top Result · {topResult.badge || topResult.kind}
                </span>
                <h2 className="truncate text-lg sm:text-2xl font-bold text-[#f8fafc] group-hover:text-white">
                  {topResult.title}
                </h2>
                <p className="truncate text-xs sm:text-sm text-white/60">
                  {topResult.subtitle}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              {topResult.track ? (
                <button
                  type="button"
                  onClick={() =>
                    playTrack(topResult.track!, queueTracks, {
                      expand: true,
                      navigate: true,
                    })
                  }
                  className="mw-interactive apple-glass-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play Now
                </button>
              ) : (
                <Link
                  href={topResult.href}
                  className="mw-interactive apple-glass-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
                >
                  Open {topResult.kind}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 animate-pulse">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-square w-full rounded-2xl bg-white/[0.06]" />
              <div className="h-3.5 w-3/4 rounded bg-white/[0.06]" />
            </div>
          ))}
        </div>
      ) : hasError ? (
        <div className="apple-glass rounded-2xl border-red-500/30 p-8 text-center text-sm text-red-200">
          Search could not reach the music catalog right now. Please try again.
        </div>
      ) : results.length === 0 ? (
        <div className="apple-glass rounded-2xl p-10 sm:p-12 text-center text-sm text-white/60">
          {activeQuery
            ? `No music found matching "${activeQuery}". Try another artist, song, or filter.`
            : "Pick a genre or search for any artist, song, album, or playlist."}
        </div>
      ) : (
        <>
          <div
            key={`${activeFilter}:${activeGenre}:${activeQuery}`}
            className="mw-reveal-grid grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7"
          >
            {results.map((item) => (
              <MusicCard
                key={`${item.kind}-${item.id}`}
                item={item}
                queueContext={queueTracks}
              />
            ))}
          </div>

          <div ref={sentinelRef} className="flex min-h-12 justify-center py-5">
            {loadingMore ? (
              <span
                role="status"
                className="inline-flex items-center gap-2 text-xs text-white/55"
              >
                <Loader2 className="h-4 w-4 animate-spin text-[#7dd3fc]" />
                Loading more music
              </span>
            ) : hasMore ? (
              <span className="sr-only">Scroll for more music</span>
            ) : (
              <span className="text-xs text-white/40">
                End of results
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
