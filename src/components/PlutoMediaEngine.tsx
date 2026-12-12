"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  ChevronDown,
  Disc3,
  Film,
  Loader2,
  Music,
  Play,
  RotateCcw,
} from "lucide-react";
import type { MusicTrack } from "@/lib/music-types";
import { getOfflineTrack } from "@/lib/download-storage";

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId?: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

export interface PlutoMediaController {
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  retry: () => void;
}

export interface PlaybackSnapshot {
  playing: boolean;
  buffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  needsTap: boolean;
}

interface PlutoMediaEngineProps {
  track: MusicTrack;
  playbackMode: "song" | "video";
  onPlaybackModeChange?: (mode: "song" | "video") => void;
  mini?: boolean;
  isSwitching?: boolean;
  onEnded?: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  onMinimize?: () => void;
  onExpand?: () => void;
  onPlaybackChange?: (snap: PlaybackSnapshot) => void;
  onPointerStartMinimizeDrag?: (x: number, y: number) => void;
  controllerRef?: RefObject<PlutoMediaController | null>;
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.head.appendChild(tag);
    }
    const poll = window.setInterval(() => {
      if (window.YT?.Player) {
        window.clearInterval(poll);
        resolve();
      }
    }, 120);
  });
  return ytApiPromise;
}

