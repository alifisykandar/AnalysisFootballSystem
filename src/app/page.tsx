import React from "react";
import FootballStudioApp from "@/components/FootballStudioApp";
import {
  fetchBatchPlayerPhotos,
  fetchLeagueMatches,
  fetchMatchDetail,
} from "@/lib/espn";
import { getShowcaseMatchCard, getShowcaseMatchDetail } from "@/lib/showcaseMatch";
import { LeagueId, MatchDetail, MatchSummaryCard } from "@/lib/types";

export const revalidate = 30;

export default async function HomePage() {
  const defaultLeague: LeagueId = "ita.1";
  let initialMatches: MatchSummaryCard[] = [];
  let initialMatchDetail: MatchDetail | null = null;
  let initialPhotos: Record<string, string | null> = {};

  try {
    initialMatches = await fetchLeagueMatches(defaultLeague);
    if (initialMatches.length > 0) {
      initialMatchDetail = await fetchMatchDetail(
        defaultLeague,
        initialMatches[0].id
      );
    }
  } catch {
    initialMatches = [getShowcaseMatchCard()];
    initialMatchDetail = getShowcaseMatchDetail();
  }

  if (initialMatchDetail) {
    try {
      const allNames = [
        ...initialMatchDetail.homeStarters,
        ...initialMatchDetail.awayStarters,
        ...initialMatchDetail.homeBench,
        ...initialMatchDetail.awayBench,
      ].map((p) => p.name);
      initialPhotos = await fetchBatchPlayerPhotos(allNames);
    } catch {
      initialPhotos = {};
    }
  }

  return (
    <FootballStudioApp
      initialLeague={defaultLeague}
      initialMatches={initialMatches}
      initialMatchDetail={initialMatchDetail}
      initialPhotos={initialPhotos}
    />
  );
}
