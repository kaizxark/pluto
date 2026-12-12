"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Music } from "lucide-react";
import ListenClient from "@/components/ListenClient";
import {
  getCachedTrackSession,
  prefetchTrackSession,
} from "@/lib/client-music-cache";
import type { TrackPlaySession } from "@/lib/music-types";

/**
 * Resolves the play session on the client so a song you already opened renders
 * with no server round trip and no skeleton flash.
 */
export default function ListenRouteClient({ id }: { id: string }) {
  const [session, setSession] = useState<TrackPlaySession | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const cached = getCachedTrackSession(id);
    if (cached) {
      setSession(cached);
      return;
    }

    let cancelled = false;
    void prefetchTrackSession(id).then((next) => {
      if (cancelled) return;
      if (next) setSession(next);
      else setFailed(true);
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (session?.track?.id === id) {
    return <ListenClient key={session.track.id} initialSession={session} />;
  }

  if (failed) {
    return (
      <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="apple-glass flex h-20 w-20 items-center justify-center rounded-2xl">
          <Music className="h-9 w-9 text-[#d9f45f]" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-semibold text-[#f8fafc]">
            This track is not available
          </p>
          <p className="text-xs text-white/60">
            It may have been removed from the source.
          </p>
        </div>
        <Link
          href="/"
          className="apple-glass-cta rounded-full px-4 py-2 text-xs font-bold"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center px-6">
      <div className="apple-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#f8fafc]">
        <Loader2 className="h-4 w-4 animate-spin text-[#d9f45f]" />
        <span>Loading track...</span>
      </div>
    </div>
  );
}
