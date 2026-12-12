import type {
  AlbumDetail,
  ArtistDetail,
  MusicCardItem,
  PlaylistDetail,
  TrackPlaySession,
} from "@/lib/music-types";

export interface CachedMusicPreview {
  id: string;
  kind: MusicCardItem["kind"];
  title: string;
  subtitle: string;
  image: string;
  badge?: string;
}

const previewMap = new Map<string, CachedMusicPreview>();
const sessionMap = new Map<string, { payload: TrackPlaySession; cachedAt: number }>();
const albumMap = new Map<string, AlbumDetail>();
const artistMap = new Map<string, ArtistDetail>();
const playlistMap = new Map<string, PlaylistDetail>();

const inflightSessions = new Map<string, Promise<TrackPlaySession | null>>();
const inflightAlbums = new Map<string, Promise<AlbumDetail | null>>();
const inflightArtists = new Map<string, Promise<ArtistDetail | null>>();
const inflightPlaylists = new Map<string, Promise<PlaylistDetail | null>>();

function readSession<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSession<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function setMusicPreview(preview: CachedMusicPreview): void {
  if (!preview?.id) return;
  if (previewMap.size > 300) {
    const oldest = previewMap.keys().next().value;
    if (oldest) previewMap.delete(oldest);
  }
  previewMap.set(preview.id, preview);
  writeSession(`pluto_prev_${preview.id}`, preview);
}

export function setMusicPreviewsFromCards(cards: MusicCardItem[]): void {
  for (const card of cards) {
    if (!card?.id) continue;
    setMusicPreview({
      id: card.id,
      kind: card.kind,
      title: card.title,
      subtitle: card.subtitle,
      image: card.image,
      badge: card.badge,
    });
  }
}

export function getMusicPreview(id: string): CachedMusicPreview | null {
  const mem = previewMap.get(id);
  if (mem) return mem;
  const stored = readSession<CachedMusicPreview>(`pluto_prev_${id}`);
  if (stored) {
    previewMap.set(id, stored);
    return stored;
  }
  return null;
}

export function setCachedTrackSession(
  id: string,
  payload: TrackPlaySession
): void {
  if (sessionMap.size > 80) {
    const oldest = sessionMap.keys().next().value;
    if (oldest) sessionMap.delete(oldest);
  }
  const entry = { payload, cachedAt: Date.now() };
  sessionMap.set(id, entry);
  writeSession(`pluto_sess_${id}`, entry);
}

export function getCachedTrackSession(id: string): TrackPlaySession | null {
  const maxAgeMs = 15 * 60 * 1000;
  const mem = sessionMap.get(id);
  if (mem && Date.now() - mem.cachedAt < maxAgeMs) {
    return mem.payload;
  }
  const stored = readSession<{ payload: TrackPlaySession; cachedAt: number }>(
    `pluto_sess_${id}`
  );
  if (stored?.payload && Date.now() - stored.cachedAt < maxAgeMs) {
    sessionMap.set(id, stored);
    return stored.payload;
  }
  return null;
}

export function prefetchTrackSession(
  id: string,
  meta?: { title?: string; artist?: string; image?: string }
): Promise<TrackPlaySession | null> {
  if (!id) return Promise.resolve(null);
  const hit = getCachedTrackSession(id);
  if (hit) return Promise.resolve(hit);

  const pending = inflightSessions.get(id);
  if (pending) return pending;

  const params = new URLSearchParams();
  if (meta?.title) params.set("title", meta.title);
  if (meta?.artist) params.set("artist", meta.artist);
  if (meta?.image) params.set("image", meta.image);
  const qs = params.toString();

  const p = fetch(`/api/track/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`)
    .then((r) => (r.ok ? (r.json() as Promise<TrackPlaySession>) : null))
    .then((json) => {
      if (json?.track?.id) {
        setCachedTrackSession(id, json);
        return json;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      inflightSessions.delete(id);
    });

  inflightSessions.set(id, p);
  return p;
}

export function prefetchAlbumDetail(id: string): Promise<AlbumDetail | null> {
  if (!id) return Promise.resolve(null);
  const mem = albumMap.get(id);
  if (mem) return Promise.resolve(mem);
  const pending = inflightAlbums.get(id);
  if (pending) return pending;

  const p = fetch(`/api/album/${encodeURIComponent(id)}`)
    .then((r) => (r.ok ? (r.json() as Promise<AlbumDetail>) : null))
    .then((json) => {
      if (json?.id) {
        albumMap.set(id, json);
        return json;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => inflightAlbums.delete(id));

  inflightAlbums.set(id, p);
  return p;
}

export function prefetchArtistDetail(id: string): Promise<ArtistDetail | null> {
  if (!id) return Promise.resolve(null);
  const mem = artistMap.get(id);
  if (mem) return Promise.resolve(mem);
  const pending = inflightArtists.get(id);
  if (pending) return pending;

  const p = fetch(`/api/artist/${encodeURIComponent(id)}`)
    .then((r) => (r.ok ? (r.json() as Promise<ArtistDetail>) : null))
    .then((json) => {
      if (json?.id) {
        artistMap.set(id, json);
        return json;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => inflightArtists.delete(id));

  inflightArtists.set(id, p);
  return p;
}

export function prefetchPlaylistDetail(id: string): Promise<PlaylistDetail | null> {
  if (!id || id.startsWith("local-")) return Promise.resolve(null);
  const mem = playlistMap.get(id);
  if (mem) return Promise.resolve(mem);
  const pending = inflightPlaylists.get(id);
  if (pending) return pending;

  const p = fetch(`/api/playlist/${encodeURIComponent(id)}`)
    .then((r) => (r.ok ? (r.json() as Promise<PlaylistDetail>) : null))
    .then((json) => {
      if (json?.id) {
        playlistMap.set(id, json);
        return json;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => inflightPlaylists.delete(id));

  inflightPlaylists.set(id, p);
  return p;
}
