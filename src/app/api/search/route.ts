import { NextRequest, NextResponse } from "next/server";
import { searchMusic } from "@/lib/music-api";
import type { SearchFilter } from "@/lib/music-types";

const VALID_FILTERS = new Set<SearchFilter>([
  "all",
  "songs",
  "videos",
  "albums",
  "artists",
  "playlists",
  "audius",
]);

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  const genre = req.nextUrl.searchParams.get("genre") || "";
  const rawFilter = (req.nextUrl.searchParams.get("filter") || "all") as SearchFilter;
  const filter = VALID_FILTERS.has(rawFilter) ? rawFilter : "all";
  const continuation = req.nextUrl.searchParams.get("continuation") || null;

  try {
    const data = await searchMusic({ q, genre, filter, continuation });
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    console.error("Search API error:", err);
    return NextResponse.json(
      { items: [], topResult: null, continuation: null, hasMore: false },
      { status: 500 }
    );
  }
}
