import type { MusicTrack } from "@/lib/music-types";

export interface ListeningHistoryItem {
  id: string;
  track: MusicTrack;
  updatedAt: number;
}

export interface SavedCollectionItem {
  id: string;
  kind: "album" | "artist" | "playlist";
  title: string;
  subtitle?: string;
  image: string;
  href: string;
  savedAt: number;
}

export interface UserPlaylist {
  id: string;
  name: string;
  description?: string;
  tracks: MusicTrack[];
  createdAt: number;
  updatedAt: number;
}

export interface PlutoPreferences {
  displayName: string;
  favoriteGenres: string[];
  preferredMode: "song" | "video";
  autoplayRadio: boolean;
}

const HISTORY_KEY = "pluto_history_v1";
const LIKED_KEY = "pluto_liked_v1";
const PLAYLISTS_KEY = "pluto_playlists_v1";
const SAVED_KEY = "pluto_saved_collections_v1";
const PREFS_KEY = "pluto_prefs_v1";
const COMMENTS_KEY = "pluto_comments_v1";

export const LIBRARY_UPDATED_EVENT = "pluto:library-updated";

function notifyLibraryUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LIBRARY_UPDATED_EVENT));
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    notifyLibraryUpdated();
  } catch {
    // ignore storage errors
  }
}

// ─── Listening History ───────────────────────────────────────────
export function getListeningHistory(limit = 24): ListeningHistoryItem[] {
  const list = readJson<ListeningHistoryItem[]>(HISTORY_KEY, []);
  return Array.isArray(list) ? list.slice(0, limit) : [];
}

export function recordListeningHistory(track: MusicTrack): void {
  if (!track?.id) return;
  const list = getListeningHistory(40).filter((item) => item.id !== track.id);
  const next: ListeningHistoryItem[] = [
    { id: track.id, track, updatedAt: Date.now() },
    ...list,
  ].slice(0, 40);
  writeJson(HISTORY_KEY, next);
}

export function removeListeningHistoryItem(id: string): void {
  const next = getListeningHistory(40).filter((item) => item.id !== id);
  writeJson(HISTORY_KEY, next);
}

export function clearListeningHistory(): void {
  writeJson(HISTORY_KEY, []);
}

