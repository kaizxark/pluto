import { cachedFetch } from "@/lib/cache";
import { fetchSyncedLyrics } from "@/lib/lyrics-api";
import {
  audiusTrackToCard,
  getAudiusTrackById,
  getAudiusTrending,
  searchAudiusTracks,
} from "@/lib/audius-api";
import type {
  AlbumDetail,
  AlbumRef,
  ArtistDetail,
  ArtistRef,
  HeroSlide,
  LyricsPayload,
  MusicAlbum,
  MusicArtist,
  MusicCardItem,
  MusicPlaylist,
  MusicTrack,
  PlaylistDetail,
  SearchFilter,
  SearchPageResult,
  TrackPlaySession,
} from "@/lib/music-types";

const YTM_BASE = "https://music.youtube.com/youtubei/v1";
const YTM_HEADERS = {
  "Content-Type": "application/json",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Origin: "https://music.youtube.com",
  Referer: "https://music.youtube.com/",
  "Accept-Language": "en-US,en;q=0.9",
};

const YTM_CONTEXT = {
  client: {
    clientName: "WEB_REMIX",
    clientVersion: "1.20250101.01.00",
    hl: "en",
    gl: "US",
  },
};

const SEARCH_FILTER_PARAMS: Record<Exclude<SearchFilter, "all" | "audius">, string> = {
  songs: "EgWKAQIIAWoMEAMQBBAJEAoQBRAV",
  videos: "EgWKAQIQAWoMEAMQBBAJEAoQBRAV",
  albums: "EgWKAQIYAWoMEAMQBBAJEAoQBRAV",
  artists: "EgWKAQIgAWoMEAMQBBAJEAoQBRAV",
  playlists: "EgWKAQIoAWoMEAMQBBAJEAoQBRAV",
};

