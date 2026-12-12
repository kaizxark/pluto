export interface ArtistRef {
  id?: string;
  name: string;
}

export interface AlbumRef {
  id?: string;
  name: string;
}

export type MusicSource = "youtube" | "audius";

export interface MusicTrack {
  id: string;
  videoId?: string;
  source: MusicSource;
  title: string;
  artists: ArtistRef[];
  album?: AlbumRef;
  duration?: string;
  durationSeconds?: number;
  thumbnail: string;
  bannerThumbnail?: string;
  plays?: string;
  explicit?: boolean;
  isVideo?: boolean;
  audioStreamUrl?: string;
  downloadable?: boolean;
}

export interface MusicAlbum {
  id: string;
  title: string;
  artists: ArtistRef[];
  year?: string;
  type?: string;
  thumbnail: string;
  subtitle?: string;
}

export interface MusicArtist {
  id: string;
  name: string;
  subscribers?: string;
  thumbnail: string;
  bannerThumbnail?: string;
}

export interface MusicPlaylist {
  id: string;
  title: string;
  subtitle?: string;
  author?: string;
  trackCount?: string;
  thumbnail: string;
}

export type MusicCardKind = "track" | "video" | "album" | "artist" | "playlist";

export interface MusicCardItem {
  id: string;
  kind: MusicCardKind;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  badge?: string;
  isVideo?: boolean;
  source?: MusicSource;
  track?: MusicTrack;
}

export interface HeroSlide {
  id: string;
  kind: "track" | "album" | "playlist";
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
  href: string;
  playTrack?: MusicTrack;
}

export interface LyricsLine {
  time: number;
  text: string;
}

export interface LyricsPayload {
  synced: LyricsLine[];
  plain: string | null;
  source: "lrclib" | "youtube" | "none";
}

export interface TrackPlaySession {
  track: MusicTrack;
  queue: MusicTrack[];
  relatedTracks: MusicTrack[];
  relatedPlaylists: MusicPlaylist[];
  lyrics: LyricsPayload;
}

export interface AlbumDetail {
  id: string;
  title: string;
  artists: ArtistRef[];
  year?: string;
  type?: string;
  subtitle?: string;
  description?: string;
  thumbnail: string;
  tracks: MusicTrack[];
  otherVersions?: MusicAlbum[];
}

export interface ArtistDetail {
  id: string;
  name: string;
  subscribers?: string;
  description?: string;
  thumbnail: string;
  bannerThumbnail?: string;
  topSongs: MusicTrack[];
  albums: MusicAlbum[];
  singles: MusicAlbum[];
  videos: MusicTrack[];
  playlists: MusicPlaylist[];
  similarArtists: MusicArtist[];
}

export interface PlaylistDetail {
  id: string;
  title: string;
  subtitle?: string;
  author?: string;
  description?: string;
  trackCount?: string;
  thumbnail: string;
  tracks: MusicTrack[];
}

export type SearchFilter =
  | "all"
  | "songs"
  | "videos"
  | "albums"
  | "artists"
  | "playlists"
  | "audius";

export interface SearchPageResult {
  items: MusicCardItem[];
  topResult?: MusicCardItem | null;
  continuation?: string | null;
  hasMore: boolean;
}
