import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { fetchLeagueMatches } from "@/lib/espn";
import { isValidLeagueId } from "@/lib/leagues";

export async function GET(
  _request: Request,
  context: { params: Promise<{ league: string }> }
) {
  const startedAt = performance.now();
  const { league } = await context.params;

  if (!isValidLeagueId(league)) {
    metric("football.matches.requests", 1, { league: "invalid", outcome: "bad_request" });
    return NextResponse.json({ error: "Unsupported league ID" }, { status: 400 });
  }

  try {
    const matches = await fetchLeagueMatches(league);
    metric("football.matches.requests", 1, { league, outcome: "success" });
    return NextResponse.json(
      { league, matches },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
    );
  } catch (err) {
    metric("football.matches.requests", 1, { league, outcome: "error" });
    return NextResponse.json(
      { error: "Failed to fetch live matches", detail: String(err) },
      { status: 502 }
    );
  } finally {
    metric("football.matches.duration_ms", performance.now() - startedAt, { league });
  }
}