export const GENRE_PARAMS_MAP: Record<string, string> = {
  pop: "ggMPOg1uX1lLQkxHbHhWQUUy",
  "hip-hop": "ggMPOg1uX0M2dmRieXNxTW1s",
  "r&b": "ggMPOg1uX2JxQ2hxc2J5UFhR",
  electronic: "ggMPOg1uX1NPTld3SDN3WGs4",
  rock: "ggMPOg1uXzJKTm5jUEZ5Uzlu",
  indie: "ggMPOg1uX21NWWpBbU01SDgy",
  "k-pop": "ggMPOg1uX0JrbjBDOFFPSzJW",
  "j-pop": "ggMPOg1uXzAwSjVITDBZckJR",
  bollywood: "ggMPOg1uX2ZvbzNJMzJwRkFT",
  jazz: "ggMPOg1uX3lPcDFRaE9wM1BS",
  classical: "ggMPOg1uX1N4VmduTmdUR3dm",
  metal: "ggMPOg1uXzdlSXhKZ0hMV1Z4",
  latin: "ggMPOg1uX29wWTRjMHV1dWN5",
  chill: "ggMPOg1uX1JOQWZFeDByc2Jm",
  workout: "ggMPOg1uX09LWkhnTjRGRUJh",
  focus: "ggMPOg1uX0NvNGNhWThMYWRh",
  party: "ggMPOg1uX0pmQ0s2V0JRclZs",
  romance: "ggMPOg1uX0FzQ2FhZWtUY211",
  sleep: "ggMPOg1uX1MxaFQ3Z0JMZkN4",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyNode = Record<string, any>;

async function ytmPost(
  endpoint: string,
  body: Record<string, unknown>,
  timeoutMs = 7000
): Promise<AnyNode | null> {
  try {
    const res = await fetch(`${YTM_BASE}/${endpoint}?prettyPrint=false`, {
      method: "POST",
      headers: YTM_HEADERS,
      body: JSON.stringify({ context: YTM_CONTEXT, ...body }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as AnyNode;
  } catch {
    return null;
  }
}

export function upscaleThumbnail(url?: string | null, size = 544): string {
  if (!url) return "";
  if (url.includes("googleusercontent.com") || url.includes("ggpht.com")) {
    if (/=w\d+-h\d+/.test(url)) {
      return url.replace(/=w\d+-h\d+[^&]*/, `=w${size}-h${size}-l90-rj`);
    }
    if (/=s\d+/.test(url)) {
      return url.replace(/=s\d+[^&]*/, `=s${size}-c-k-c0x00ffffff-no-rj`);
    }
  }
  if (url.includes("i.ytimg.com") && url.includes("/hqdefault.jpg")) {
    return url.replace("/hqdefault.jpg", "/hqdefault.jpg");
  }
  return url;
}

export function upscaleBanner(url?: string | null): string {
  if (!url) return "";
  if (url.includes("googleusercontent.com") || url.includes("ggpht.com")) {
    if (/=w\d+-h\d+/.test(url)) {
      return url.replace(/=w\d+-h\d+[^&]*/, "=w1400-h600-p-l90-rj");
    }
  }
  return url;
}

function pickThumbnail(thumbRenderer?: AnyNode, size = 544): string {
  const list =
    thumbRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
    thumbRenderer?.thumbnail?.thumbnails ||
    thumbRenderer?.thumbnails ||
    [];
  if (!Array.isArray(list) || list.length === 0) return "";
  const last = list[list.length - 1]?.url as string | undefined;
  return upscaleThumbnail(last, size);
}

function runsToText(runs?: AnyNode[]): string {
  if (!Array.isArray(runs)) return "";
  return runs.map((r) => r?.text || "").join("").trim();
}

export function parseDurationSeconds(duration?: string | null): number | undefined {
  if (!duration) return undefined;
  const parts = duration.trim().split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return undefined;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return undefined;
}

function isDurationToken(text: string): boolean {
  return /^\d{1,2}:\d{2}(?::\d{2})?$/.test(text.trim());
}

function extractArtistsAndAlbumFromRuns(runs: AnyNode[]): {
  artists: ArtistRef[];
  album?: AlbumRef;
  duration?: string;
  plays?: string;
  year?: string;
} {
  const artists: ArtistRef[] = [];
  let album: AlbumRef | undefined;
  let duration: string | undefined;
  let plays: string | undefined;
  let year: string | undefined;

  for (const run of runs) {
    const text = String(run?.text || "").trim();
    if (!text || text === "•" || text === "·" || text === "," || text === "&") {
      continue;
    }

    const browse = run?.navigationEndpoint?.browseEndpoint;
    const browseId = browse?.browseId as string | undefined;
    const pageType =
      browse?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig
        ?.pageType;

    if (browseId) {
      if (
        pageType === "MUSIC_PAGE_TYPE_ALBUM" ||
        browseId.startsWith("MPREb_")
      ) {
        album = { id: browseId, name: text };
      } else if (
        pageType === "MUSIC_PAGE_TYPE_ARTIST" ||
        browseId.startsWith("UC")
      ) {
        artists.push({ id: browseId, name: text });
      }
      continue;
    }

    if (isDurationToken(text)) {
      duration = text;
    } else if (/plays|views|listeners/i.test(text)) {
      plays = text;
    } else if (/^(19|20)\d{2}$/.test(text)) {
      year = text;
    } else if (
      !/^(Song|Video|Album|Single|EP|Artist|Playlist)$/i.test(text) &&
      artists.length === 0
    ) {
      artists.push({ name: text });
    }
  }

  return { artists, album, duration, plays, year };
}

function parseResponsiveTrack(
  item: AnyNode,
  fallbackAlbum?: AlbumRef,
  fallbackThumb?: string
): MusicTrack | null {
  const r = item?.musicResponsiveListItemRenderer || item;
  if (!r) return null;

  const flexCols = Array.isArray(r.flexColumns) ? r.flexColumns : [];
  const fixedCols = Array.isArray(r.fixedColumns) ? r.fixedColumns : [];

  const titleRuns =
    flexCols[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
  const title = runsToText(titleRuns);
  if (!title) return null;

  const videoId =
    (r.playlistItemData?.videoId as string | undefined) ||
    (titleRuns[0]?.navigationEndpoint?.watchEndpoint?.videoId as string | undefined) ||
    (r.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer
      ?.playNavigationEndpoint?.watchEndpoint?.videoId as string | undefined);

  if (!videoId) return null;

  const subRuns = flexCols
    .slice(1)
    .flatMap(
      (col: AnyNode) =>
        col?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || []
    );
  const parsedMeta = extractArtistsAndAlbumFromRuns(subRuns);

  const fixedDuration = runsToText(
    fixedCols[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs
  );
  const duration =
    (fixedDuration && isDurationToken(fixedDuration) ? fixedDuration : undefined) ||
    parsedMeta.duration;

  const videoType =
    titleRuns[0]?.navigationEndpoint?.watchEndpoint?.watchEndpointMusicSupportedConfigs
      ?.watchEndpointMusicConfig?.musicVideoType;

  const isVideo =
    videoType === "MUSIC_VIDEO_TYPE_OMV" ||
    videoType === "MUSIC_VIDEO_TYPE_UGC" ||
    subRuns.some((x: AnyNode) => String(x?.text || "").trim() === "Video");

  const hasExplicitBadge =
    Array.isArray(r.badges) &&
    r.badges.some(
      (b: AnyNode) =>
        b?.musicInlineBadgeRenderer?.icon?.iconType === "MUSIC_EXPLICIT_BADGE"
    );

  const thumbnail =
    pickThumbnail(r.thumbnail, 544) ||
    fallbackThumb ||
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return {
    id: videoId,
    videoId,
    source: "youtube",
    title,
    artists:
      parsedMeta.artists.length > 0
        ? parsedMeta.artists
        : [{ name: "Unknown Artist" }],
    album: parsedMeta.album || fallbackAlbum,
    duration,
    durationSeconds: parseDurationSeconds(duration),
    thumbnail,
    plays: parsedMeta.plays,
    explicit: hasExplicitBadge,
    isVideo,
  };
}

function parseResponsiveCardItem(item: AnyNode): MusicCardItem | null {
  const r = item?.musicResponsiveListItemRenderer || item;
  if (!r) return null;

  const flexCols = Array.isArray(r.flexColumns) ? r.flexColumns : [];
  const fixedCols = Array.isArray(r.fixedColumns) ? r.fixedColumns : [];
  const titleRuns =
    flexCols[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
  const title = runsToText(titleRuns);
  if (!title) return null;

  const thumbnail = pickThumbnail(r.thumbnail, 544);
  const browseEndpoint = r.navigationEndpoint?.browseEndpoint;
  const browseId = browseEndpoint?.browseId as string | undefined;
  const pageType =
    browseEndpoint?.browseEndpointContextSupportedConfigs
      ?.browseEndpointContextMusicConfig?.pageType;

  const subRuns = flexCols
    .slice(1)
    .flatMap(
      (col: AnyNode) =>
        col?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || []
    );
  const subText = runsToText(subRuns);

  // Check if playable track first
  const track = parseResponsiveTrack(r);
  if (track) {
    return trackToCard(track);
  }

  if (browseId) {
    if (
      pageType === "MUSIC_PAGE_TYPE_ARTIST" ||
      browseId.startsWith("UC")
    ) {
      return {
        id: browseId,
        kind: "artist",
        title,
        subtitle: subText || "Artist",
        image: thumbnail,
        href: `/artist/${encodeURIComponent(browseId)}`,
        badge: "Artist",
      };
    }
    if (
      pageType === "MUSIC_PAGE_TYPE_ALBUM" ||
      browseId.startsWith("MPREb_")
    ) {
      return {
        id: browseId,
        kind: "album",
        title,
        subtitle: subText || "Album",
        image: thumbnail,
        href: `/album/${encodeURIComponent(browseId)}`,
        badge: "Album",
      };
    }
    if (
      pageType === "MUSIC_PAGE_TYPE_PLAYLIST" ||
      browseId.startsWith("VL") ||
      browseId.startsWith("PL") ||
      browseId.startsWith("RD")
    ) {
      return {
        id: browseId,
        kind: "playlist",
        title,
        subtitle: subText || "Playlist",
        image: thumbnail,
        href: `/playlist/${encodeURIComponent(browseId)}`,
        badge: "Playlist",
      };
    }
  }

  const fixedDur = runsToText(
    fixedCols[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs
  );
  if (fixedDur && r.playlistItemData?.videoId) {
    const vid = String(r.playlistItemData.videoId);
    return {
      id: vid,
      kind: "track",
      title,
      subtitle: subText || fixedDur,
      image: thumbnail,
      href: `/listen/${encodeURIComponent(vid)}`,
      badge: fixedDur,
    };
  }

  return null;
}

function parseTwoRowCardItem(item: AnyNode): MusicCardItem | null {
  const two = item?.musicTwoRowItemRenderer || item;
  if (!two) return null;

  const title = runsToText(two.title?.runs);
  if (!title) return null;

  const subtitle = runsToText(two.subtitle?.runs);
  const image = pickThumbnail(two.thumbnailRenderer, 544);
  const nav = two.navigationEndpoint;
  const browseId = nav?.browseEndpoint?.browseId as string | undefined;
  const videoId = nav?.watchEndpoint?.videoId as string | undefined;
  const pageType =
    nav?.browseEndpoint?.browseEndpointContextSupportedConfigs
      ?.browseEndpointContextMusicConfig?.pageType;

  if (videoId) {
    const meta = extractArtistsAndAlbumFromRuns(two.subtitle?.runs || []);
    const isVideo =
      nav?.watchEndpoint?.watchEndpointMusicSupportedConfigs?.watchEndpointMusicConfig
        ?.musicVideoType !== "MUSIC_VIDEO_TYPE_ATV";
    const track: MusicTrack = {
      id: videoId,
      videoId,
      source: "youtube",
      title,
      artists: meta.artists.length > 0 ? meta.artists : [{ name: subtitle || "Music" }],
      duration: meta.duration,
      durationSeconds: parseDurationSeconds(meta.duration),
      thumbnail: image || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      plays: meta.plays,
      isVideo,
    };
    return trackToCard(track);
  }

  if (browseId) {
    if (
      pageType === "MUSIC_PAGE_TYPE_ALBUM" ||
      browseId.startsWith("MPREb_")
    ) {
      return {
        id: browseId,
        kind: "album",
        title,
        subtitle: subtitle || "Album",
        image,
        href: `/album/${encodeURIComponent(browseId)}`,
        badge: subtitle.includes("Single")
          ? "Single"
          : subtitle.includes("EP")
            ? "EP"
            : "Album",
      };
    }
    if (
      pageType === "MUSIC_PAGE_TYPE_ARTIST" ||
      browseId.startsWith("UC")
    ) {
      return {
        id: browseId,
        kind: "artist",
        title,
        subtitle: subtitle || "Artist",
        image,
        href: `/artist/${encodeURIComponent(browseId)}`,
        badge: "Artist",
      };
    }
    if (
      pageType === "MUSIC_PAGE_TYPE_PLAYLIST" ||
      browseId.startsWith("VL") ||
      browseId.startsWith("PL") ||
      browseId.startsWith("RD")
    ) {
      return {
        id: browseId,
        kind: "playlist",
        title,
        subtitle: subtitle || "Playlist",
        image,
        href: `/playlist/${encodeURIComponent(browseId)}`,
        badge: "Playlist",
      };
    }
  }

  return null;
}

export function trackToCard(track: MusicTrack): MusicCardItem {
  const artistNames = track.artists.map((a) => a.name).join(", ");
  return {
    id: track.id,
    kind: track.isVideo ? "video" : "track",
    title: track.title,
    subtitle: [artistNames, track.album?.name, track.duration]
      .filter(Boolean)
      .join(" · "),
    image: track.thumbnail,
    href: `/listen/${encodeURIComponent(track.id)}`,
    badge: track.duration || (track.isVideo ? "Video" : "Song"),
    isVideo: track.isVideo,
    source: track.source,
    track,
  };
}

function parseWatchNextPanelTrack(item: AnyNode): MusicTrack | null {
  const r = item?.playlistPanelVideoRenderer;
  if (!r || !r.videoId) return null;
  const title = runsToText(r.title?.runs);
  if (!title) return null;

  const longBylineRuns = r.longBylineText?.runs || [];
  const parsed = extractArtistsAndAlbumFromRuns(longBylineRuns);
  const lengthText = runsToText(r.lengthText?.runs);

  return {
    id: String(r.videoId),
    videoId: String(r.videoId),
    source: "youtube",
    title,
    artists:
      parsed.artists.length > 0
        ? parsed.artists
        : [{ name: runsToText(r.shortBylineText?.runs) || "Artist" }],
    album: parsed.album,
    duration: lengthText || parsed.duration,
    durationSeconds: parseDurationSeconds(lengthText || parsed.duration),
    thumbnail:
      pickThumbnail(r.thumbnail, 544) ||
      `https://i.ytimg.com/vi/${r.videoId}/hqdefault.jpg`,
  };
}

function dedupeCards(items: MusicCardItem[]): MusicCardItem[] {
  const seen = new Set<string>();
  const out: MusicCardItem[] = [];
  for (const it of items) {
    if (!it?.id || seen.has(it.id)) continue;
    seen.add(it.id);
    out.push(it);
  }
  return out;
}

function normalizePlaylistBrowseId(id: string): string {
  if (
    id.startsWith("VL") ||
    id.startsWith("MPREb_") ||
    id.startsWith("UC") ||
    id.startsWith("FEmusic")
  ) {
    return id;
  }
  return `VL${id}`;
}

export interface HomePrimaryFeed {
  heroSlides: HeroSlide[];
  newDrops: MusicCardItem[];
  top10: MusicCardItem[];
}

export interface HomeSecondaryFeed {
  globalHits: MusicCardItem[];
  popHits: MusicCardItem[];
  newAlbums: MusicCardItem[];
  musicVideos: MusicCardItem[];
  audiusDrops: MusicCardItem[];
  topArtists: MusicCardItem[];
}

export async function getHomePrimaryFeed(): Promise<HomePrimaryFeed> {
  return cachedFetch("home:primary:v1", 20 * 60 * 1000, async () => {
    const [exploreRes, globalRes, usRes] = await Promise.all([
      ytmPost("browse", { browseId: "FEmusic_explore" }),
      ytmPost("browse", { browseId: "VLPL4fGSI1pDJn6puJdseH2Rt9sMvt9E2M4i" }),
      ytmPost("browse", { browseId: "VLPL4fGSI1pDJn6O1LS0XSdF3RyO0Rq_LDeI" }),
    ]);

    const exploreSecs: AnyNode[] =
      exploreRes?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]
        ?.tabRenderer?.content?.sectionListRenderer?.contents || [];

    const exploreAlbums: MusicCardItem[] = [];
    const exploreTrending: MusicCardItem[] = [];
    const exploreVideos: MusicCardItem[] = [];

    for (const sec of exploreSecs) {
      const sh = sec?.musicCarouselShelfRenderer;
      if (!sh) continue;
      const shelfTitle = runsToText(
        sh.header?.musicCarouselShelfBasicHeaderRenderer?.title?.runs
      ).toLowerCase();
      const cards = (sh.contents || [])
        .map((c: AnyNode) =>
          c.musicTwoRowItemRenderer
            ? parseTwoRowCardItem(c)
            : c.musicResponsiveListItemRenderer
              ? parseResponsiveCardItem(c)
              : null
        )
        .filter((x: MusicCardItem | null): x is MusicCardItem => Boolean(x));

      if (shelfTitle.includes("album") || shelfTitle.includes("single")) {
        exploreAlbums.push(...cards);
      } else if (shelfTitle.includes("video")) {
        exploreVideos.push(...cards);
      } else if (shelfTitle.includes("trending")) {
        exploreTrending.push(...cards);
      }
    }

    const globalRaw: AnyNode[] =
      globalRes?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents
        ?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer
        ?.contents || [];
    const globalCards = globalRaw
      .map((c) => parseResponsiveCardItem(c))
      .filter((x): x is MusicCardItem => Boolean(x));

    const usRaw: AnyNode[] =
      usRes?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents
        ?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer
        ?.contents || [];
    const usCards = usRaw
      .map((c) => parseResponsiveCardItem(c))
      .filter((x): x is MusicCardItem => Boolean(x));

    const newDrops = dedupeCards([
      ...usCards.slice(0, 10),
      ...exploreAlbums.slice(0, 10),
      ...exploreTrending.slice(0, 8),
      ...exploreVideos.slice(0, 8),
    ]);

    const top10 = dedupeCards([...globalCards, ...usCards]).slice(0, 10);

    // Enrich top 5 hero slides with widescreen artist banners when available
    const heroCandidates = dedupeCards([
      ...usCards.slice(0, 4),
      ...globalCards.slice(0, 4),
      ...exploreAlbums.slice(0, 3),
    ]).slice(0, 5);

    const heroSlides: HeroSlide[] = await Promise.all(
      heroCandidates.map(async (item, idx) => {
        const artistId = item.track?.artists?.[0]?.id;
        let bannerUrl = "";
        if (artistId) {
          const artistJson = await ytmPost("browse", { browseId: artistId }, 3500);
          const artistBanner = pickThumbnail(
            artistJson?.header?.musicImmersiveHeaderRenderer?.thumbnail,
            1280
          );
          if (artistBanner) {
            bannerUrl = upscaleBanner(artistBanner);
          }
        }
        const highResCover = upscaleThumbnail(item.image, 1080);
        const desktopImage = bannerUrl || highResCover;

        const artistName =
          item.track?.artists?.map((a) => a.name).join(", ") || item.subtitle;

        return {
          id: item.id,
          kind: item.kind === "album" ? "album" : "track",
          badge: `Trending #${idx + 1} · Hi-Fi Stream`,
          title: item.title,
          subtitle: [
            artistName,
            item.track?.album?.name,
            item.track?.duration,
            item.track?.plays,
          ]
            .filter(Boolean)
            .join(" · "),
          description:
            item.kind === "album"
              ? `Stream the full ${item.badge || "release"} with instant radio queue and synced lyrics on Pluto.`
              : `Listen to ${item.title} by ${artistName} in instant Hi-Fi streaming with synced lyrics and continuous radio.`,
          desktopImage,
          mobileImage: highResCover,
          href: item.href,
          playTrack: item.track,
        };
      })
    );

    return { heroSlides, newDrops, top10 };
  });
}

export async function getHomeSecondaryFeed(): Promise<HomeSecondaryFeed> {
  return cachedFetch("home:secondary:v1", 20 * 60 * 1000, async () => {
    const [exploreRes, globalRes, popRes, chartsRes, audiusTracks] =
      await Promise.all([
        ytmPost("browse", { browseId: "FEmusic_explore" }),
        ytmPost("browse", { browseId: "VLPL4fGSI1pDJn6puJdseH2Rt9sMvt9E2M4i" }),
        ytmPost("browse", {
          browseId: "VLRDCLAK5uy_nmS3YoxSwVVQk9lEQJ0UX4ZCjXsW_psU8",
        }),
        ytmPost("browse", { browseId: "FEmusic_charts" }),
        getAudiusTrending(16),
      ]);

    const exploreSecs: AnyNode[] =
      exploreRes?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]
        ?.tabRenderer?.content?.sectionListRenderer?.contents || [];

    const newAlbums: MusicCardItem[] = [];
    const musicVideos: MusicCardItem[] = [];

    for (const sec of exploreSecs) {
      const sh = sec?.musicCarouselShelfRenderer;
      if (!sh) continue;
      const shelfTitle = runsToText(
        sh.header?.musicCarouselShelfBasicHeaderRenderer?.title?.runs
      ).toLowerCase();
      const cards = (sh.contents || [])
        .map((c: AnyNode) =>
          c.musicTwoRowItemRenderer
            ? parseTwoRowCardItem(c)
            : c.musicResponsiveListItemRenderer
              ? parseResponsiveCardItem(c)
              : null
        )
        .filter((x: MusicCardItem | null): x is MusicCardItem => Boolean(x));

      if (shelfTitle.includes("album") || shelfTitle.includes("single")) {
        newAlbums.push(...cards);
      } else if (shelfTitle.includes("video")) {
        musicVideos.push(...cards);
      }
    }

    const globalRaw: AnyNode[] =
      globalRes?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents
        ?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer
        ?.contents || [];
    const globalHits = dedupeCards(
      globalRaw
        .map((c) => parseResponsiveCardItem(c))
        .filter((x): x is MusicCardItem => Boolean(x))
    ).slice(0, 20);

    const popRaw: AnyNode[] =
      popRes?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents
        ?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer
        ?.contents || [];
    const popHits = dedupeCards(
      popRaw
        .map((c) => parseResponsiveCardItem(c))
        .filter((x): x is MusicCardItem => Boolean(x))
    ).slice(0, 20);

    const chartSecs: AnyNode[] =
      chartsRes?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]
        ?.tabRenderer?.content?.sectionListRenderer?.contents || [];
    const topArtists: MusicCardItem[] = [];
    for (const sec of chartSecs) {
      const sh = sec?.musicCarouselShelfRenderer;
      if (!sh) continue;
      const shelfTitle = runsToText(
        sh.header?.musicCarouselShelfBasicHeaderRenderer?.title?.runs
      ).toLowerCase();
      if (shelfTitle.includes("artist")) {
        const parsed = (sh.contents || [])
          .map((c: AnyNode) =>
            c.musicResponsiveListItemRenderer
              ? parseResponsiveCardItem(c)
              : parseTwoRowCardItem(c)
          )
          .filter((x: MusicCardItem | null): x is MusicCardItem => Boolean(x));
        topArtists.push(...parsed);
      }
    }

    return {
      globalHits,
      popHits,
      newAlbums: dedupeCards(newAlbums).slice(0, 20),
      musicVideos: dedupeCards(musicVideos).slice(0, 20),
      audiusDrops: audiusTracks.map(audiusTrackToCard),
      topArtists: dedupeCards(topArtists).slice(0, 18),
    };
  });
}

async function searchItunesFallback(query: string): Promise<MusicCardItem[]> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=20`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      results?: Array<{
        trackId: number;
        trackName: string;
        artistName: string;
        collectionName?: string;
        artworkUrl100?: string;
        trackTimeMillis?: number;
      }>;
    };
    return (json.results || []).map((item) => {
      const art = (item.artworkUrl100 || "").replace("100x100bb", "544x544bb");
      const sec = item.trackTimeMillis
        ? Math.round(item.trackTimeMillis / 1000)
        : undefined;
      const dur = sec
        ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`
        : undefined;
      return {
        id: `q_${item.trackId}`,
        kind: "track" as const,
        title: item.trackName,
        subtitle: [item.artistName, item.collectionName, dur]
          .filter(Boolean)
          .join(" · "),
        image: art,
        href: `/search?q=${encodeURIComponent(`${item.trackName} ${item.artistName}`)}`,
        badge: dur || "Song",
      };
    });
  } catch {
    return [];
  }
}

export async function searchMusic(opts: {
  q?: string;
  genre?: string;
  filter?: SearchFilter;
  continuation?: string | null;
}): Promise<SearchPageResult> {
  const q = (opts.q || "").trim();
  const genre = (opts.genre || "").trim();
  const filter: SearchFilter = opts.filter || "all";
  const continuation = opts.continuation || null;

  if (filter === "audius") {
    const tracks = await searchAudiusTracks(q || genre || "electronic", 28);
    return {
      items: tracks.map(audiusTrackToCard),
      topResult: null,
      continuation: null,
      hasMore: false,
    };
  }

  // Genre browse via YouTube Music Moods & Genres Category
  if (genre && !q && !continuation) {
    const genreKey = genre.toLowerCase();
    const params = GENRE_PARAMS_MAP[genreKey];
    if (params) {
      const cacheKey = `genre:${genreKey}:${filter}`;
      return cachedFetch(cacheKey, 20 * 60 * 1000, async () => {
        const res = await ytmPost("browse", {
          browseId: "FEmusic_moods_and_genres_category",
          params,
        });
        const secs: AnyNode[] =
          res?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]
            ?.tabRenderer?.content?.sectionListRenderer?.contents || [];

        const items: MusicCardItem[] = [];
        for (const sec of secs) {
          const sh = sec?.musicCarouselShelfRenderer;
          if (!sh) continue;
          const parsed = (sh.contents || [])
            .map((c: AnyNode) =>
              c.musicTwoRowItemRenderer
                ? parseTwoRowCardItem(c)
                : c.musicResponsiveListItemRenderer
                  ? parseResponsiveCardItem(c)
                  : null
            )
            .filter((x: MusicCardItem | null): x is MusicCardItem => Boolean(x));
          items.push(...parsed);
        }

        // Also enrich with top songs search for this genre so users can immediately click songs!
        const songRes = await ytmPost("search", {
          query: `${genre} hits`,
          params: SEARCH_FILTER_PARAMS.songs,
        });
        const songShelf =
          songRes?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer
            ?.content?.sectionListRenderer?.contents?.find(
              (c: AnyNode) => c.musicShelfRenderer
            )?.musicShelfRenderer;
        const songItems = (songShelf?.contents || [])
          .map((c: AnyNode) => parseResponsiveCardItem(c))
          .filter((x: MusicCardItem | null): x is MusicCardItem => Boolean(x));

        const merged =
          filter === "songs"
            ? dedupeCards(songItems)
            : filter === "playlists" || filter === "albums"
              ? dedupeCards(
                  items.filter((i) =>
                    filter === "albums" ? i.kind === "album" : i.kind === "playlist"
                  )
                )
              : dedupeCards([...songItems.slice(0, 14), ...items]);

        return {
          items: merged.slice(0, 42),
          topResult: null,
          continuation: null,
          hasMore: false,
        };
      });
    }
  }

  // Default discovery state (no query, no genre)
  if (!q && !genre && !continuation) {
    if (filter === "all" || filter === "songs") {
      const primary = await getHomePrimaryFeed();
      return {
        items: primary.newDrops,
        topResult: null,
        continuation: null,
        hasMore: false,
      };
    }
    const secondary = await getHomeSecondaryFeed();
    const byFilter =
      filter === "albums"
        ? secondary.newAlbums
        : filter === "videos"
          ? secondary.musicVideos
          : filter === "artists"
            ? secondary.topArtists
            : secondary.globalHits;
    return {
      items: byFilter,
      topResult: null,
      continuation: null,
      hasMore: false,
    };
  }

  const effectiveQuery = q || `${genre} music`;
  const cacheKey = `search:${effectiveQuery.toLowerCase()}:${filter}:${continuation || "p1"}`;

  return cachedFetch(cacheKey, 10 * 60 * 1000, async () => {
    const body: Record<string, unknown> = continuation
      ? { continuation }
      : {
          query: effectiveQuery,
          ...(filter !== "all"
            ? { params: SEARCH_FILTER_PARAMS[filter] }
            : {}),
        };

    const res = await ytmPost("search", body);
    const items: MusicCardItem[] = [];
    let topResult: MusicCardItem | null = null;
    let nextContinuation: string | null = null;

    if (continuation) {
      const shelfCont =
        res?.continuationContents?.musicShelfContinuation;
      const list: AnyNode[] = shelfCont?.contents || [];
      for (const entry of list) {
        const card = parseResponsiveCardItem(entry);
        if (card) items.push(card);
      }
      nextContinuation =
        shelfCont?.continuations?.[0]?.nextContinuationData?.continuation ||
        null;
    } else {
      const sections: AnyNode[] =
        res?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer
          ?.content?.sectionListRenderer?.contents || [];

      for (const sec of sections) {
        if (sec.musicCardShelfRenderer) {
          const card = sec.musicCardShelfRenderer;
          const titleRuns = card.title?.runs || [];
          const title = runsToText(titleRuns);
          const subtitle = runsToText(card.subtitle?.runs);
          const image = pickThumbnail(card.thumbnail, 544);
          const nav = titleRuns[0]?.navigationEndpoint;
          const browseId = nav?.browseEndpoint?.browseId as string | undefined;
          const videoId = nav?.watchEndpoint?.videoId as string | undefined;

          if (title && videoId) {
            const meta = extractArtistsAndAlbumFromRuns(card.subtitle?.runs || []);
            const track: MusicTrack = {
              id: videoId,
              videoId,
              source: "youtube",
              title,
              artists:
                meta.artists.length > 0
                  ? meta.artists
                  : [{ name: subtitle || "Top Result" }],
              album: meta.album,
              duration: meta.duration,
              durationSeconds: parseDurationSeconds(meta.duration),
              thumbnail: image,
            };
            topResult = trackToCard(track);
          } else if (title && browseId) {
            const kind = browseId.startsWith("UC")
              ? "artist"
              : browseId.startsWith("MPREb_")
                ? "album"
                : "playlist";
            topResult = {
              id: browseId,
              kind,
              title,
              subtitle: subtitle || kind,
              image,
              href: `/${kind}/${encodeURIComponent(browseId)}`,
              badge: kind.charAt(0).toUpperCase() + kind.slice(1),
            };
          }

          for (const subItem of card.contents || []) {
            const parsed = parseResponsiveCardItem(subItem);
            if (parsed) items.push(parsed);
          }
        }

        if (sec.musicShelfRenderer) {
          const shelf = sec.musicShelfRenderer;
          for (const entry of shelf.contents || []) {
            const parsed = parseResponsiveCardItem(entry);
            if (parsed) items.push(parsed);
          }
          if (!nextContinuation) {
            nextContinuation =
              shelf.continuations?.[0]?.nextContinuationData?.continuation ||
              null;
          }
        }

        if (sec.itemSectionRenderer) {
          for (const entry of sec.itemSectionRenderer.contents || []) {
            const parsed = parseResponsiveCardItem(entry);
            if (parsed) items.push(parsed);
          }
        }
      }
    }

    let finalItems = dedupeCards(items);
    if (finalItems.length === 0 && !continuation && filter === "all") {
      finalItems = await searchItunesFallback(effectiveQuery);
    }

    return {
      items: finalItems,
      topResult,
      continuation: nextContinuation,
      hasMore: Boolean(nextContinuation),
    };
  });
}

