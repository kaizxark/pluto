"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  Maximize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import PlutoMediaEngine, {
  type PlaybackSnapshot,
  type PlutoMediaController,
} from "@/components/PlutoMediaEngine";
import type { MusicTrack, TrackPlaySession } from "@/lib/music-types";
import {
  getCachedTrackSession,
  prefetchTrackSession,
  setCachedTrackSession,
} from "@/lib/client-music-cache";
import {
  getPlutoPreferences,
  isTrackLiked,
  LIBRARY_UPDATED_EVENT,
  recordListeningHistory,
  toggleLikeTrack,
} from "@/lib/library-storage";

export type PlayerMode = "expanded" | "mini" | "closed";
export type RepeatMode = "off" | "all" | "one";

interface GlobalPlayerContextValue {
  session: TrackPlaySession | null;
  mode: PlayerMode;
  visualMode: PlayerMode;
  playbackMode: "song" | "video";
  playback: PlaybackSnapshot;
  shuffle: boolean;
  repeatMode: RepeatMode;
  autoRadio: boolean;
  isSwitchingTrack: boolean;
  switchError: string | null;
  setPlaybackMode: (m: "song" | "video") => void;
  setAutoRadio: React.Dispatch<React.SetStateAction<boolean>>;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  openResolvedSession: (data: TrackPlaySession, expand?: boolean) => void;
  playTrack: (
    track: MusicTrack,
    customQueue?: MusicTrack[],
    opts?: { expand?: boolean; navigate?: boolean }
  ) => void;
  switchTrackById: (id: string, fallbackTrack?: MusicTrack) => Promise<void>;
  addToQueue: (track: MusicTrack) => void;
  togglePlay: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  minimizePlayer: () => void;
  expandPlayer: () => void;
  closePlayer: () => void;
}

const DEFAULT_SNAPSHOT: PlaybackSnapshot = {
  playing: false,
  buffering: false,
  currentTime: 0,
  duration: 0,
  volume: 85,
  muted: false,
  needsTap: false,
};

const GlobalPlayerContext = createContext<GlobalPlayerContextValue | null>(null);

function computeMiniRect() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 640;
  const width = isMobile ? Math.min(vw - 24, 440) : 412;
  const height = isMobile ? 76 : 82;
  const left = isMobile
    ? Math.round((vw - width) / 2)
    : Math.max(16, vw - width - 20);
  const top = Math.max(64, vh - height - (isMobile ? 78 : 84));
  return { left, top, width, height };
}

