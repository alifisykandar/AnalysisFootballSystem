import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { fetchMatchDetail } from "@/lib/espn";
import { isValidLeagueId } from "@/lib/leagues";

export async function GET(
  _request: Request,
  context: { params: Promise<{ league: string; eventId: string }> }
) {
  const startedAt = performance.now();
  const { league, eventId } = await context.params;

  if (!isValidLeagueId(league) || !eventId) {
    metric("football.match_detail.requests", 1, { league: "invalid", outcome: "bad_request" });
    return NextResponse.json({ error: "Invalid league or event ID" }, { status: 400 });
  }

  try {
    const match = await fetchMatchDetail(league, eventId);
    metric("football.match_detail.requests", 1, { league, outcome: "success" });
    return NextResponse.json(
      { match },
      { headers: { "Cache-Control": "public, s-maxage=45, stale-while-revalidate=90" } }
    );
  } catch (err) {
    metric("football.match_detail.requests", 1, { league, outcome: "error" });
    return NextResponse.json(
      { error: "Failed to load match details", detail: String(err) },
      { status: 502 }
    );
  } finally {
    metric("football.match_detail.duration_ms", performance.now() - startedAt, { league });
  }
}