export default function PlutoMediaEngine({
  track,
  playbackMode,
  onPlaybackModeChange,
  mini = false,
  isSwitching = false,
  onEnded,
  onPrevTrack,
  onNextTrack,
  onMinimize,
  onExpand,
  onPlaybackChange,
  onPointerStartMinimizeDrag,
  controllerRef,
}: PlutoMediaEngineProps) {
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef<boolean>(false);
  const activeVideoIdRef = useRef<string>("");
  const audioRef = useRef<HTMLAudioElement>(null);
  const offlineBlobUrlRef = useRef<string | null>(null);
  const fallbackAttemptedForRef = useRef<Set<string>>(new Set());

  const [buffering, setBuffering] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolumeState] = useState(85);
  const [muted, setMutedState] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [resolvedVideoId, setResolvedVideoId] = useState<string | null>(null);

  const onEndedRef = useRef(onEnded);
  const onPrevRef = useRef(onPrevTrack);
  const onNextRef = useRef(onNextTrack);
  const onPlaybackChangeRef = useRef(onPlaybackChange);
  const trackRef = useRef(track);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);

  useEffect(() => {
    onEndedRef.current = onEnded;
    onPrevRef.current = onPrevTrack;
    onNextRef.current = onNextTrack;
    onPlaybackChangeRef.current = onPlaybackChange;
    trackRef.current = track;
    volumeRef.current = volume;
    mutedRef.current = muted;
  });

  const effectiveVideoId =
    track.source === "youtube" ? resolvedVideoId || track.videoId || track.id : "";

  const isAudius = track.source === "audius";

  // Reset resolved override when track changes without synchronous setState in effect
  useEffect(() => {
    const t = window.setTimeout(() => {
      setResolvedVideoId(null);
      setError(null);
      setNeedsTap(false);
      setBuffering(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [track.id]);

  // Preload YouTube IFrame API early
  useEffect(() => {
    void loadYouTubeIframeApi();
  }, []);

  const emitSnapshot = useCallback(
    (nextPlaying: boolean, nextBuffering: boolean, cur: number, dur: number, tap = false) => {
      setPlaying(nextPlaying);
      setBuffering(nextBuffering);
      setNeedsTap(tap);
      onPlaybackChangeRef.current?.({
        playing: nextPlaying,
        buffering: nextBuffering,
        currentTime: Number.isFinite(cur) ? cur : 0,
        duration: Number.isFinite(dur) ? dur : 0,
        volume: volumeRef.current,
        muted: mutedRef.current,
        needsTap: tap,
      });
    },
    []
  );

  // Initialize & sync YouTube IFrame Player
  useEffect(() => {
    if (isAudius || !effectiveVideoId) {
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // ignore
        }
      }
      return;
    }

    let cancelled = false;
    let tapTimeout: number | null = null;

    const tryFallbackOrError = async (badVideoId: string) => {
      if (fallbackAttemptedForRef.current.has(trackRef.current.id)) {
        setBuffering(false);
        setError("This track could not be embedded. Skip to next or retry.");
        return;
      }
      fallbackAttemptedForRef.current.add(trackRef.current.id);
      try {
        const artist = trackRef.current.artists.map((a) => a.name).join(", ");
        const params = new URLSearchParams({
          title: trackRef.current.title,
          artist,
          exclude: badVideoId,
        });
        const res = await fetch(`/api/track/fallback?${params.toString()}`);
        const json = (await res.json()) as { videoId?: string | null };
        if (!cancelled && json.videoId) {
          setResolvedVideoId(json.videoId);
          return;
        }
      } catch {
        // ignore fallback fetch error
      }
      if (!cancelled) {
        setBuffering(false);
        setError("Playback unavailable for this source. Try Next or Retry.");
      }
    };

    const startOrLoad = async () => {
      await loadYouTubeIframeApi();
      if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;

      if (ytPlayerRef.current && ytReadyRef.current) {
        if (activeVideoIdRef.current !== effectiveVideoId || reloadNonce > 0) {
          activeVideoIdRef.current = effectiveVideoId;
          setError(null);
          setBuffering(true);
          ytPlayerRef.current.loadVideoById(effectiveVideoId);
        }
        return;
      }

      ytContainerRef.current.innerHTML = "";
      const mountEl = document.createElement("div");
      mountEl.className = "h-full w-full";
      ytContainerRef.current.appendChild(mountEl);

      activeVideoIdRef.current = effectiveVideoId;
      ytPlayerRef.current = new window.YT.Player(mountEl, {
        videoId: effectiveVideoId,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          iv_load_policy: 3,
          origin: typeof window !== "undefined" ? window.location.origin : "",
        },
        events: {
          onReady: (ev) => {
            if (cancelled) return;
            ytReadyRef.current = true;
            ev.target.setVolume(volumeRef.current);
            if (mutedRef.current) ev.target.mute();
            ev.target.playVideo();

            tapTimeout = window.setTimeout(() => {
              try {
                const st = ev.target.getPlayerState();
                if (st === -1 || st === 5) {
                  setBuffering(false);
                  setNeedsTap(true);
                }
              } catch {
                // ignore
              }
            }, 2400);
          },
          onStateChange: (ev) => {
            if (cancelled) return;
            if (tapTimeout) {
              window.clearTimeout(tapTimeout);
              tapTimeout = null;
            }
            const cur = ev.target.getCurrentTime?.() || 0;
            const dur =
              ev.target.getDuration?.() || trackRef.current.durationSeconds || 0;
            if (ev.data === 1) {
              setError(null);
              emitSnapshot(true, false, cur, dur, false);
            } else if (ev.data === 2) {
              emitSnapshot(false, false, cur, dur, false);
            } else if (ev.data === 3) {
              emitSnapshot(false, true, cur, dur, false);
            } else if (ev.data === 0) {
              emitSnapshot(false, false, dur, dur, false);
              onEndedRef.current?.();
            }
          },
          onError: () => {
            if (cancelled) return;
            void tryFallbackOrError(activeVideoIdRef.current);
          },
        },
      });
    };

    void startOrLoad();

    return () => {
      cancelled = true;
      if (tapTimeout) window.clearTimeout(tapTimeout);
    };
  }, [effectiveVideoId, isAudius, reloadNonce, emitSnapshot]);

  // Poll YouTube progress while playing
  useEffect(() => {
    if (isAudius) return;
    const timer = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p || !ytReadyRef.current) return;
      try {
        const st = p.getPlayerState();
        if (st === 1) {
          const cur = p.getCurrentTime() || 0;
          const dur = p.getDuration() || trackRef.current.durationSeconds || 0;
          emitSnapshot(true, false, cur, dur, false);
        }
      } catch {
        // ignore polling error
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [isAudius, emitSnapshot]);

  // Destroy YT player only on full engine unmount
  useEffect(() => {
    return () => {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      }
      if (offlineBlobUrlRef.current) {
        URL.revokeObjectURL(offlineBlobUrlRef.current);
      }
    };
  }, []);

  // Load Audius / Offline Audio stream into <audio>
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isAudius) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      return;
    }

    let cancelled = false;
    const setupAudio = async () => {
      setError(null);
      setBuffering(true);
      setNeedsTap(false);

      if (offlineBlobUrlRef.current) {
        URL.revokeObjectURL(offlineBlobUrlRef.current);
        offlineBlobUrlRef.current = null;
      }

      const offline = await getOfflineTrack(track.id).catch(() => null);
      if (cancelled) return;

      let src = track.audioStreamUrl || "";
      if (offline?.blob) {
        const blobUrl = URL.createObjectURL(offline.blob);
        offlineBlobUrlRef.current = blobUrl;
        src = blobUrl;
      }

      if (!src) {
        setBuffering(false);
        setError("Audio stream URL missing.");
        return;
      }

      audio.src = src;
      audio.volume = volumeRef.current / 100;
      audio.muted = mutedRef.current;
      audio.load();
      audio.play().catch(() => {
        setBuffering(false);
        setNeedsTap(true);
      });
    };

    void setupAudio();

    return () => {
      cancelled = true;
    };
  }, [isAudius, track.id, track.audioStreamUrl, reloadNonce]);

  // MediaSession lock-screen & hardware keys integration
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artists.map((a) => a.name).join(", "),
        album: track.album?.name || "Pluto",
        artwork: track.thumbnail ? [{ src: track.thumbnail }] : [],
      });
    } catch {
      // ignore unsupported metadata
    }

    const bind = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported
      }
    };

    bind("play", () => controllerRef?.current?.play());
    bind("pause", () => controllerRef?.current?.pause());
    bind("previoustrack", () => onPrevRef.current?.());
    bind("nexttrack", () => onNextRef.current?.());
    bind("seekto", (d) => {
      if (typeof d.seekTime === "number") {
        controllerRef?.current?.seekTo(d.seekTime);
      }
    });
  }, [track, controllerRef]);

  const handleTogglePlay = useCallback(() => {
    if (isAudius) {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.paused) {
        void audio.play().catch(() => {});
      } else {
        audio.pause();
      }
      return;
    }

    const p = ytPlayerRef.current;
    if (!p || !ytReadyRef.current) return;
    try {
      const st = p.getPlayerState();
      if (st === 1) {
        p.pauseVideo();
      } else {
        p.playVideo();
      }
    } catch {
      // ignore
    }
  }, [isAudius]);

  useImperativeHandle(
    controllerRef,
    () => ({
      togglePlay: handleTogglePlay,
      play: () => {
        if (isAudius) {
          void audioRef.current?.play().catch(() => {});
        } else if (ytReadyRef.current) {
          ytPlayerRef.current?.playVideo();
        }
      },
      pause: () => {
        if (isAudius) {
          audioRef.current?.pause();
        } else if (ytReadyRef.current) {
          ytPlayerRef.current?.pauseVideo();
        }
      },
      seekTo: (seconds: number) => {
        if (isAudius && audioRef.current) {
          audioRef.current.currentTime = seconds;
        } else if (ytReadyRef.current) {
          ytPlayerRef.current?.seekTo(seconds, true);
        }
      },
      setVolume: (vol: number) => {
        const clamped = Math.max(0, Math.min(100, vol));
        setVolumeState(clamped);
        volumeRef.current = clamped;
        if (isAudius && audioRef.current) {
          audioRef.current.volume = clamped / 100;
        } else if (ytReadyRef.current) {
          ytPlayerRef.current?.setVolume(clamped);
        }
      },
      toggleMute: () => {
        const nextMuted = !mutedRef.current;
        setMutedState(nextMuted);
        mutedRef.current = nextMuted;
        if (isAudius && audioRef.current) {
          audioRef.current.muted = nextMuted;
        } else if (ytReadyRef.current) {
          if (nextMuted) ytPlayerRef.current?.mute();
          else ytPlayerRef.current?.unMute();
        }
      },
      retry: () => {
        setError(null);
        setBuffering(true);
        setReloadNonce((n) => n + 1);
      },
    }),
    [handleTogglePlay, isAudius]
  );

  const showVideoFrame = !isAudius && playbackMode === "video";
  const artistNames = track.artists.map((a) => a.name).join(", ");

  return (
    <div
      className={`relative overflow-hidden bg-[#08080a] ${
        mini
          ? "h-full w-[78px] sm:w-[92px] shrink-0 cursor-pointer select-none"
          : "h-full w-full rounded-2xl border border-white/[0.14] shadow-2xl"
      }`}
      onClick={mini && onExpand ? onExpand : undefined}
    >
      {/* Hidden native <audio> for Audius / Offline */}
      <audio
        ref={audioRef}
        playsInline
        crossOrigin="anonymous"
        onTimeUpdate={() => {
          const a = audioRef.current;
          if (!a) return;
          emitSnapshot(!a.paused && !a.ended, false, a.currentTime, a.duration || 0);
        }}
        onPlay={() => {
          const a = audioRef.current;
          if (a) emitSnapshot(true, false, a.currentTime, a.duration || 0);
        }}
        onPause={() => {
          const a = audioRef.current;
          if (a) emitSnapshot(false, false, a.currentTime, a.duration || 0);
        }}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onEnded={() => {
          const a = audioRef.current;
          emitSnapshot(false, false, a?.duration || 0, a?.duration || 0);
          onEndedRef.current?.();
        }}
        onError={() => {
          if (isAudius) {
            setBuffering(false);
            setError("Could not load Audius stream.");
          }
        }}
      />

      {/* Persistent YouTube IFrame host (always mounted cleanly, visible in Video mode) */}
      <div
        ref={ytContainerRef}
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${
          isAudius
            ? "pointer-events-none opacity-0"
            : showVideoFrame
              ? "z-10 opacity-100"
              : "invisible z-0 opacity-0 pointer-events-none"
        }`}
      />

      {/* Song / Album Artwork Stage (visible when Song mode or Audius or Miniplayer cover) */}
      {(isAudius || !showVideoFrame || mini) && (
        <div
          className={`relative z-10 flex h-full w-full items-center justify-center overflow-hidden ${
            showVideoFrame && !mini ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          {track.thumbnail && (
            <img
              src={track.thumbnail}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-35 blur-2xl"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080a]/90 via-[#08080a]/45 to-[#08080a]/55" />

          {mini ? (
            <div className="relative z-10 h-full w-full overflow-hidden">
              {track.thumbnail ? (
                <img
                  src={track.thumbnail}
                  alt={track.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-white/[0.06]">
                  <Music className="h-5 w-5 text-[#d9f45f]" />
                </div>
              )}
              {playing && (
                <div className="absolute bottom-1.5 right-1.5 flex h-4 items-end gap-0.5 rounded-md bg-black/65 px-1 py-0.5 backdrop-blur-md">
                  <span className="pluto-eq-bar h-2.5 w-0.5 rounded-full bg-[#d9f45f]" />
                  <span
                    className="pluto-eq-bar h-3 w-0.5 rounded-full bg-[#d9f45f]"
                    style={{ animationDelay: "180ms" }}
                  />
                  <span
                    className="pluto-eq-bar h-2 w-0.5 rounded-full bg-[#d9f45f]"
                    style={{ animationDelay: "360ms" }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="relative z-10 flex flex-col items-center justify-center gap-4 px-6 py-10 text-center">
              <div className="relative h-44 w-44 sm:h-56 sm:w-56 md:h-64 md:w-64 overflow-hidden rounded-full border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
                {track.thumbnail ? (
                  <img
                    src={track.thumbnail}
                    alt={track.title}
                    className={`h-full w-full object-cover transition-transform duration-700 ${
                      playing ? "scale-[1.03]" : "scale-100"
                    }`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-white/[0.06]">
                    <Disc3 className="h-16 w-16 text-[#d9f45f]" />
                  </div>
                )}
              </div>

              <div className="max-w-md space-y-1">
                <p className="truncate text-base sm:text-xl font-bold tracking-tight text-[#f8fafc]">
                  {track.title}
                </p>
                <p className="truncate text-xs sm:text-sm font-medium text-[#d9f45f]">
                  {artistNames}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Drag handle strip (Expanded mode) */}
      {!mini && onPointerStartMinimizeDrag && (
        <div
          onPointerDown={(e) => {
            if (e.button === 0 && (e.target as HTMLElement).closest("button") === null) {
              onPointerStartMinimizeDrag(e.clientX, e.clientY);
            }
          }}
          className="absolute inset-x-0 top-0 z-20 flex h-11 cursor-grab touch-none items-start justify-center bg-gradient-to-b from-black/55 to-transparent pt-2 active:cursor-grabbing pointer-events-auto"
        >
          <span
            aria-hidden="true"
            className="h-1 w-9 rounded-full bg-white/45 transition hover:bg-white/75"
          />
        </div>
      )}

      {/* Top Left Mini Button */}
      {!mini && onMinimize && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onMinimize();
          }}
          aria-label="Minimize to miniplayer"
          className="mw-interactive apple-glass-pill absolute left-3 top-3 z-30 inline-flex items-center gap-1 rounded-full px-2.5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-white/20"
        >
          <ChevronDown className="h-4 w-4" />
          <span className="hidden sm:inline">Mini</span>
        </button>
      )}

      {/* Top Right Song / Video Switcher & Refresh */}
      {!mini && (
        <div className="absolute right-3 top-3 z-30 flex items-center gap-1.5">
          {!isAudius && onPlaybackModeChange && (
            <div className="apple-glass-pill flex items-center rounded-full p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlaybackModeChange("song");
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  playbackMode === "song"
                    ? "apple-glass-pill-active text-white"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <Music className="h-3 w-3 text-[#d9f45f]" />
                Song
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlaybackModeChange("video");
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  playbackMode === "video"
                    ? "apple-glass-pill-active text-white"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <Film className="h-3 w-3 text-[#d9f45f]" />
                Video
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setError(null);
              setBuffering(true);
              setReloadNonce((n) => n + 1);
            }}
            aria-label="Refresh stream"
            title="Refresh stream"
            className="mw-interactive apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Switching / Buffering / Tap-to-play / Error Overlays */}
      {isSwitching && (
        <div className="mw-player-feedback pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/60">
          <div className="apple-glass-pill flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#f8fafc]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d9f45f]" />
            {!mini && <span>Loading track...</span>}
          </div>
        </div>
      )}

      {buffering && !error && !isSwitching && !needsTap && (
        <div className="mw-player-feedback pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/35 backdrop-blur-[2px]">
          <div className="apple-glass-pill flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#f8fafc] shadow-xl">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d9f45f]" />
            {!mini && <span>Streaming...</span>}
          </div>
        </div>
      )}

      {needsTap && !error && !mini && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setNeedsTap(false);
            handleTogglePlay();
          }}
          className="mw-player-feedback absolute inset-0 z-25 flex items-center justify-center bg-black/45 backdrop-blur-[2px]"
        >
          <span className="apple-glass-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold shadow-2xl">
            <Play className="h-4 w-4 fill-current" />
            Tap to Start Audio
          </span>
        </button>
      )}

      {error && (
        <div className="mw-player-feedback absolute inset-0 z-30 flex flex-col items-center justify-center gap-2.5 bg-black/85 p-4 text-center text-xs text-[#f8fafc]">
          {!mini && <p className="max-w-xs text-[#94a3b8]">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setError(null);
                setBuffering(true);
                setReloadNonce((n) => n + 1);
              }}
              className="mw-interactive inline-flex items-center gap-1.5 rounded-full bg-[#d9f45f] px-3 py-1.5 text-[11px] font-bold text-[#08080a] transition hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            {!mini && onNextTrack && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNextTrack();
                }}
                className="mw-interactive apple-glass-pill rounded-full px-3 py-1.5 text-[11px] font-semibold text-white"
              >
                Skip Next
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