export async function getAlbumDetail(browseId: string): Promise<AlbumDetail | null> {
  const cleanId = decodeURIComponent(browseId).trim();
  if (!cleanId) return null;

  return cachedFetch(`album:${cleanId}`, 30 * 60 * 1000, async () => {
    const res = await ytmPost("browse", { browseId: cleanId });
    if (!res) return null;

    const header =
      res?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents?.[0]?.musicResponsiveHeaderRenderer ||
      res?.header?.musicDetailHeaderRenderer;

    const title = runsToText(header?.title?.runs);
    if (!title) return null;

    const thumbnail = pickThumbnail(header?.thumbnail, 720);
    const subtitleRuns = header?.subtitle?.runs || [];
    const subtitle = runsToText(subtitleRuns);
    const secondSubtitle = runsToText(header?.secondSubtitle?.runs);
    const description = runsToText(
      header?.description?.musicDescriptionShelfRenderer?.description?.runs
    );

    const strapRuns = header?.straplineTextOne?.runs || [];
    const metaFromStrap = extractArtistsAndAlbumFromRuns(strapRuns);
    const metaFromSub = extractArtistsAndAlbumFromRuns(subtitleRuns);
    const artists =
      metaFromStrap.artists.length > 0
        ? metaFromStrap.artists
        : metaFromSub.artists.length > 0
          ? metaFromSub.artists
          : [{ name: runsToText(strapRuns) || "Artist" }];

    const albumRef: AlbumRef = { id: cleanId, name: title };
    const secondaryContents: AnyNode[] =
      res?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents
        ?.sectionListRenderer?.contents ||
      res?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents ||
      [];

    const rawTracks: AnyNode[] =
      secondaryContents[0]?.musicShelfRenderer?.contents ||
      secondaryContents[0]?.musicPlaylistShelfRenderer?.contents ||
      [];

    const tracks = rawTracks
      .map((entry) => parseResponsiveTrack(entry, albumRef, thumbnail))
      .filter((t): t is MusicTrack => Boolean(t))
      .map((t) => ({
        ...t,
        artists:
          t.artists.length === 1 && t.artists[0].name === "Unknown Artist"
            ? artists
            : t.artists,
      }));

    const otherVersions: MusicAlbum[] = [];
    for (const sec of secondaryContents.slice(1)) {
      const sh = sec?.musicCarouselShelfRenderer;
      if (!sh) continue;
      for (const c of sh.contents || []) {
        const card = parseTwoRowCardItem(c);
        if (card && card.kind === "album") {
          otherVersions.push({
            id: card.id,
            title: card.title,
            artists,
            thumbnail: card.image,
            subtitle: card.subtitle,
          });
        }
      }
    }

    return {
      id: cleanId,
      title,
      artists,
      year: metaFromSub.year,
      type: subtitle.split("•")[0]?.trim() || "Album",
      subtitle: [subtitle, secondSubtitle].filter(Boolean).join(" · "),
      description: description || undefined,
      thumbnail,
      tracks,
      otherVersions: otherVersions.slice(0, 12),
    };
  });
}

