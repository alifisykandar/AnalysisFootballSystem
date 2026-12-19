import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { fetchLivePlayerProfile } from "@/lib/espn";

export async function GET(request: Request) {
  const startedAt = performance.now();
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name")?.trim() || "";
  const id = searchParams.get("id")?.trim() || null;

  if (!name) {
    metric("football.player_profile.requests", 1, { outcome: "bad_request" });
    return NextResponse.json({ error: "Missing player name" }, { status: 400 });
  }

  try {
    const profile = await fetchLivePlayerProfile(name, id);
    metric("football.player_profile.requests", 1, {
      outcome: "success",
      has_photo: profile.photoUrl ? "yes" : "no",
    });
    return NextResponse.json(
      { profile },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" } }
    );
  } catch (err) {
    metric("football.player_profile.requests", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Failed to enrich player profile", detail: String(err) },
      { status: 502 }
    );
  } finally {
    metric("football.player_profile.duration_ms", performance.now() - startedAt);
  }
}