export function GlobalPlayerProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();

  const [session, setSession] = useState<TrackPlaySession | null>(null);
  const [mode, setMode] = useState<PlayerMode>("closed");
  const [playbackMode, setPlaybackMode] = useState<"song" | "video">("song");
  const [playback, setPlayback] = useState<PlaybackSnapshot>(DEFAULT_SNAPSHOT);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [autoRadio, setAutoRadio] = useState(true);
  const [isSwitchingTrack, setIsSwitchingTrack] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const controllerRef = useRef<PlutoMediaController | null>(null);
  const switchControllerRef = useRef<AbortController | null>(null);
  const lastNonListenUrlRef = useRef<string>("/");
  const prevPathnameRef = useRef<string>(pathname);
  const minimizedFromListenRef = useRef<boolean>(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const prefs = getPlutoPreferences();
      setPlaybackMode(prefs.preferredMode);
      setAutoRadio(prefs.autoplayRadio);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const isOnListenPage = pathname.startsWith("/listen/");
  const visualMode: PlayerMode =
    !session || mode === "closed"
      ? "closed"
      : mode === "expanded" && isOnListenPage
        ? "expanded"
        : "mini";

  useEffect(() => {
    const prevPath = prevPathnameRef.current;
    prevPathnameRef.current = pathname;

    if (!pathname.startsWith("/listen/")) {
      const search = typeof window !== "undefined" ? window.location.search : "";
      lastNonListenUrlRef.current = `${pathname}${search}`;
      minimizedFromListenRef.current = false;

      if (prevPath.startsWith("/listen/") && session && mode === "expanded") {
        const timer = window.setTimeout(() => setMode("mini"), 0);
        return () => window.clearTimeout(timer);
      }
    }
  }, [pathname, session, mode]);

  useEffect(() => () => switchControllerRef.current?.abort(), []);

  useEffect(() => {
    if (!session?.track) return;
    setCachedTrackSession(session.track.id, session);
    recordListeningHistory(session.track);
  }, [session]);

  // Preload next track metadata + lyrics in background
  useEffect(() => {
    if (!session || session.queue.length < 2) return;
    const idx = session.queue.findIndex((t) => t.id === session.track.id);
    const nextItem =
      idx >= 0 && idx < session.queue.length - 1 ? session.queue[idx + 1] : null;
    if (!nextItem) return;

    const timer = window.setTimeout(() => {
      void prefetchTrackSession(nextItem.id, {
        title: nextItem.title,
        artist: nextItem.artists.map((a) => a.name).join(", "),
        image: nextItem.thumbnail,
      });
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [session]);

  const openResolvedSession = useCallback(
    (incoming: TrackPlaySession, expand = true) => {
      setCachedTrackSession(incoming.track.id, incoming);
      setSession((prev) => {
        if (prev && prev.track.id === incoming.track.id) {
          return {
            ...incoming,
            queue:
              incoming.queue.length > 1
                ? incoming.queue
                : prev.queue.length > 1
                  ? prev.queue
                  : incoming.queue,
          };
        }
        minimizedFromListenRef.current = false;
        setSwitchError(null);
        return incoming;
      });
      if (expand && !minimizedFromListenRef.current) {
        setMode("expanded");
      } else if (!expand) {
        setMode("mini");
      }
    },
    []
  );

  const hydrateSessionInBackground = useCallback(
    async (track: MusicTrack, preserveQueue?: MusicTrack[]) => {
      const cached = getCachedTrackSession(track.id);
      if (cached) {
        setSession((prev) => {
          if (!prev || prev.track.id !== track.id) return prev;
          return {
            ...cached,
            queue:
              preserveQueue && preserveQueue.length > 1
                ? preserveQueue
                : cached.queue,
          };
        });
        return;
      }

      const fetched = await prefetchTrackSession(track.id, {
        title: track.title,
        artist: track.artists.map((a) => a.name).join(", "),
        image: track.thumbnail,
      });
      if (!fetched) return;

      setSession((prev) => {
        if (!prev || prev.track.id !== track.id) return prev;
        return {
          ...fetched,
          queue:
            preserveQueue && preserveQueue.length > 1
              ? preserveQueue
              : fetched.queue,
        };
      });
    },
    []
  );

  const playTrack = useCallback(
    (
      track: MusicTrack,
      customQueue?: MusicTrack[],
      opts?: { expand?: boolean; navigate?: boolean }
    ) => {
      // Spotify behaviour: play starts audio in the miniplayer and keeps you on
      // the page you are browsing. Only the song page opens the full player.
      const shouldNavigate = opts?.navigate ?? false;
      const onListenPage = pathname.startsWith("/listen/");
      const shouldExpand = opts?.expand ?? onListenPage;
      const queue =
        customQueue && customQueue.length > 0
          ? customQueue.some((t) => t.id === track.id)
            ? customQueue
            : [track, ...customQueue]
          : [track];

      const cached = getCachedTrackSession(track.id);
      const initialSession: TrackPlaySession = cached
        ? {
            ...cached,
            track,
            queue: queue.length > 1 ? queue : cached.queue,
          }
        : {
            track,
            queue,
            relatedTracks: [],
            relatedPlaylists: [],
            lyrics: { synced: [], plain: null, source: "none" },
          };

      minimizedFromListenRef.current = !shouldExpand;
      setSwitchError(null);
      setSession(initialSession);
      setMode(shouldExpand ? "expanded" : "mini");

      if (!cached) {
        void hydrateSessionInBackground(
          track,
          queue.length > 1 ? queue : undefined
        );
      }

      if (shouldNavigate) {
        router.push(`/listen/${encodeURIComponent(track.id)}`);
      } else if (onListenPage) {
        window.history.replaceState(
          null,
          "",
          `/listen/${encodeURIComponent(track.id)}`
        );
      }
    },
    [hydrateSessionInBackground, router, pathname]
  );

  const switchTrackById = useCallback(
    async (id: string, fallbackTrack?: MusicTrack) => {
      if (!id) return;
      if (session?.track.id === id) {
        controllerRef.current?.togglePlay();
        return;
      }

      const queueTrack =
        session?.queue.find((t) => t.id === id) || fallbackTrack;
      const existingQueue = session?.queue;

      const cached = getCachedTrackSession(id);
      if (cached) {
        setSession({
          ...cached,
          queue:
            existingQueue && existingQueue.length > 1
              ? existingQueue
              : cached.queue,
        });
        if (typeof window !== "undefined" && pathname.startsWith("/listen/")) {
          window.history.replaceState(
            null,
            "",
            `/listen/${encodeURIComponent(id)}`
          );
        }
        return;
      }

      if (queueTrack) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                track: queueTrack,
                lyrics: { synced: [], plain: null, source: "none" },
              }
            : {
                track: queueTrack,
                queue: [queueTrack],
                relatedTracks: [],
                relatedPlaylists: [],
                lyrics: { synced: [], plain: null, source: "none" },
              }
        );
        if (typeof window !== "undefined" && pathname.startsWith("/listen/")) {
          window.history.replaceState(
            null,
            "",
            `/listen/${encodeURIComponent(id)}`
          );
        }
        void hydrateSessionInBackground(queueTrack, existingQueue);
        return;
      }

      switchControllerRef.current?.abort();
      const ctrl = new AbortController();
      switchControllerRef.current = ctrl;
      setIsSwitchingTrack(true);
      setSwitchError(null);

      try {
        const res = await fetch(`/api/track/${encodeURIComponent(id)}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error("Failed to load track");
        const nextSession = (await res.json()) as TrackPlaySession;
        if (ctrl.signal.aborted) return;
        setCachedTrackSession(id, nextSession);
        setSession(nextSession);
        if (typeof window !== "undefined" && pathname.startsWith("/listen/")) {
          window.history.replaceState(
            null,
            "",
            `/listen/${encodeURIComponent(id)}`
          );
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setSwitchError("Could not switch to that track.");
        }
      } finally {
        if (switchControllerRef.current === ctrl) {
          switchControllerRef.current = null;
          setIsSwitchingTrack(false);
        }
      }
    },
    [session, pathname, hydrateSessionInBackground]
  );

  const addToQueue = useCallback((track: MusicTrack) => {
    setSession((prev) => {
      if (!prev) {
        return {
          track,
          queue: [track],
          relatedTracks: [],
          relatedPlaylists: [],
          lyrics: { synced: [], plain: null, source: "none" },
        };
      }
      if (prev.queue.some((t) => t.id === track.id)) return prev;
      return {
        ...prev,
        queue: [...prev.queue, track],
      };
    });
    setMode((m) => (m === "closed" ? "mini" : m));
  }, []);

  const nextTrack = useCallback(() => {
    if (!session || session.queue.length === 0) return;
    const { queue, track } = session;
    const idx = queue.findIndex((t) => t.id === track.id);

    if (shuffle && queue.length > 1) {
      let pick = Math.floor(Math.random() * queue.length);
      if (pick === idx) pick = (idx + 1) % queue.length;
      void switchTrackById(queue[pick].id, queue[pick]);
      return;
    }

    if (idx >= 0 && idx < queue.length - 1) {
      const next = queue[idx + 1];
      void switchTrackById(next.id, next);
    } else if (repeatMode === "all" && queue.length > 0) {
      void switchTrackById(queue[0].id, queue[0]);
    }
  }, [session, shuffle, repeatMode, switchTrackById]);

  const prevTrack = useCallback(() => {
    if (!session || session.queue.length === 0) return;
    if (playback.currentTime > 4) {
      controllerRef.current?.seekTo(0);
      return;
    }
    const { queue, track } = session;
    const idx = queue.findIndex((t) => t.id === track.id);
    if (idx > 0) {
      const prev = queue[idx - 1];
      void switchTrackById(prev.id, prev);
    } else if (repeatMode === "all" && queue.length > 0) {
      const last = queue[queue.length - 1];
      void switchTrackById(last.id, last);
    }
  }, [session, playback.currentTime, repeatMode, switchTrackById]);

  const handleEnded = useCallback(() => {
    if (repeatMode === "one") {
      controllerRef.current?.seekTo(0);
      controllerRef.current?.play();
      return;
    }
    if (!autoRadio && repeatMode === "off") return;
    nextTrack();
  }, [repeatMode, autoRadio, nextTrack]);

  const minimizePlayer = useCallback(() => {
    if (!session) return;
    minimizedFromListenRef.current = true;
    setMode("mini");

    if (pathname.startsWith("/listen/")) {
      const target =
        lastNonListenUrlRef.current &&
        !lastNonListenUrlRef.current.startsWith("/listen/")
          ? lastNonListenUrlRef.current
          : "/";
      router.push(target);
    }
  }, [session, pathname, router]);

  const expandPlayer = useCallback(() => {
    if (!session) return;
    minimizedFromListenRef.current = false;
    setMode("expanded");
    if (!pathname.startsWith("/listen/")) {
      router.push(`/listen/${encodeURIComponent(session.track.id)}`);
    }
  }, [session, pathname, router]);

  const closePlayer = useCallback(() => {
    switchControllerRef.current?.abort();
    minimizedFromListenRef.current = false;
    setIsSwitchingTrack(false);
    setSwitchError(null);
    setMode("closed");
    setSession(null);
  }, []);

  const togglePlay = useCallback(() => controllerRef.current?.togglePlay(), []);
  const seekTo = useCallback((s: number) => controllerRef.current?.seekTo(s), []);
  const setVolume = useCallback((v: number) => controllerRef.current?.setVolume(v), []);
  const toggleMute = useCallback(() => controllerRef.current?.toggleMute(), []);
  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () =>
      setRepeatMode((r) =>
        r === "off" ? "all" : r === "all" ? "one" : "off"
      ),
    []
  );

  // Global keyboard shortcuts when not typing in inputs
  useEffect(() => {
    if (!session) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === "m") {
        toggleMute();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekTo(Math.min(playback.duration || 9999, playback.currentTime + 5));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekTo(Math.max(0, playback.currentTime - 5));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session, togglePlay, toggleMute, seekTo, playback.currentTime, playback.duration]);

  return (
    <GlobalPlayerContext.Provider
      value={{
        session,
        mode,
        visualMode,
        playbackMode,
        playback,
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
        playTrack,
        switchTrackById,
        addToQueue,
        togglePlay,
        seekTo,
        setVolume,
        toggleMute,
        nextTrack,
        prevTrack,
        minimizePlayer,
        expandPlayer,
        closePlayer,
      }}
    >
      {children}
      {session && visualMode !== "closed" && (
        <PersistentPlayerOverlay
          session={session}
          visualMode={visualMode}
          playbackMode={playbackMode}
          playback={playback}
          isSwitchingTrack={isSwitchingTrack}
          controllerRef={controllerRef}
          onPlaybackModeChange={setPlaybackMode}
          onPlaybackChange={setPlayback}
          onEnded={handleEnded}
          onMinimize={minimizePlayer}
          onExpand={expandPlayer}
          onClose={closePlayer}
          onPrevTrack={prevTrack}
          onNextTrack={nextTrack}
        />
      )}
    </GlobalPlayerContext.Provider>
  );
}

export function useGlobalPlayer() {
  const ctx = useContext(GlobalPlayerContext);
  if (!ctx) {
    throw new Error("useGlobalPlayer must be used within GlobalPlayerProvider");
  }
  return ctx;
}

interface OverlayProps {
  session: TrackPlaySession;
  visualMode: "expanded" | "mini";
  playbackMode: "song" | "video";
  playback: PlaybackSnapshot;
  isSwitchingTrack: boolean;
  controllerRef: React.RefObject<PlutoMediaController | null>;
  onPlaybackModeChange: (m: "song" | "video") => void;
  onPlaybackChange: (snap: PlaybackSnapshot) => void;
  onEnded: () => void;
  onMinimize: () => void;
  onExpand: () => void;
  onClose: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
}

function PersistentPlayerOverlay({
  session,
  visualMode,
  playbackMode,
  playback,
  isSwitchingTrack,
  controllerRef,
  onPlaybackModeChange,
  onPlaybackChange,
  onEnded,
  onMinimize,
  onExpand,
  onClose,
  onPrevTrack,
  onNextTrack,
}: OverlayProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const suppressMiniClickRef = useRef(false);
  const animateTimerRef = useRef<number | null>(null);
  const prevVisualModeRef = useRef<string>(visualMode);

  const [liked, setLiked] = useState(false);
  const scrollBaseRef = useRef(0);
  const scrollOffsetRef = useRef(0);

  useEffect(() => {
    const syncLiked = () => setLiked(isTrackLiked(session.track.id));
    syncLiked();
    window.addEventListener(LIBRARY_UPDATED_EVENT, syncLiked);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, syncLiked);
  }, [session.track.id]);

  const applyBoxGeometry = useCallback(
    (rect: { left: number; top: number; width: number; height: number }) => {
      const box = boxRef.current;
      if (!box) return;
      box.style.left = `${Math.round(rect.left)}px`;
      box.style.top = `${Math.round(rect.top)}px`;
      box.style.width = `${Math.round(rect.width)}px`;
      box.style.height = `${Math.round(rect.height)}px`;
      box.style.visibility = "visible";
      box.style.transform = "";
      scrollBaseRef.current = rect.top;
      scrollOffsetRef.current = 0;
    },
    []
  );

  // Scrolling only moves the player with a compositor transform. Before, every
  // scroll frame rewrote left/top/width/height and forced a full layout.
  const applyScrollOffset = useCallback(() => {
    const box = boxRef.current;
    if (!box || draggingRef.current) return;
    const slot = document.getElementById("pluto-player-slot");
    if (!slot) return;
    const delta = Math.round(
      slot.getBoundingClientRect().top - scrollBaseRef.current
    );
    if (delta === scrollOffsetRef.current) return;
    scrollOffsetRef.current = delta;
    box.style.transform = delta === 0 ? "" : `translate3d(0, ${delta}px, 0)`;
  }, []);

  const restoreScrollTransform = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const delta = scrollOffsetRef.current;
    box.style.transform = delta === 0 ? "" : `translate3d(0, ${delta}px, 0)`;
  }, []);

  useLayoutEffect(() => {
    const modeChanged = prevVisualModeRef.current !== visualMode;
    prevVisualModeRef.current = visualMode;

    const box = boxRef.current;
    if (!box) return;

    if (modeChanged) {
      box.style.transition =
        "left 280ms cubic-bezier(0.22,1,0.36,1), top 280ms cubic-bezier(0.22,1,0.36,1), width 280ms cubic-bezier(0.22,1,0.36,1), height 280ms cubic-bezier(0.22,1,0.36,1), transform 280ms cubic-bezier(0.22,1,0.36,1), opacity 220ms ease, border-radius 280ms ease";
      if (animateTimerRef.current !== null) {
        window.clearTimeout(animateTimerRef.current);
      }
      animateTimerRef.current = window.setTimeout(() => {
        if (boxRef.current && !draggingRef.current) {
          boxRef.current.style.transition = "none";
        }
      }, 300);
    }

    if (visualMode === "mini") {
      const syncMini = () => {
        if (!draggingRef.current) {
          applyBoxGeometry(computeMiniRect());
        }
      };
      syncMini();
      window.addEventListener("resize", syncMini);
      window.visualViewport?.addEventListener("resize", syncMini);
      return () => {
        window.removeEventListener("resize", syncMini);
        window.visualViewport?.removeEventListener("resize", syncMini);
      };
    }

    let ro: ResizeObserver | null = null;
    let mo: MutationObserver | null = null;
    let rafId: number | null = null;

    const syncExpanded = () => {
      if (draggingRef.current) return;
      const slot = document.getElementById("pluto-player-slot");
      if (!slot) {
        applyBoxGeometry(computeMiniRect());
        return;
      }
      const rect = slot.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        applyBoxGeometry(rect);
      }
    };

    const attachSlot = () => {
      const slot = document.getElementById("pluto-player-slot");
      if (!slot) return false;
      syncExpanded();
      ro?.disconnect();
      ro = new ResizeObserver(syncExpanded);
      ro.observe(slot);
      return true;
    };

    if (!attachSlot()) {
      syncExpanded();
      mo = new MutationObserver(() => {
        if (attachSlot()) {
          mo?.disconnect();
          mo = null;
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
      rafId = window.requestAnimationFrame(syncExpanded);
    }

    window.addEventListener("scroll", applyScrollOffset, { passive: true });
    window.addEventListener("resize", syncExpanded);
    window.visualViewport?.addEventListener("resize", syncExpanded);

    // Also watch the slot each frame so the player never lags behind a fast
    // flick, even when scroll events are coalesced or missed.
    let frame = 0;
    const follow = () => {
      applyScrollOffset();
      frame = window.requestAnimationFrame(follow);
    };
    frame = window.requestAnimationFrame(follow);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (frame) window.cancelAnimationFrame(frame);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener("scroll", applyScrollOffset);
      window.removeEventListener("resize", syncExpanded);
      window.visualViewport?.removeEventListener("resize", syncExpanded);
    };
  }, [visualMode, applyBoxGeometry, applyScrollOffset, session.track.id]);

  // Expanded swipe-down to minimize
  useEffect(() => {
    const box = boxRef.current;
    if (!box || visualMode !== "expanded") return;

    let startX = 0;
    let startY = 0;
    let localY = 0;
    let startTime = 0;
    let active = false;
    let locked = false;

    const resetTransform = (animate = true) => {
      draggingRef.current = false;
      box.style.transition = animate
        ? "transform 220ms cubic-bezier(0.22,1,0.36,1), border-radius 220ms ease"
        : "none";
      box.style.transform = "";
      box.style.borderRadius = "";
      restoreScrollTransform();
      if (animate) {
        window.setTimeout(() => {
          if (boxRef.current && !draggingRef.current) {
            boxRef.current.style.transition = "none";
          }
        }, 230);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const rect = box.getBoundingClientRect();
      if (t.clientY > rect.bottom - 56) return;
      startX = t.clientX;
      startY = t.clientY;
      localY = t.clientY - rect.top;
      startTime = Date.now();
      active = true;
      locked = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!active || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (!locked) {
        if (Math.hypot(dx, dy) < 10) return;
        const canDrag = localY <= 72 || window.scrollY <= 8;
        if (dy > 0 && dy > Math.abs(dx) * 1.15 && canDrag) {
          locked = true;
          draggingRef.current = true;
          box.style.transition = "none";
          box.style.transformOrigin = "center top";
        } else {
          active = false;
          return;
        }
      }

      if (locked) {
        e.preventDefault();
        const progress = Math.min(1, Math.max(0, dy / 220));
        const scale = 1 - progress * 0.42;
        box.style.transform = `translate3d(${Math.round(dx * 0.14)}px, ${Math.round(dy)}px, 0) scale(${scale.toFixed(3)})`;
        box.style.borderRadius = `${Math.round(16 + progress * 8)}px`;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!active) return;
      active = false;
      if (!locked) return;
      locked = false;
      const t = e.changedTouches[0];
      const dy = t ? t.clientY - startY : 0;
      const vy = dy / Math.max(1, Date.now() - startTime);

      if (dy > 75 || vy > 0.42) {
        resetTransform(false);
        onMinimize();
      } else {
        resetTransform(true);
      }
    };

    box.addEventListener("touchstart", onTouchStart, { passive: true });
    box.addEventListener("touchmove", onTouchMove, { passive: false });
    box.addEventListener("touchend", onTouchEnd, { passive: true });
    box.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      box.removeEventListener("touchstart", onTouchStart);
      box.removeEventListener("touchmove", onTouchMove);
      box.removeEventListener("touchend", onTouchEnd);
      box.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [visualMode, onMinimize, restoreScrollTransform]);

  const handlePointerStartMinimizeDrag = useCallback(
    (startX: number, startY: number) => {
      const box = boxRef.current;
      if (!box || visualMode !== "expanded") return;
      const startTime = Date.now();
      let locked = false;

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!locked) {
          if (Math.hypot(dx, dy) < 6) return;
          if (dy > 0) {
            locked = true;
            draggingRef.current = true;
            box.style.transition = "none";
            box.style.transformOrigin = "center top";
          } else {
            return;
          }
        }
        const progress = Math.min(1, Math.max(0, dy / 220));
        const scale = 1 - progress * 0.42;
        box.style.transform = `translate3d(${Math.round(dx * 0.14)}px, ${Math.round(dy)}px, 0) scale(${scale.toFixed(3)})`;
      };

      const onUp = (ev: PointerEvent) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        draggingRef.current = false;
        const dy = ev.clientY - startY;
        const vy = dy / Math.max(1, Date.now() - startTime);
        if (locked && (dy > 75 || vy > 0.42)) {
          box.style.transition = "none";
          box.style.transform = "";
          onMinimize();
        } else if (locked) {
          box.style.transition = "transform 220ms cubic-bezier(0.22,1,0.36,1)";
          box.style.transform = "";
          restoreScrollTransform();
          window.setTimeout(() => {
            if (boxRef.current && !draggingRef.current) {
              boxRef.current.style.transition = "none";
            }
          }, 230);
        }
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [visualMode, onMinimize, restoreScrollTransform]
  );

  // Miniplayer swipe-up expand / swipe-down dismiss
  useEffect(() => {
    const box = boxRef.current;
    if (!box || visualMode !== "mini") return;

    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let active = false;
    let moved = false;

    const resetMiniStyle = (animate = true) => {
      draggingRef.current = false;
      box.style.transition = animate
        ? "transform 200ms cubic-bezier(0.22,1,0.36,1), opacity 200ms ease"
        : "none";
      box.style.transform = "";
      box.style.opacity = "";
      if (animate) {
        window.setTimeout(() => {
          if (boxRef.current && !draggingRef.current) {
            boxRef.current.style.transition = "none";
          }
        }, 210);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      if ((e.target as HTMLElement | null)?.closest("button")) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = Date.now();
      active = true;
      moved = false;
      suppressMiniClickRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!active || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 8) {
        moved = true;
        suppressMiniClickRef.current = true;
        draggingRef.current = true;
        box.style.transition = "none";
      }
      if (!moved) return;
      e.preventDefault();
      box.style.transform = `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0)`;
      if (dy > 0 || Math.abs(dx) > Math.abs(dy)) {
        const dist = Math.max(Math.abs(dx), dy);
        box.style.opacity = String(Math.max(0.35, 1 - dist / 240));
      } else {
        box.style.opacity = "1";
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!active) return;
      active = false;
      if (!moved) return;
      const t = e.changedTouches[0];
      const dx = t ? t.clientX - startX : 0;
      const dy = t ? t.clientY - startY : 0;
      const elapsed = Math.max(1, Date.now() - startTime);
      const vx = dx / elapsed;
      const vy = dy / elapsed;

      if (dy < -42 || vy < -0.45) {
        resetMiniStyle(false);
        onExpand();
      } else if (
        dy > 42 ||
        Math.abs(dx) > 90 ||
        vy > 0.45 ||
        Math.abs(vx) > 0.55
      ) {
        resetMiniStyle(false);
        onClose();
      } else {
        resetMiniStyle(true);
      }
      window.setTimeout(() => {
        suppressMiniClickRef.current = false;
      }, 60);
    };

    box.addEventListener("touchstart", onTouchStart, { passive: true });
    box.addEventListener("touchmove", onTouchMove, { passive: false });
    box.addEventListener("touchend", onTouchEnd, { passive: true });
    box.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      box.removeEventListener("touchstart", onTouchStart);
      box.removeEventListener("touchmove", onTouchMove);
      box.removeEventListener("touchend", onTouchEnd);
      box.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [visualMode, onExpand, onClose]);

  const { track } = session;
  const artistNames = track.artists.map((a) => a.name).join(", ");
  const progressPct =
    playback.duration > 0
      ? Math.min(100, Math.max(0, (playback.currentTime / playback.duration) * 100))
      : 0;
  const isMini = visualMode === "mini";

  const handleMiniExpandClick = () => {
    if (suppressMiniClickRef.current) return;
    onExpand();
  };

  return (
    <div
      ref={boxRef}
      role={isMini ? "region" : undefined}
      aria-label={isMini ? "Miniplayer" : undefined}
      style={{ visibility: "hidden" }}
      className={`fixed z-40 will-change-transform overflow-hidden ${
        isMini
          ? "apple-glass-elevated rounded-2xl shadow-[0_22px_55px_rgba(0,0,0,0.72)] ring-1 ring-white/15"
          : "rounded-2xl"
      }`}
    >
      <div className="relative flex h-full w-full items-stretch">
        <PlutoMediaEngine
          track={track}
          playbackMode={playbackMode}
          onPlaybackModeChange={onPlaybackModeChange}
          mini={isMini}
          isSwitching={isSwitchingTrack}
          onEnded={onEnded}
          onPrevTrack={onPrevTrack}
          onNextTrack={onNextTrack}
          onMinimize={onMinimize}
          onExpand={handleMiniExpandClick}
          onPlaybackChange={onPlaybackChange}
          onPointerStartMinimizeDrag={handlePointerStartMinimizeDrag}
          controllerRef={controllerRef}
        />

        {isMini && (
          <div className="flex flex-1 min-w-0 items-center justify-between gap-2 px-3 py-2">
            <button
              type="button"
              onClick={handleMiniExpandClick}
              className="flex-1 min-w-0 text-left focus:outline-none"
              aria-label={`Open ${track.title}`}
            >
              <p className="truncate text-xs font-semibold text-[#f8fafc]">
                {track.title}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-white/60">
                <span className="text-[#d9f45f]">{artistNames}</span>
              </p>
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const nowLiked = toggleLikeTrack(track);
                  setLiked(nowLiked);
                }}
                aria-label={liked ? "Unlike song" : "Like song"}
                className={`mw-interactive hidden sm:flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/[0.12] ${
                  liked ? "text-[#d9f45f]" : "text-white/65 hover:text-white"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrevTrack();
                }}
                aria-label="Previous track"
                className="mw-interactive hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/[0.12] hover:text-white"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  controllerRef.current?.togglePlay();
                }}
                aria-label={playback.playing ? "Pause" : "Play"}
                className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full bg-[#d9f45f] text-[#0b0b0c] transition hover:brightness-105"
              >
                {playback.playing ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                )}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNextTrack();
                }}
                aria-label="Next track"
                className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition hover:bg-white/[0.14] hover:text-white"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMiniExpandClick();
                }}
                aria-label="Expand player"
                className="mw-interactive hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/[0.12] hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="Close miniplayer"
                className="mw-interactive flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition hover:bg-white/[0.14] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {isMini && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-white/10">
            <div
              className="h-full bg-[#d9f45f] transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