export async function getArtistDetail(browseId: string): Promise<ArtistDetail | null> {
  const cleanId = decodeURIComponent(browseId).trim();
  if (!cleanId) return null;

  return cachedFetch(`artist:${cleanId}`, 30 * 60 * 1000, async () => {
    const res = await ytmPost("browse", { browseId: cleanId });
    if (!res) return null;

    const header =
      res?.header?.musicImmersiveHeaderRenderer ||
      res?.header?.musicVisualHeaderRenderer ||
      res?.header?.musicDetailHeaderRenderer;

    const name = runsToText(header?.title?.runs);
    if (!name) return null;

    const rawThumb = pickThumbnail(header?.thumbnail, 720);
    const bannerThumbnail = upscaleBanner(rawThumb);
    const subscribers = runsToText(
      header?.subscriptionButton?.subscribeButtonRenderer?.subscriberCountText?.runs
    );
    const description = runsToText(header?.description?.runs);

    const sections: AnyNode[] =
      res?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents || [];

    const topSongs: MusicTrack[] = [];
    const albums: MusicAlbum[] = [];
    const singles: MusicAlbum[] = [];
    const videos: MusicTrack[] = [];
    const playlists: MusicPlaylist[] = [];
    const similarArtists: MusicArtist[] = [];

    for (const sec of sections) {
      if (sec.musicShelfRenderer) {
        const shelfTitle = runsToText(sec.musicShelfRenderer.title?.runs).toLowerCase();
        if (shelfTitle.includes("song") || topSongs.length === 0) {
          for (const entry of sec.musicShelfRenderer.contents || []) {
            const t = parseResponsiveTrack(entry);
            if (t) {
              if (
                t.artists.length === 1 &&
                t.artists[0].name === "Unknown Artist"
              ) {
                t.artists = [{ id: cleanId, name }];
              }
              topSongs.push(t);
            }
          }
        }
      }

      if (sec.musicCarouselShelfRenderer) {
        const sh = sec.musicCarouselShelfRenderer;
        const shelfTitle = runsToText(
          sh.header?.musicCarouselShelfBasicHeaderRenderer?.title?.runs
        ).toLowerCase();

        for (const c of sh.contents || []) {
          const card = parseTwoRowCardItem(c);
          if (!card) continue;

          if (shelfTitle.includes("album")) {
            albums.push({
              id: card.id,
              title: card.title,
              artists: [{ id: cleanId, name }],
              thumbnail: card.image,
              subtitle: card.subtitle,
              type: "Album",
            });
          } else if (shelfTitle.includes("single")) {
            singles.push({
              id: card.id,
              title: card.title,
              artists: [{ id: cleanId, name }],
              thumbnail: card.image,
              subtitle: card.subtitle,
              type: "Single",
            });
          } else if (shelfTitle.includes("video") && card.track) {
            videos.push({ ...card.track, isVideo: true });
          } else if (shelfTitle.includes("playlist") || shelfTitle.includes("featured")) {
            if (card.kind === "playlist") {
              playlists.push({
                id: card.id,
                title: card.title,
                subtitle: card.subtitle,
                thumbnail: card.image,
              });
            }
          } else if (
            shelfTitle.includes("like") ||
            shelfTitle.includes("similar") ||
            card.kind === "artist"
          ) {
            similarArtists.push({
              id: card.id,
              name: card.title,
              subscribers: card.subtitle,
              thumbnail: card.image,
            });
          }
        }
      }
    }

    return {
      id: cleanId,
      name,
      subscribers: subscribers || undefined,
      description: description || undefined,
      thumbnail: rawThumb,
      bannerThumbnail,
      topSongs,
      albums,
      singles,
      videos,
      playlists,
      similarArtists,
    };
  });
}

