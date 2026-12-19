import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { fetchLeagueStandings } from "@/lib/espn";
import { isValidLeagueId } from "@/lib/leagues";

export async function GET(
  _request: Request,
  context: { params: Promise<{ league: string }> }
) {
  const startedAt = performance.now();
  const { league } = await context.params;

  if (!isValidLeagueId(league)) {
    metric("football.standings.requests", 1, { league: "invalid", outcome: "bad_request" });
    return NextResponse.json({ error: "Unsupported league ID" }, { status: 400 });
  }

  try {
    const standings = await fetchLeagueStandings(league);
    metric("football.standings.requests", 1, { league, outcome: "success" });
    return NextResponse.json(
      { league, standings },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch (err) {
    metric("football.standings.requests", 1, { league, outcome: "error" });
    return NextResponse.json(
      { error: "Failed to load league standings", detail: String(err) },
      { status: 502 }
    );
  } finally {
    metric("football.standings.duration_ms", performance.now() - startedAt, { league });
  }
}
