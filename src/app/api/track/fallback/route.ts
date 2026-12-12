import { NextRequest, NextResponse } from "next/server";
import { resolveEmbeddableFallback } from "@/lib/music-api";

export async function GET(req: NextRequest) {
  const title = req.nextUrl.searchParams.get("title") || "";
  const artist = req.nextUrl.searchParams.get("artist") || "";
  const exclude = req.nextUrl.searchParams.get("exclude") || "";

  if (!title.trim()) {
    return NextResponse.json({ videoId: null }, { status: 400 });
  }

  try {
    const videoId = await resolveEmbeddableFallback({
      title,
      artist,
      excludeVideoId: exclude,
    });
    return NextResponse.json({ videoId });
  } catch {
    return NextResponse.json({ videoId: null }, { status: 500 });
  }
}