export async function getPlaylistDetail(
  browseId: string
): Promise<PlaylistDetail | null> {
  const cleanId = decodeURIComponent(browseId).trim();
  if (!cleanId) return null;

  return cachedFetch(`playlist:${cleanId}`, 20 * 60 * 1000, async () => {
    const res = await ytmPost("browse", {
      browseId: normalizePlaylistBrowseId(cleanId),
    });
    if (!res) return null;

    const header =
      res?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents?.[0]?.musicResponsiveHeaderRenderer ||
      res?.header?.musicDetailHeaderRenderer;

    const title = runsToText(header?.title?.runs);
    if (!title) return null;

    const thumbnail = pickThumbnail(header?.thumbnail, 720);
    const subtitle = runsToText(header?.subtitle?.runs);
    const secondSubtitle = runsToText(header?.secondSubtitle?.runs);
    const description = runsToText(
      header?.description?.musicDescriptionShelfRenderer?.description?.runs
    );

    const rawTracks: AnyNode[] =
      res?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents
        ?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer
        ?.contents ||
      res?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer
        ?.contents ||
      [];

    const tracks = rawTracks
      .map((entry) => parseResponsiveTrack(entry))
      .filter((t): t is MusicTrack => Boolean(t));

    return {
      id: cleanId,
      title,
      subtitle: [subtitle, secondSubtitle].filter(Boolean).join(" · ") || undefined,
      author: runsToText(header?.straplineTextOne?.runs) || undefined,
      description: description || undefined,
      trackCount: tracks.length ? `${tracks.length} tracks` : undefined,
      thumbnail,
      tracks,
    };
  });
}

