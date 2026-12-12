import { cachedFetch } from "@/lib/cache";
import type { LyricsLine, LyricsPayload } from "@/lib/music-types";

function parseLrc(raw: string): LyricsLine[] {
  const lines: LyricsLine[] = [];
  for (const row of raw.split(/\r?\n/)) {
    const match = row.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/);
    if (!match) continue;
    const mins = Number(match[1]);
    const secs = Number(match[2]);
    const fracRaw = match[3] || "0";
    const ms =
      fracRaw.length === 1
        ? Number(fracRaw) * 100
        : fracRaw.length === 2
          ? Number(fracRaw) * 10
          : Number(fracRaw.slice(0, 3));
    const time = mins * 60 + secs + ms / 1000;
    const text = match[4].trim();
    if (text) {
      lines.push({ time, text });
    }
  }
  return lines;
}

function cleanTrackTitleForLyrics(title: string): string {
  return title
    .replace(/\((?:feat\.|ft\.|official|video|audio|lyric|lyrics|remaster)[^)]*\)/gi, "")
    .replace(/\[(?:official|video|audio|lyric|lyrics|hd|4k)[^\]]*\]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchSyncedLyrics(
  title: string,
  artist: string,
  durationSeconds?: number
): Promise<LyricsPayload> {
  const cleanTitle = cleanTrackTitleForLyrics(title);
  const cleanArtist = artist.split(/,|&|feat\.|ft\./i)[0]?.trim() || artist;
  const cacheKey = `lyrics:${cleanArtist.toLowerCase()}:${cleanTitle.toLowerCase()}`;

  return cachedFetch(cacheKey, 6 * 60 * 60 * 1000, async () => {
    try {
      const params = new URLSearchParams({
        track_name: cleanTitle,
        artist_name: cleanArtist,
      });
      if (durationSeconds && durationSeconds > 0) {
        params.set("duration", String(Math.round(durationSeconds)));
      }

      const directRes = await fetch(
        `https://lrclib.net/api/get?${params.toString()}`,
        {
          headers: { "User-Agent": "PlutoMusic/1.0" },
          signal: AbortSignal.timeout(3500),
        }
      );

      if (directRes.ok) {
        const json = (await directRes.json()) as {
          syncedLyrics?: string | null;
          plainLyrics?: string | null;
        };
        const synced = json.syncedLyrics ? parseLrc(json.syncedLyrics) : [];
        if (synced.length > 0 || json.plainLyrics) {
          return {
            synced,
            plain: json.plainLyrics || null,
            source: "lrclib",
          };
        }
      }

      const searchParams = new URLSearchParams({
        q: `${cleanTitle} ${cleanArtist}`.trim(),
      });
      const searchRes = await fetch(
        `https://lrclib.net/api/search?${searchParams.toString()}`,
        {
          headers: { "User-Agent": "PlutoMusic/1.0" },
          signal: AbortSignal.timeout(3500),
        }
      );

      if (searchRes.ok) {
        const list = (await searchRes.json()) as Array<{
          syncedLyrics?: string | null;
          plainLyrics?: string | null;
          duration?: number;
        }>;
        const best =
          list.find((item) => item.syncedLyrics) ||
          list.find((item) => item.plainLyrics);
        if (best) {
          const synced = best.syncedLyrics ? parseLrc(best.syncedLyrics) : [];
          return {
            synced,
            plain: best.plainLyrics || null,
            source: "lrclib",
          };
        }
      }
    } catch {
      // fall through to YouTube Music lyrics fallback
    }

    return { synced: [], plain: null, source: "none" };
  });
}
