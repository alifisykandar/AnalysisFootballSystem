import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { fetchBatchPlayerPhotos } from "@/lib/espn";

export async function POST(request: Request) {
  const startedAt = performance.now();

  try {
    const body = (await request.json()) as { names?: string[] };
    const names = Array.isArray(body?.names) ? body.names : [];
    if (names.length === 0) {
      metric("football.player_photos.requests", 1, { outcome: "bad_request" });
      return NextResponse.json({ photos: {} }, { status: 400 });
    }

    const photos = await fetchBatchPlayerPhotos(names);
    const resolvedCount = Object.values(photos).filter(Boolean).length;
    metric("football.player_photos.requests", 1, { outcome: "success" });
    metric("football.player_photos.resolved_count", resolvedCount);

    return NextResponse.json(
      { photos },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" } }
    );
  } catch (err) {
    metric("football.player_photos.requests", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Failed to resolve player photos", detail: String(err) },
      { status: 502 }
    );
  } finally {
    metric("football.player_photos.duration_ms", performance.now() - startedAt);
  }
}
