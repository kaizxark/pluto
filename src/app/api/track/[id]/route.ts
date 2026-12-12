import { NextRequest, NextResponse } from "next/server";
import { getTrackPlaySession } from "@/lib/music-api";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const title = req.nextUrl.searchParams.get("title") || undefined;
  const artist = req.nextUrl.searchParams.get("artist") || undefined;
  const image = req.nextUrl.searchParams.get("image") || undefined;

  try {
    const session = await getTrackPlaySession(id, { title, artist, image });
    if (!session) {
      return NextResponse.json({ error: "Track not found" }, { status: 404 });
    }
    return NextResponse.json(session, {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
      },
    });
  } catch (err) {
    console.error("Track session error:", err);
    return NextResponse.json(
      { error: "Could not load track" },
      { status: 500 }
    );
  }
}