// ─── Liked Songs ─────────────────────────────────────────────────
export function getLikedTracks(): MusicTrack[] {
  const list = readJson<MusicTrack[]>(LIKED_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function isTrackLiked(id: string): boolean {
  return getLikedTracks().some((t) => t.id === id);
}

export function toggleLikeTrack(track: MusicTrack): boolean {
  const current = getLikedTracks();
  const exists = current.some((t) => t.id === track.id);
  const next = exists
    ? current.filter((t) => t.id !== track.id)
    : [track, ...current];
  writeJson(LIKED_KEY, next);
  return !exists;
}

// ─── Custom Playlists ────────────────────────────────────────────
export function getUserPlaylists(): UserPlaylist[] {
  const list = readJson<UserPlaylist[]>(PLAYLISTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function getUserPlaylistById(id: string): UserPlaylist | null {
  return getUserPlaylists().find((p) => p.id === id) || null;
}

export function createUserPlaylist(
  name: string,
  initialTrack?: MusicTrack
): UserPlaylist {
  const cleanName = name.trim() || "Untitled Mix";
  const now = Date.now();
  const playlist: UserPlaylist = {
    id: `local-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    tracks: initialTrack ? [initialTrack] : [],
    createdAt: now,
    updatedAt: now,
  };
  const next = [playlist, ...getUserPlaylists()];
  writeJson(PLAYLISTS_KEY, next);
  return playlist;
}

export function deleteUserPlaylist(playlistId: string): void {
  const next = getUserPlaylists().filter((p) => p.id !== playlistId);
  writeJson(PLAYLISTS_KEY, next);
}

export function addTrackToUserPlaylist(
  playlistId: string,
  track: MusicTrack
): void {
  const next = getUserPlaylists().map((p) => {
    if (p.id !== playlistId) return p;
    if (p.tracks.some((t) => t.id === track.id)) return p;
    return {
      ...p,
      tracks: [...p.tracks, track],
      updatedAt: Date.now(),
    };
  });
  writeJson(PLAYLISTS_KEY, next);
}

export function removeTrackFromUserPlaylist(
  playlistId: string,
  trackId: string
): void {
  const next = getUserPlaylists().map((p) => {
    if (p.id !== playlistId) return p;
    return {
      ...p,
      tracks: p.tracks.filter((t) => t.id !== trackId),
      updatedAt: Date.now(),
    };
  });
  writeJson(PLAYLISTS_KEY, next);
}

// ─── Saved Collections (Albums, Artists, Playlists) ──────────────
export function getSavedCollections(): SavedCollectionItem[] {
  const list = readJson<SavedCollectionItem[]>(SAVED_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function isCollectionSaved(id: string): boolean {
  return getSavedCollections().some((c) => c.id === id);
}

export function toggleSaveCollection(
  item: Omit<SavedCollectionItem, "savedAt">
): boolean {
  const current = getSavedCollections();
  const exists = current.some((c) => c.id === item.id);
  const next = exists
    ? current.filter((c) => c.id !== item.id)
    : [{ ...item, savedAt: Date.now() }, ...current];
  writeJson(SAVED_KEY, next);
  return !exists;
}

// ─── User Preferences ────────────────────────────────────────────
const DEFAULT_PREFS: PlutoPreferences = {
  displayName: "Listener",
  favoriteGenres: [],
  preferredMode: "song",
  autoplayRadio: true,
};

export function getPlutoPreferences(): PlutoPreferences {
  const stored = readJson<Partial<PlutoPreferences>>(PREFS_KEY, {});
  return {
    displayName: stored.displayName || DEFAULT_PREFS.displayName,
    favoriteGenres: Array.isArray(stored.favoriteGenres)
      ? stored.favoriteGenres
      : DEFAULT_PREFS.favoriteGenres,
    preferredMode: stored.preferredMode === "video" ? "video" : "song",
    autoplayRadio: stored.autoplayRadio ?? DEFAULT_PREFS.autoplayRadio,
  };
}

export function savePlutoPreferences(prefs: PlutoPreferences): void {
  writeJson(PREFS_KEY, prefs);
}

// ─── Local Track Comments / Notes ────────────────────────────────
export interface TrackComment {
  id: string;
  trackKey: string;
  author: string;
  body: string;
  likes: number;
  liked?: boolean;
  createdAt: number;
}

export function getTrackComments(trackKey: string): TrackComment[] {
  const all = readJson<Record<string, TrackComment[]>>(COMMENTS_KEY, {});
  return Array.isArray(all[trackKey]) ? all[trackKey] : [];
}

export function addTrackComment(
  trackKey: string,
  author: string,
  body: string
): TrackComment[] {
  const all = readJson<Record<string, TrackComment[]>>(COMMENTS_KEY, {});
  const list = Array.isArray(all[trackKey]) ? all[trackKey] : [];
  const nextItem: TrackComment = {
    id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    trackKey,
    author: author.trim() || "Listener",
    body: body.trim(),
    likes: 0,
    liked: false,
    createdAt: Date.now(),
  };
  const nextList = [nextItem, ...list];
  all[trackKey] = nextList;
  writeJson(COMMENTS_KEY, all);
  return nextList;
}

export function toggleTrackCommentLike(
  trackKey: string,
  commentId: string
): TrackComment[] {
  const all = readJson<Record<string, TrackComment[]>>(COMMENTS_KEY, {});
  const list = Array.isArray(all[trackKey]) ? all[trackKey] : [];
  const nextList = list.map((c) => {
    if (c.id !== commentId) return c;
    const liked = !c.liked;
    return {
      ...c,
      liked,
      likes: Math.max(0, c.likes + (liked ? 1 : -1)),
    };
  });
  all[trackKey] = nextList;
  writeJson(COMMENTS_KEY, all);
  return nextList;
}

export function deleteTrackComment(
  trackKey: string,
  commentId: string
): TrackComment[] {
  const all = readJson<Record<string, TrackComment[]>>(COMMENTS_KEY, {});
  const list = Array.isArray(all[trackKey]) ? all[trackKey] : [];
  const nextList = list.filter((c) => c.id !== commentId);
  all[trackKey] = nextList;
  writeJson(COMMENTS_KEY, all);
  return nextList;
}