export async function getTrackPlaySession(
  trackId: string,
  fallbackMeta?: { title?: string; artist?: string; image?: string }
): Promise<TrackPlaySession | null> {
  const cleanId = decodeURIComponent(trackId).trim();
  if (!cleanId) return null;

  if (cleanId.startsWith("aud_")) {
    const audTrack = await getAudiusTrackById(cleanId);
    if (!audTrack) return null;
    const [trending, lyrics] = await Promise.all([
      getAudiusTrending(16),
      fetchSyncedLyrics(
        audTrack.title,
        audTrack.artists.map((a) => a.name).join(", "),
        audTrack.durationSeconds
      ),
    ]);
    const queue = [
      audTrack,
      ...trending.filter((t) => t.id !== audTrack.id),
    ];
    return {
      track: audTrack,
      queue,
      relatedTracks: trending.filter((t) => t.id !== audTrack.id).slice(0, 12),
      relatedPlaylists: [],
      lyrics,
    };
  }

  return cachedFetch(`session:${cleanId}`, 20 * 60 * 1000, async () => {
    const nextRes = await ytmPost("next", {
      videoId: cleanId,
      playlistId: `RDAMVM${cleanId}`,
      isAudioOnly: true,
    });

    const tabs: AnyNode[] =
      nextRes?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer
        ?.watchNextTabbedResultsRenderer?.tabs || [];

    const rawQueue: AnyNode[] =
      tabs[0]?.tabRenderer?.content?.musicQueueRenderer?.content
        ?.playlistPanelRenderer?.contents || [];

    const queue = rawQueue
      .map((c) => parseWatchNextPanelTrack(c))
      .filter((t): t is MusicTrack => Boolean(t));

    let activeTrack =
      queue.find((t) => t.videoId === cleanId || t.id === cleanId) || queue[0];

    if (!activeTrack && fallbackMeta?.title) {
      activeTrack = {
        id: cleanId,
        videoId: cleanId,
        source: "youtube",
        title: fallbackMeta.title,
        artists: [{ name: fallbackMeta.artist || "Artist" }],
        thumbnail:
          fallbackMeta.image ||
          `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg`,
      };
    }

    if (!activeTrack) {
      const oe = await fetch(
        `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(cleanId)}&format=json`,
        { signal: AbortSignal.timeout(4000) }
      ).catch(() => null);
      if (!oe || !oe.ok) return null;
      const meta = (await oe.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      activeTrack = {
        id: cleanId,
        videoId: cleanId,
        source: "youtube",
        title: meta.title || "Audio Stream",
        artists: [{ name: meta.author_name || "Artist" }],
        thumbnail:
          meta.thumbnail_url ||
          `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg`,
      };
    }

    const lyricsBrowseId = tabs.find((t) => t.tabRenderer?.title === "Lyrics")
      ?.tabRenderer?.endpoint?.browseEndpoint?.browseId as string | undefined;

    const relatedBrowseId = tabs.find((t) => t.tabRenderer?.title === "Related")
      ?.tabRenderer?.endpoint?.browseEndpoint?.browseId as string | undefined;

    const artistText = activeTrack.artists.map((a) => a.name).join(", ");

    const [lrclibLyrics, ytmLyricsRes, relatedRes] = await Promise.all([
      fetchSyncedLyrics(
        activeTrack.title,
        artistText,
        activeTrack.durationSeconds
      ),
      lyricsBrowseId ? ytmPost("browse", { browseId: lyricsBrowseId }, 4000) : null,
      relatedBrowseId ? ytmPost("browse", { browseId: relatedBrowseId }, 4000) : null,
    ]);

    let lyrics: LyricsPayload = lrclibLyrics;
    if (lyrics.synced.length === 0 && !lyrics.plain && ytmLyricsRes) {
      const ytmPlain = runsToText(
        ytmLyricsRes?.contents?.sectionListRenderer?.contents?.[0]
          ?.musicDescriptionShelfRenderer?.description?.runs
      );
      if (ytmPlain) {
        lyrics = { synced: [], plain: ytmPlain, source: "youtube" };
      }
    }

    const relatedTracks: MusicTrack[] = [];
    const relatedPlaylists: MusicPlaylist[] = [];
    const relSecs: AnyNode[] =
      relatedRes?.contents?.sectionListRenderer?.contents || [];
    for (const sec of relSecs) {
      const sh = sec?.musicCarouselShelfRenderer;
      if (!sh) continue;
      for (const c of sh.contents || []) {
        const card = c.musicResponsiveListItemRenderer
          ? parseResponsiveCardItem(c)
          : parseTwoRowCardItem(c);
        if (!card) continue;
        if (card.track && card.id !== activeTrack.id) {
          relatedTracks.push(card.track);
        } else if (card.kind === "playlist") {
          relatedPlaylists.push({
            id: card.id,
            title: card.title,
            subtitle: card.subtitle,
            thumbnail: card.image,
          });
        }
      }
    }

    const dedupedQueue =
      queue.length > 0
        ? queue
        : [activeTrack, ...relatedTracks.slice(0, 15)];

    return {
      track: activeTrack,
      queue: dedupedQueue,
      relatedTracks: relatedTracks.slice(0, 14),
      relatedPlaylists: relatedPlaylists.slice(0, 10),
      lyrics,
    };
  });
}

export async function isYouTubeEmbeddable(videoId: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`,
      { signal: AbortSignal.timeout(3000) }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function resolveEmbeddableFallback(opts: {
  title: string;
  artist?: string;
  excludeVideoId?: string;
}): Promise<string | null> {
  const q = `${opts.title} ${opts.artist || ""} official audio lyrics`.trim();
  const res = await searchMusic({ q, filter: "songs" });
  const candidates = res.items
    .map((item) => item.track?.videoId)
    .filter(
      (vid): vid is string =>
        Boolean(vid) && vid !== opts.excludeVideoId
    )
    .slice(0, 5);

  for (const vid of candidates) {
    if (await isYouTubeEmbeddable(vid)) {
      return vid;
    }
  }

  const videoRes = await searchMusic({
    q: `${opts.title} ${opts.artist || ""}`.trim(),
    filter: "videos",
  });
  for (const item of videoRes.items.slice(0, 4)) {
    const vid = item.track?.videoId;
    if (vid && vid !== opts.excludeVideoId && (await isYouTubeEmbeddable(vid))) {
      return vid;
    }
  }

  return null;
}
