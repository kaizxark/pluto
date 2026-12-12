import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const trackId = req.nextUrl.searchParams.get("audiusId") || "";
  const cleanId = trackId.replace(/^aud_/, "").trim();
  if (!cleanId || !/^[a-zA-Z0-9_-]{3,40}$/.test(cleanId)) {
    return NextResponse.json({ error: "Invalid audiusId" }, { status: 400 });
  }

  try {
    const upstream = await fetch(
      `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(cleanId)}/stream?app_name=pluto`,
      {
        headers: {
          "User-Agent": "PlutoMusic/1.0",
          ...(req.headers.get("range") ? { Range: req.headers.get("range")! } : {}),
        },
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!upstream.ok) {
      return new NextResponse(`Upstream error: ${upstream.status}`, {
        status: upstream.status,
      });
    }

    const headers: Record<string, string> = {
      "Content-Type": upstream.headers.get("content-type") || "audio/mpeg",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=86400",
    };
    const cl = upstream.headers.get("content-length");
    const cr = upstream.headers.get("content-range");
    const ar = upstream.headers.get("accept-ranges");
    if (cl) headers["Content-Length"] = cl;
    if (cr) headers["Content-Range"] = cr;
    if (ar) headers["Accept-Ranges"] = ar;

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return NextResponse.json({ error: "Audio proxy failed" }, { status: 502 });
  }
}
