import React from "react";
import FootballStudioApp from "@/components/FootballStudioApp";
import { fetchLeagueMatches, fetchMatchDetail } from "@/lib/espn";
import { getShowcaseMatchCard, getShowcaseMatchDetail } from "@/lib/showcaseMatch";
import { LeagueId, MatchDetail, MatchSummaryCard } from "@/lib/types";

export const revalidate = 60;

export default async function HomePage() {
  const defaultLeague: LeagueId = "ita.1";
  let initialMatches: MatchSummaryCard[] = [];
  let initialMatchDetail: MatchDetail | null = null;

  try {
    initialMatches = await fetchLeagueMatches(defaultLeague);
    if (initialMatches.length > 0) {
      initialMatchDetail = await fetchMatchDetail(
        defaultLeague,
        initialMatches[0].id
      );
    }
  } catch {
    // Graceful SSR fallback to showcase Serie A match if upstream temporarily slow
    initialMatches = [getShowcaseMatchCard()];
    initialMatchDetail = getShowcaseMatchDetail();
  }

  return (
    <FootballStudioApp
      initialLeague={defaultLeague}
      initialMatches={initialMatches}
      initialMatchDetail={initialMatchDetail}
    />
  );
}
