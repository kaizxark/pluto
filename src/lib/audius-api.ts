import { cachedFetch } from "@/lib/cache";
import type { MusicCardItem, MusicTrack } from "@/lib/music-types";

const AUDIUS_BASE = "https://discoveryprovider.audius.co/v1";

interface AudiusRawTrack {
  id: string;
  title: string;
  duration?: number;
  genre?: string;
  play_count?: number;
  downloadable?: boolean;
  artwork?: {
    "480x480"?: string;
    "1000x1000"?: string;
    "150x150"?: string;
  };
  user?: {
    id?: string;
    name?: string;
    handle?: string;
  };
}

function formatSeconds(sec?: number): string | undefined {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return undefined;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function mapAudiusTrack(raw: AudiusRawTrack): MusicTrack {
  const thumb =
    raw.artwork?.["480x480"] ||
    raw.artwork?.["1000x1000"] ||
    raw.artwork?.["150x150"] ||
    "";
  return {
    id: `aud_${raw.id}`,
    source: "audius",
    title: raw.title || "Untitled Track",
    artists: [{ name: raw.user?.name || raw.user?.handle || "Independent Artist" }],
    duration: formatSeconds(raw.duration),
    durationSeconds: raw.duration,
    thumbnail: thumb,
    plays: raw.play_count
      ? `${Intl.NumberFormat("en", { notation: "compact" }).format(raw.play_count)} plays`
      : undefined,
    audioStreamUrl: `${AUDIUS_BASE}/tracks/${encodeURIComponent(raw.id)}/stream?app_name=pluto`,
    downloadable: true,
  };
}

export function audiusTrackToCard(track: MusicTrack): MusicCardItem {
  const artistNames = track.artists.map((a) => a.name).join(", ");
  return {
    id: track.id,
    kind: "track",
    title: track.title,
    subtitle: [artistNames, track.duration, "Free Audio"]
      .filter(Boolean)
      .join(" · "),
    image: track.thumbnail,
    href: `/listen/${encodeURIComponent(track.id)}`,
    badge: track.duration || "MP3",
    source: "audius",
    track,
  };
}

export async function getAudiusTrending(limit = 16): Promise<MusicTrack[]> {
  return cachedFetch(`audius:trending:${limit}`, 20 * 60 * 1000, async () => {
    try {
      const res = await fetch(
        `${AUDIUS_BASE}/tracks/trending?limit=${limit}&app_name=pluto`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return [];
      const json = (await res.json()) as { data?: AudiusRawTrack[] };
      return (json.data || []).filter((t) => t?.id && t?.title).map(mapAudiusTrack);
    } catch {
      return [];
    }
  });
}

export async function searchAudiusTracks(
  query: string,
  limit = 24
): Promise<MusicTrack[]> {
  const q = query.trim();
  if (!q) return getAudiusTrending(limit);
  return cachedFetch(`audius:search:${q.toLowerCase()}:${limit}`, 10 * 60 * 1000, async () => {
    try {
      const res = await fetch(
        `${AUDIUS_BASE}/tracks/search?query=${encodeURIComponent(q)}&limit=${limit}&app_name=pluto`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return [];
      const json = (await res.json()) as { data?: AudiusRawTrack[] };
      return (json.data || []).filter((t) => t?.id && t?.title).map(mapAudiusTrack);
    } catch {
      return [];
    }
  });
}

export async function getAudiusTrackById(rawId: string): Promise<MusicTrack | null> {
  const cleanId = rawId.replace(/^aud_/, "");
  return cachedFetch(`audius:track:${cleanId}`, 30 * 60 * 1000, async () => {
    try {
      const res = await fetch(
        `${AUDIUS_BASE}/tracks/${encodeURIComponent(cleanId)}?app_name=pluto`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as { data?: AudiusRawTrack };
      return json.data?.id ? mapAudiusTrack(json.data) : null;
    } catch {
      return null;
    }
  });
}
