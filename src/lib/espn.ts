import {
  CareerEntry,
  FootPreference,
  LeagueId,
  LiveEnrichedProfile,
  MatchDetail,
  MatchStatRow,
  MatchSummaryCard,
  MatchTimelineEvent,
  PlayerProfile,
  StandingRow,
} from "./types";
import { getClubManager, LEAGUE_MAP, normalizeTeamColor } from "./leagues";
import { layoutTeamOnPitch, mapEspnPositionToCode } from "./formations";
import {
  cmToImperial,
  enrichScoutingProfile,
  getCountryFlagUrl,
  inchesToCm,
  kgToImperial,
  lbsToKg,
} from "./scouting";
import {
  getShowcaseMatchCard,
  getShowcaseMatchDetail,
  SHOWCASE_MATCH_ID,
} from "./showcaseMatch";

const ESPN_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json",
};

const WIKI_HEADERS = {
  "User-Agent":
    "PitchCastFootballStudio/1.0 (https://github.com/alifisykandar/AnalysisFootballSystem)",
  Accept: "application/json",
};

/* eslint-disable @typescript-eslint/no-explicit-any */

async function fetchJson(url: string, headers: Record<string, string>, revalidate = 60): Promise<any> {
  const res = await fetch(url, {
    headers,
    next: { revalidate },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
}

function formatDateYYYYMMDD(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function getRollingDates(): string[] {
  const now = new Date();
  const dates: string[] = [];
  // Last 7 days + today + next 3 days = 11 days of live/recent/upcoming European football
  for (let offset = -7; offset <= 3; offset++) {
    const dt = new Date(now.getTime() + offset * 86400 * 1000);
    dates.push(formatDateYYYYMMDD(dt));
  }
  return dates;
}

function mapScoreboardEvent(ev: any, leagueId: LeagueId): MatchSummaryCard | null {
  const comp = ev?.competitions?.[0];
  if (!comp || !comp.competitors || comp.competitors.length < 2) return null;

  const homeComp =
    comp.competitors.find((c: any) => c.homeAway === "home") || comp.competitors[0];
  const awayComp =
    comp.competitors.find((c: any) => c.homeAway === "away") || comp.competitors[1];

  const stateRaw = ev?.status?.type?.state || "pre";
  const statusState: "pre" | "in" | "post" =
    stateRaw === "in" ? "in" : stateRaw === "post" ? "post" : "pre";

  return {
    id: String(ev.id),
    leagueId,
    date: ev.date || new Date().toISOString(),
    statusState,
    statusDetail: ev?.status?.type?.detail || ev?.status?.type?.shortDetail || "Scheduled",
    statusShort: ev?.status?.type?.shortDetail || (statusState === "post" ? "FT" : "PRE"),
    venue: comp?.venue?.fullName || "",
    home: {
      id: String(homeComp.team?.id || ""),
      name: homeComp.team?.displayName || "Home",
      shortName: homeComp.team?.shortDisplayName || homeComp.team?.displayName || "Home",
      abbreviation: homeComp.team?.abbreviation || "HOM",
      logoUrl:
        homeComp.team?.logo ||
        `https://a.espncdn.com/i/teamlogos/soccer/500/${homeComp.team?.id}.png`,
      color: normalizeTeamColor(homeComp.team?.color, "#10B981"),
      score: statusState === "pre" ? "" : String(homeComp.score ?? "0"),
      winner: Boolean(homeComp.winner),
    },
    away: {
      id: String(awayComp.team?.id || ""),
      name: awayComp.team?.displayName || "Away",
      shortName: awayComp.team?.shortDisplayName || awayComp.team?.displayName || "Away",
      abbreviation: awayComp.team?.abbreviation || "AWY",
      logoUrl:
        awayComp.team?.logo ||
        `https://a.espncdn.com/i/teamlogos/soccer/500/${awayComp.team?.id}.png`,
      color: normalizeTeamColor(awayComp.team?.color, "#3B82F6"),
      score: statusState === "pre" ? "" : String(awayComp.score ?? "0"),
      winner: Boolean(awayComp.winner),
    },
  };
}

export async function fetchLeagueMatches(leagueId: LeagueId): Promise<MatchSummaryCard[]> {
  const dates = getRollingDates();
  const requests = dates.map((d) =>
    fetchJson(
      `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueId}/scoreboard?dates=${d}`,
      ESPN_HEADERS,
      60
    )
  );

  // Also fetch default scoreboard in case rolling window misses matchday
  requests.push(
    fetchJson(
      `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueId}/scoreboard`,
      ESPN_HEADERS,
      60
    )
  );

  const settled = await Promise.allSettled(requests);
  const byId = new Map<string, MatchSummaryCard>();

  for (const res of settled) {
    if (res.status !== "fulfilled") continue;
    const events: any[] = res.value?.events || [];
    for (const ev of events) {
      const card = mapScoreboardEvent(ev, leagueId);
      if (card && !byId.has(card.id)) {
        byId.set(card.id, card);
      }
    }
  }

  const all = Array.from(byId.values());

  // Sort: LIVE first -> Completed (most recent first) -> Upcoming (soonest first)
  const live = all
    .filter((m) => m.statusState === "in")
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const finished = all
    .filter((m) => m.statusState === "post")
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const upcoming = all
    .filter((m) => m.statusState === "pre")
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const combined = [...live, ...finished, ...upcoming];

  // For Serie A, prioritize Como vs Bologna (matching user's Serie A reference) at the top
  if (leagueId === "ita.1") {
    const cbIdx = combined.findIndex(
      (m) =>
        m.home.name.toLowerCase().includes("como") &&
        m.away.name.toLowerCase().includes("bologna")
    );
    if (cbIdx > 0) {
      const [cbMatch] = combined.splice(cbIdx, 1);
      return [{ ...cbMatch, featured: true }, ...combined];
    }
    if (cbIdx === 0) {
      combined[0] = { ...combined[0], featured: true };
      return combined;
    }
    return [getShowcaseMatchCard(), ...combined];
  }

  return combined;
}

interface RosterBioEntry {
  id: string;
  age: number | null;
  dateOfBirth: string | null;
  heightCm: number | null;
  weightKg: number | null;
  nationality: string | null;
  countryCode: string | null;
  flagUrl: string | null;
  jersey: string | null;
  positionAbbr: string | null;
  positionName: string | null;
  displayName: string;
  shortName: string;
  firstName: string;
  lastName: string;
}

async function fetchTeamRosterMap(
  leagueId: LeagueId,
  teamId: string
): Promise<{ map: Map<string, RosterBioEntry>; list: RosterBioEntry[] }> {
  const map = new Map<string, RosterBioEntry>();
  const list: RosterBioEntry[] = [];
  if (!teamId) return { map, list };

  try {
    const data = await fetchJson(
      `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueId}/teams/${teamId}/roster`,
      ESPN_HEADERS,
      3600
    );
    const athletes: any[] = data?.athletes || [];
    for (const a of athletes) {
      const id = String(a.id || "");
      if (!id) continue;
      const entry: RosterBioEntry = {
        id,
        age: typeof a.age === "number" ? a.age : null,
        dateOfBirth: a.dateOfBirth || null,
        heightCm: inchesToCm(typeof a.height === "number" ? a.height : null),
        weightKg: lbsToKg(typeof a.weight === "number" ? a.weight : null),
        nationality: a.citizenship || null,
        countryCode: a.citizenshipCountry?.abbreviation || null,
        flagUrl: a.flag?.href || getCountryFlagUrl(a.citizenshipCountry?.abbreviation),
        jersey: a.jersey ? String(a.jersey) : null,
        positionAbbr: a.position?.abbreviation || null,
        positionName: a.position?.displayName || a.position?.name || null,
        displayName: a.displayName || a.fullName || "Player",
        shortName: a.shortName || a.displayName || "Player",
        firstName: a.firstName || (a.displayName || "").split(" ")[0] || "",
        lastName:
          a.lastName ||
          (a.displayName || "").split(" ").slice(1).join(" ") ||
          a.displayName ||
          "",
      };
      map.set(id, entry);
      list.push(entry);
    }
  } catch {
    // Graceful fallback if roster endpoint temporarily unavailable
  }
  return { map, list };
}

function getStatNum(stats: any[] | undefined, name: string): number {
  if (!Array.isArray(stats)) return 0;
  const found = stats.find((s) => s?.name === name);
  return typeof found?.value === "number" ? found.value : 0;
}

function computeMatchRating(params: {
  id: string;
  starter: boolean;
  subbedIn: boolean;
  goals: number;
  assists: number;
  yellowCard: boolean;
  redCard: boolean;
  stats: any[] | undefined;
  teamWon: boolean;
  teamLost: boolean;
  isGk: boolean;
}): number | null {
  if (!params.starter && !params.subbedIn) return null;

  let base = params.starter ? 6.3 : 6.1;
  if (params.teamWon) base += 0.35;
  if (params.teamLost) base -= 0.3;

  const shotsOnTarget = getStatNum(params.stats, "shotsOnTarget");
  const totalShots = getStatNum(params.stats, "totalShots");
  const saves = getStatNum(params.stats, "saves");
  const goalsConceded = getStatNum(params.stats, "goalsConceded");
  const foulsCommitted = getStatNum(params.stats, "foulsCommitted");
  const foulsSuffered = getStatNum(params.stats, "foulsSuffered");

  base += params.goals * 1.15;
  base += params.assists * 0.75;
  base += Math.min(shotsOnTarget, 4) * 0.18;
  base += Math.min(totalShots, 4) * 0.05;
  base += Math.min(foulsSuffered, 4) * 0.08;
  base -= Math.min(foulsCommitted, 5) * 0.1;
  if (params.yellowCard) base -= 0.35;
  if (params.redCard) base -= 1.6;

  if (params.isGk) {
    base += Math.min(saves, 8) * 0.25;
    base -= Math.min(goalsConceded, 5) * 0.35;
  }

  // Deterministic micro-variance (-0.35 to +0.35) so teammates have realistic distinct ratings
  let h = 0;
  for (let i = 0; i < params.id.length; i++) {
    h = (h * 31 + params.id.charCodeAt(i)) % 1000;
  }
  base += ((h % 71) - 35) / 100;

  const clamped = Math.max(4.4, Math.min(9.5, base));
  return Number(clamped.toFixed(1));
}

function buildProjectedSquad(
  rosterList: RosterBioEntry[],
  team: MatchDetail["home"],
  leagueId: LeagueId,
  side: "home" | "away"
): { starters: PlayerProfile[]; bench: PlayerProfile[] } {
  const gks = rosterList.filter((p) => (p.positionAbbr || "").startsWith("G"));
  const defs = rosterList.filter((p) =>
    ["D", "CB", "CD", "LB", "RB", "LWB", "RWB"].some((k) =>
      (p.positionAbbr || "").toUpperCase().startsWith(k)
    )
  );
  const mids = rosterList.filter((p) =>
    ["M", "CM", "CDM", "CAM", "DM", "AM", "LM", "RM"].some((k) =>
      (p.positionAbbr || "").toUpperCase().startsWith(k)
    )
  );
  const fwds = rosterList.filter((p) =>
    ["F", "ST", "CF", "LW", "RW"].some((k) =>
      (p.positionAbbr || "").toUpperCase().startsWith(k)
    )
  );

  const pickedIds = new Set<string>();
  const pick = (pool: RosterBioEntry[], count: number) => {
    const out: RosterBioEntry[] = [];
    for (const item of pool) {
      if (out.length >= count) break;
      if (!pickedIds.has(item.id)) {
        pickedIds.add(item.id);
        out.push(item);
      }
    }
    return out;
  };

  const starterRaw = [
    ...pick(gks, 1),
    ...pick(defs, 4),
    ...pick(mids, 3),
    ...pick(fwds, 3),
  ];

  // Fill to 11 if needed
  for (const item of rosterList) {
    if (starterRaw.length >= 11) break;
    if (!pickedIds.has(item.id)) {
      pickedIds.add(item.id);
      starterRaw.push(item);
    }
  }

  const benchRaw = rosterList.filter((p) => !pickedIds.has(p.id)).slice(0, 12);

  const toProfile = (r: RosterBioEntry, starter: boolean, idx: number): PlayerProfile => {
    const pos = mapEspnPositionToCode(r.positionAbbr, r.positionName);
    const scout = enrichScoutingProfile({
      id: r.id,
      name: r.displayName,
      mainPosition: pos,
      rawPositionAbbr: r.positionAbbr || undefined,
      heightCm: r.heightCm,
      weightKg: r.weightKg,
    });

    return {
      id: r.id,
      name: r.displayName,
      shortName: r.shortName,
      firstName: r.firstName,
      lastName: r.lastName,
      jersey: r.jersey || String(idx + 1),
      age: r.age,
      dateOfBirth: r.dateOfBirth,
      heightCm: scout.heightCm,
      heightImperial: scout.heightImperial,
      weightKg: scout.weightKg,
      weightImperial: scout.weightImperial,
      nationality: r.nationality || "Europe",
      countryCode: r.countryCode || "",
      flagUrl: r.flagUrl,
      preferredFoot: scout.preferredFoot,
      weakFoot: scout.weakFoot,
      mainPosition: scout.mainPosition,
      mainPositionName: scout.mainPositionName,
      alternativePositions: scout.alternativePositions,
      roleGroup: scout.roleGroup,
      photoUrl: null,
      jerseyImageUrl: null,
      teamId: team.id,
      teamName: team.name,
      teamShortName: team.shortName,
      teamLogoUrl: team.logoUrl,
      teamColor: team.color,
      teamAltColor: team.altColor,
      leagueId,
      starter,
      formationPlace: starter ? idx + 1 : null,
      pitchX: 50,
      pitchY: 50,
      rating: null,
      goals: 0,
      assists: 0,
      yellowCard: false,
      redCard: false,
      subbedOut: false,
      subbedOutMinute: null,
      subbedIn: false,
      subbedInMinute: null,
      scoutingSource: scout.scoutingSource,
    };
  };

  const starterProfiles = layoutTeamOnPitch(
    starterRaw.map((r, i) => ({
      ...toProfile(r, true, i),
      rawPositionAbbr: r.positionAbbr || undefined,
      rawPositionName: r.positionName || undefined,
    })),
    "4-3-3",
    side
  );

  const benchProfiles = benchRaw.map((r, i) => toProfile(r, false, i + 12));

  return { starters: starterProfiles, bench: benchProfiles };
}

export async function fetchMatchDetail(
  leagueId: LeagueId,
  eventId: string
): Promise<MatchDetail> {
  if (eventId === SHOWCASE_MATCH_ID) {
    return getShowcaseMatchDetail();
  }

  const summ = await fetchJson(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueId}/summary?event=${eventId}`,
    ESPN_HEADERS,
    45
  );

  const headerComp = summ?.header?.competitions?.[0];
  const competitors: any[] = headerComp?.competitors || [];
  const homeComp =
    competitors.find((c) => c.homeAway === "home") || competitors[0] || {};
  const awayComp =
    competitors.find((c) => c.homeAway === "away") || competitors[1] || {};

  const statusRaw = headerComp?.status?.type?.state || "pre";
  const statusState: "pre" | "in" | "post" =
    statusRaw === "in" ? "in" : statusRaw === "post" ? "post" : "pre";

  const rosters: any[] = summ?.rosters || [];
  const homeRosterObj =
    rosters.find((r) => r.homeAway === "home") || rosters[0] || null;
  const awayRosterObj =
    rosters.find((r) => r.homeAway === "away") || rosters[1] || null;

  const homeTeamId = String(homeComp.team?.id || homeRosterObj?.team?.id || "");
  const awayTeamId = String(awayComp.team?.id || awayRosterObj?.team?.id || "");

  // Fetch both teams' full live rosters in parallel to populate real height, weight, age & nationality!
  const [homeBioRes, awayBioRes] = await Promise.all([
    fetchTeamRosterMap(leagueId, homeTeamId),
    fetchTeamRosterMap(leagueId, awayTeamId),
  ]);

  const homeTeam: MatchDetail["home"] = {
    id: homeTeamId,
    name: homeComp.team?.displayName || homeRosterObj?.team?.displayName || "Home",
    shortName:
      homeComp.team?.shortDisplayName ||
      homeComp.team?.displayName ||
      "Home",
    abbreviation: homeComp.team?.abbreviation || "HOM",
    logoUrl:
      homeComp.team?.logos?.[0]?.href ||
      homeRosterObj?.team?.logos?.[0]?.href ||
      `https://a.espncdn.com/i/teamlogos/soccer/500/${homeTeamId}.png`,
    color: normalizeTeamColor(
      homeRosterObj?.team?.color || homeComp.team?.color,
      "#10B981"
    ),
    altColor: normalizeTeamColor(
      homeRosterObj?.team?.alternateColor || homeComp.team?.alternateColor,
      "#E2E8F0"
    ),
    score: statusState === "pre" ? "" : String(homeComp.score ?? "0"),
    formation: homeRosterObj?.formation || "4-3-3",
    manager: getClubManager(homeComp.team?.displayName || homeRosterObj?.team?.displayName),
    winner: Boolean(homeComp.winner),
  };

  const awayTeam: MatchDetail["away"] = {
    id: awayTeamId,
    name: awayComp.team?.displayName || awayRosterObj?.team?.displayName || "Away",
    shortName:
      awayComp.team?.shortDisplayName ||
      awayComp.team?.displayName ||
      "Away",
    abbreviation: awayComp.team?.abbreviation || "AWY",
    logoUrl:
      awayComp.team?.logos?.[0]?.href ||
      awayRosterObj?.team?.logos?.[0]?.href ||
      `https://a.espncdn.com/i/teamlogos/soccer/500/${awayTeamId}.png`,
    color: normalizeTeamColor(
      awayRosterObj?.team?.color || awayComp.team?.color,
      "#3B82F6"
    ),
    altColor: normalizeTeamColor(
      awayRosterObj?.team?.alternateColor || awayComp.team?.alternateColor,
      "#E2E8F0"
    ),
    score: statusState === "pre" ? "" : String(awayComp.score ?? "0"),
    formation: awayRosterObj?.formation || "4-3-3",
    manager: getClubManager(awayComp.team?.displayName || awayRosterObj?.team?.displayName),
    winner: Boolean(awayComp.winner),
  };

  const parseRosterSide = (
    rosterObj: any,
    bioRes: { map: Map<string, RosterBioEntry>; list: RosterBioEntry[] },
    team: MatchDetail["home"],
    otherWon: boolean,
    side: "home" | "away"
  ): { starters: PlayerProfile[]; bench: PlayerProfile[] } => {
    const rawList: any[] = rosterObj?.roster || [];
    if (rawList.length === 0) {
      return buildProjectedSquad(bioRes.list, team, leagueId, side);
    }

    const mapped = rawList.map((entry) => {
      const ath = entry.athlete || {};
      const id = String(ath.id || "");
      const bio = bioRes.map.get(id);

      const entryPosAbbr = entry.position?.abbreviation || "";
      const isGenericSub = !entryPosAbbr || entryPosAbbr.toUpperCase() === "SUB";
      const rawPosAbbr = (!isGenericSub ? entryPosAbbr : bio?.positionAbbr) || "CM";
      const rawPosName =
        (!isGenericSub ? entry.position?.displayName : bio?.positionName) ||
        "Midfielder";
      const mainPos = mapEspnPositionToCode(rawPosAbbr, rawPosName);

      const plays: any[] = entry.plays || [];
      const goalsFromStats = getStatNum(entry.stats, "totalGoals");
      const assistsFromStats = getStatNum(entry.stats, "goalAssists");
      const goalsFromPlays = plays.filter((pl) => pl?.scoringPlay).length;
      const goals = Math.max(goalsFromStats, goalsFromPlays);
      const assists = assistsFromStats;
      const yellowCard =
        plays.some((pl) => pl?.yellowCard) || getStatNum(entry.stats, "yellowCards") > 0;
      const redCard =
        plays.some((pl) => pl?.redCard) || getStatNum(entry.stats, "redCards") > 0;

      const subOutPlay = entry.subbedOut
        ? plays.find((pl) => !pl?.scoringPlay && !pl?.yellowCard && !pl?.redCard) ||
          plays[plays.length - 1]
        : null;
      const subInPlay = entry.subbedIn
        ? plays.find((pl) => !pl?.scoringPlay && !pl?.yellowCard && !pl?.redCard) || plays[0]
        : null;

      const scout = enrichScoutingProfile({
        id,
        name: ath.displayName || ath.fullName || bio?.displayName || "Player",
        mainPosition: mainPos,
        rawPositionAbbr: rawPosAbbr,
        heightCm: bio?.heightCm ?? null,
        weightKg: bio?.weightKg ?? null,
      });

      const fullName = ath.displayName || ath.fullName || bio?.displayName || "Player";
      const nameParts = fullName.split(" ");
      const jerseyImg =
        ath.jerseyImages?.find((j: any) => j?.rel?.includes("dark"))?.href ||
        ath.jerseyImages?.[0]?.href ||
        null;

      const rating =
        statusState === "pre"
          ? null
          : computeMatchRating({
              id,
              starter: Boolean(entry.starter),
              subbedIn: Boolean(entry.subbedIn),
              goals,
              assists,
              yellowCard,
              redCard,
              stats: entry.stats,
              teamWon: Boolean(team.winner),
              teamLost: otherWon,
              isGk: scout.mainPosition === "GK",
            });

      const profile: PlayerProfile & {
        rawPositionAbbr?: string;
        rawPositionName?: string;
      } = {
        id,
        name: fullName,
        shortName: ath.shortName || bio?.shortName || fullName,
        firstName: bio?.firstName || nameParts[0] || fullName,
        lastName:
          ath.lastName ||
          bio?.lastName ||
          nameParts.slice(1).join(" ") ||
          fullName,
        jersey: String(entry.jersey || bio?.jersey || ""),
        age: bio?.age ?? null,
        dateOfBirth: bio?.dateOfBirth ?? null,
        heightCm: scout.heightCm,
        heightImperial: scout.heightImperial,
        weightKg: scout.weightKg,
        weightImperial: scout.weightImperial,
        nationality: bio?.nationality || "International",
        countryCode: bio?.countryCode || "",
        flagUrl: bio?.flagUrl || ath.flag?.href || null,
        preferredFoot: scout.preferredFoot,
        weakFoot: scout.weakFoot,
        mainPosition: scout.mainPosition,
        mainPositionName: scout.mainPositionName,
        alternativePositions: scout.alternativePositions,
        roleGroup: scout.roleGroup,
        photoUrl: null,
        jerseyImageUrl: jerseyImg,
        teamId: team.id,
        teamName: team.name,
        teamShortName: team.shortName,
        teamLogoUrl: team.logoUrl,
        teamColor: team.color,
        teamAltColor: team.altColor,
        leagueId,
        starter: Boolean(entry.starter),
        formationPlace: entry.formationPlace ? Number(entry.formationPlace) : null,
        pitchX: 50,
        pitchY: 50,
        rating,
        goals,
        assists,
        yellowCard,
        redCard,
        subbedOut: Boolean(entry.subbedOut),
        subbedOutMinute: subOutPlay?.clock?.displayValue || null,
        subbedIn: Boolean(entry.subbedIn),
        subbedInMinute: subInPlay?.clock?.displayValue || null,
        scoutingSource: scout.scoutingSource,
        rawPositionAbbr: rawPosAbbr,
        rawPositionName: rawPosName,
      };
      return profile;
    });

    const startersRaw = mapped.filter((p) => p.starter);
    const benchRaw = mapped
      .filter((p) => !p.starter)
      .sort((a, b) => Number(b.subbedIn) - Number(a.subbedIn));

    const starters = layoutTeamOnPitch(startersRaw, team.formation, side);
    return { starters, bench: benchRaw };
  };

  const homeParsed = parseRosterSide(
    homeRosterObj,
    homeBioRes,
    homeTeam,
    Boolean(awayTeam.winner),
    "home"
  );
  const awayParsed = parseRosterSide(
    awayRosterObj,
    awayBioRes,
    awayTeam,
    Boolean(homeTeam.winner),
    "away"
  );

  // Build Timeline from keyEvents
  const timeline: MatchTimelineEvent[] = [];
  const keyEvents: any[] = summ?.keyEvents || [];
  for (const ke of keyEvents) {
    const typeText = (ke?.type?.text || "").toLowerCase();
    const minute = ke?.clock?.displayValue || "";
    const teamId = String(ke?.team?.id || "");
    const side: "home" | "away" | "neutral" =
      teamId && teamId === homeTeamId
        ? "home"
        : teamId && teamId === awayTeamId
        ? "away"
        : "neutral";

    let type: MatchTimelineEvent["type"] | null = null;
    if (typeText.includes("own goal")) type = "own_goal";
    else if (typeText.includes("penalty") && (typeText.includes("scored") || ke.scoringPlay)) type = "penalty";
    else if (typeText.includes("goal") || ke.scoringPlay) type = "goal";
    else if (typeText.includes("red card") || ke.redCard) type = "red";
    else if (typeText.includes("yellow card") || ke.yellowCard) type = "yellow";
    else if (typeText.includes("substitution")) type = "sub";
    else if (typeText.includes("var")) type = "var";

    if (!type) continue;

    const firstParticipant = ke?.participants?.[0]?.athlete;
    timeline.push({
      id: String(ke.id || `${minute}-${timeline.length}`),
      minute: minute || "—",
      type,
      side,
      teamName: ke?.team?.displayName || "",
      title: ke?.shortText || ke?.type?.text || "Match Event",
      detail: ke?.text || ke?.type?.text || "",
      playerId: firstParticipant?.id ? String(firstParticipant.id) : undefined,
      playerName: firstParticipant?.displayName || undefined,
    });
  }

  // Build Match Stats comparison rows
  const boxTeams: any[] = summ?.boxscore?.teams || [];
  const homeBox =
    boxTeams.find((t) => String(t.team?.id) === homeTeamId) || boxTeams[0];
  const awayBox =
    boxTeams.find((t) => String(t.team?.id) === awayTeamId) || boxTeams[1];

  const statDefs: { key: string; label: string; isPct?: boolean; scale100?: boolean }[] = [
    { key: "possessionPct", label: "Possession", isPct: true },
    { key: "totalShots", label: "Total Shots" },
    { key: "shotsOnTarget", label: "Shots on Target" },
    { key: "accuratePasses", label: "Accurate Passes" },
    { key: "passPct", label: "Pass Accuracy", isPct: true, scale100: true },
    { key: "effectiveTackles", label: "Tackles Won" },
    { key: "interceptions", label: "Interceptions" },
    { key: "effectiveClearance", label: "Clearances" },
    { key: "wonCorners", label: "Corners" },
    { key: "accurateCrosses", label: "Accurate Crosses" },
    { key: "foulsCommitted", label: "Fouls Committed" },
    { key: "offsides", label: "Offsides" },
    { key: "saves", label: "Goalkeeper Saves" },
  ];

  const findBoxStat = (box: any, key: string): string | null => {
    const found = (box?.statistics || []).find((s: any) => s?.name === key);
    return found?.displayValue ?? null;
  };

  const stats: MatchStatRow[] = [];
  for (const def of statDefs) {
    const hRaw = findBoxStat(homeBox, def.key);
    const aRaw = findBoxStat(awayBox, def.key);
    if (hRaw === null && aRaw === null) continue;
    let hNum = parseFloat(hRaw || "0") || 0;
    let aNum = parseFloat(aRaw || "0") || 0;
    if (def.scale100 && hNum <= 1 && aNum <= 1) {
      hNum = Math.round(hNum * 100);
      aNum = Math.round(aNum * 100);
    }
    stats.push({
      key: def.key,
      label: def.label,
      homeValue: def.isPct ? `${hNum}%` : String(hRaw ?? "0"),
      awayValue: def.isPct ? `${aNum}%` : String(aRaw ?? "0"),
      homeNum: hNum,
      awayNum: aNum,
      isPercentage: def.isPct,
    });
  }

  const venue = summ?.gameInfo?.venue;
  const attendanceNum = summ?.gameInfo?.attendance;
  const lineupConfirmed =
    (homeRosterObj?.roster?.length || 0) >= 11 &&
    (awayRosterObj?.roster?.length || 0) >= 11;

  return {
    id: String(eventId),
    leagueId,
    leagueName: LEAGUE_MAP[leagueId].name,
    date: headerComp?.date || new Date().toISOString(),
    venue: venue?.fullName || "Stadium",
    city: [venue?.address?.city, venue?.address?.country].filter(Boolean).join(", "),
    attendance:
      typeof attendanceNum === "number" && attendanceNum > 0
        ? attendanceNum.toLocaleString("en-US")
        : null,
    statusState,
    statusDetail: headerComp?.status?.type?.detail || "Scheduled",
    statusShort: headerComp?.status?.type?.shortDetail || "PRE",
    lineupConfirmed,
    home: homeTeam,
    away: awayTeam,
    homeStarters: homeParsed.starters,
    awayStarters: awayParsed.starters,
    homeBench: homeParsed.bench,
    awayBench: awayParsed.bench,
    timeline,
    stats,
  };
}

export async function fetchLeagueStandings(leagueId: LeagueId): Promise<StandingRow[]> {
  const data = await fetchJson(
    `https://site.api.espn.com/apis/v2/sports/soccer/${leagueId}/standings`,
    ESPN_HEADERS,
    300
  );

  const entries: any[] = data?.children?.[0]?.standings?.entries || [];
  const totalTeams = entries.length;

  return entries.map((entry, idx) => {
    const stats: any[] = entry.stats || [];
    const getVal = (name: string) => {
      const s = stats.find((x) => x.name === name);
      return s?.value ?? 0;
    };
    const getDisp = (name: string) => {
      const s = stats.find((x) => x.name === name);
      return s?.displayValue ?? "0";
    };

    const rank = Number(getVal("rank")) || idx + 1;
    let zone: StandingRow["zone"] = "mid";
    if (rank <= 4) zone = "ucl";
    else if (rank === 5) zone = "uel";
    else if (rank === 6) zone = "uecl";
    else if (rank > totalTeams - 3) zone = "relegation";

    return {
      rank,
      teamId: String(entry.team?.id || idx),
      teamName: entry.team?.displayName || "Club",
      shortName: entry.team?.shortDisplayName || entry.team?.displayName || "Club",
      abbreviation: entry.team?.abbreviation || "CLB",
      logoUrl:
        entry.team?.logos?.[0]?.href ||
        `https://a.espncdn.com/i/teamlogos/soccer/500/${entry.team?.id}.png`,
      played: Number(getVal("gamesPlayed")),
      wins: Number(getVal("wins")),
      draws: Number(getVal("ties")),
      losses: Number(getVal("losses")),
      goalsFor: Number(getVal("pointsFor")),
      goalsAgainst: Number(getVal("pointsAgainst")),
      goalDiff: String(getDisp("pointDifferential")),
      points: Number(getVal("points")),
      zone,
    };
  });
}

function isFootballWikiPage(summary: any): boolean {
  const text = `${summary?.description || ""} ${summary?.extract || ""}`.toLowerCase();
  return (
    text.includes("footballer") ||
    text.includes("soccer") ||
    text.includes("calciatore") ||
    text.includes("futbolista") ||
    text.includes("footballeur") ||
    text.includes("fußballspieler") ||
    text.includes("midfielder") ||
    text.includes("forward") ||
    text.includes("defender") ||
    text.includes("goalkeeper") ||
    text.includes("winger") ||
    text.includes("striker") ||
    text.includes("serie a") ||
    text.includes("premier league") ||
    text.includes("la liga") ||
    text.includes("bundesliga") ||
    text.includes("ligue 1")
  );
}

function isUsablePhotoUrl(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (lower.endsWith(".svg") || lower.includes(".svg.png") || lower.includes("flag_of_")) {
    return false;
  }
  return true;
}

function detectFootFromText(text: string): FootPreference | null {
  const lower = text.toLowerCase();
  if (lower.includes("two-footed") || lower.includes("ambidextrous") || lower.includes("both feet")) {
    return "Both";
  }
  if (lower.includes("left-footed") || lower.includes("left foot")) return "Left";
  if (lower.includes("right-footed") || lower.includes("right foot")) return "Right";
  return null;
}

async function fetchWikiSummaryByTitle(title: string, lang = "en"): Promise<any | null> {
  try {
    const encoded = encodeURIComponent(title.replace(/\s+/g, "_"));
    return await fetchJson(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encoded}`,
      WIKI_HEADERS,
      86400
    );
  } catch {
    return null;
  }
}

function cleanWikiValue(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/\{\{0\}\}/g, "")
    .replace(/\{\{nowrap\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{efn\|[^}]+\}\}/gi, "")
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/''+/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCareerPathFromWikitext(wikitext: string): CareerEntry[] {
  if (!wikitext) return [];
  const entries: CareerEntry[] = [];

  for (let i = 1; i <= 20; i++) {
    const yearMatch = wikitext.match(new RegExp(`\\|\\s*years${i}\\s*=\\s*([^\\n\\}]+)`));
    const clubMatch = wikitext.match(new RegExp(`\\|\\s*clubs${i}\\s*=\\s*([^\\n\\}]+)`));
    if (!yearMatch || !clubMatch) continue;

    const rawYear = cleanWikiValue(yearMatch[1].split("|")[0] || yearMatch[1]);
    const rawClubFull = cleanWikiValue(clubMatch[1]);
    if (!rawClubFull) continue;

    const isLoan = rawClubFull.includes("→") || /\(loan\)/i.test(rawClubFull);
    const club = rawClubFull
      .replace(/→/g, "")
      .replace(/\(loan\)/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!club) continue;

    const capsMatch = wikitext.match(new RegExp(`\\|\\s*caps${i}\\s*=\\s*([^\\n|\\}]+)`));
    const goalsMatch = wikitext.match(new RegExp(`\\|\\s*goals${i}\\s*=\\s*([^\\n|\\}]+)`));
    const apps = capsMatch ? cleanWikiValue(capsMatch[1]).replace(/[^0-9]/g, "") || null : null;
    const goals = goalsMatch ? cleanWikiValue(goalsMatch[1]).replace(/[^0-9]/g, "") || null : null;

    const isCurrent = /[–-]\s*$/.test(rawYear) || /present/i.test(rawYear);
    const years = rawYear.replace(/[–-]\s*$/, "–Present");

    entries.push({
      years,
      club,
      isLoan,
      apps,
      goals,
      isCurrent,
    });
  }

  return entries;
}

async function fetchCareerPathForWikiTitle(title: string): Promise<CareerEntry[]> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
      title
    )}&prop=wikitext&section=0&redirects=1&format=json`;
    const data = await fetchJson(url, WIKI_HEADERS, 86400);
    const wt = data?.parse?.wikitext?.["*"] || "";
    return parseCareerPathFromWikitext(wt);
  } catch {
    return [];
  }
}

async function fetchFallbackMultiWikiPhoto(playerName: string): Promise<string | null> {
  // Try major European football Wikipedias in parallel
  const langs = ["it", "es", "fr", "de"];
  const results = await Promise.allSettled(
    langs.map((lang) => fetchWikiSummaryByTitle(playerName, lang))
  );
  for (const res of results) {
    if (res.status === "fulfilled" && res.value && isFootballWikiPage(res.value)) {
      const url = res.value.thumbnail?.source || res.value.originalimage?.source;
      if (isUsablePhotoUrl(url)) return url;
    }
  }

  // Final fallback: Wikimedia Commons file search
  try {
    const q = encodeURIComponent(playerName);
    const data = await fetchJson(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${q}&gsrlimit=3&prop=imageinfo&iiprop=url|mime&iiurlwidth=360&format=json`,
      WIKI_HEADERS,
      86400
    );
    const pages = Object.values(data?.query?.pages || {}) as any[];
    for (const p of pages) {
      const ii = p?.imageinfo?.[0];
      const mime = ii?.mime || "";
      if (mime === "image/jpeg" || mime === "image/png" || mime === "image/webp") {
        const candidate = ii?.thumburl || ii?.url;
        if (isUsablePhotoUrl(candidate)) return candidate;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Fast batch Wikipedia portrait resolver for an entire matchday squad (up to 45 players).
 * Uses Wikipedia's batch `pageimages|description` API across en -> it/es/fr/de.
 */
export async function fetchBatchPlayerPhotos(
  names: string[]
): Promise<Record<string, string | null>> {
  const uniqueNames = Array.from(
    new Set(names.map((n) => n.trim()).filter(Boolean))
  ).slice(0, 45);

  const result: Record<string, string | null> = {};
  uniqueNames.forEach((n) => {
    result[n] = null;
  });
  if (uniqueNames.length === 0) return result;

  const queryLangBatch = async (lang: string, targetNames: string[]) => {
    if (targetNames.length === 0) return;
    // Wikipedia allows up to 50 titles per query separated by '|'
    const titlesParam = encodeURIComponent(targetNames.join("|"));
    try {
      const data = await fetchJson(
        `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${titlesParam}&prop=pageimages|description&pithumbsize=320&redirects=1&format=json`,
        WIKI_HEADERS,
        86400
      );
      const q = data?.query;
      if (!q?.pages) return;

      // Build normalization + redirect map from requested name -> final page title
      const normMap = new Map<string, string>();
      for (const n of q.normalized || []) {
        normMap.set(n.from, n.to);
      }
      const redirMap = new Map<string, string>();
      for (const r of q.redirects || []) {
        redirMap.set(r.from, r.to);
      }

      const pageByTitle = new Map<string, any>();
      for (const p of Object.values(q.pages) as any[]) {
        if (p?.title) pageByTitle.set(p.title, p);
      }

      for (const origName of targetNames) {
        if (result[origName]) continue;
        const t1 = normMap.get(origName) || origName;
        const t2 = redirMap.get(t1) || t1;
        const page = pageByTitle.get(t2) || pageByTitle.get(t1);
        if (!page || page.missing !== undefined) continue;

        const desc = (page.description || "").toLowerCase();
        const looksFootball =
          !desc ||
          desc.includes("football") ||
          desc.includes("soccer") ||
          desc.includes("calciat") ||
          desc.includes("futbol") ||
          desc.includes("fußball") ||
          desc.includes("midfielder") ||
          desc.includes("defender") ||
          desc.includes("goalkeeper") ||
          desc.includes("forward") ||
          desc.includes("striker") ||
          desc.includes("winger");

        const thumb = page.thumbnail?.source;
        if (looksFootball && isUsablePhotoUrl(thumb)) {
          result[origName] = thumb;
        }
      }
    } catch {
      // ignore batch error for one language
    }
  };

  // Pass 1: English Wikipedia batch (hits ~75-85% of Top 5 players in 1 request!)
  await queryLangBatch("en", uniqueNames);

  // Pass 2: Try "(footballer)" suffix on en.wiki for remaining names
  const stillMissing1 = uniqueNames.filter((n) => !result[n]);
  if (stillMissing1.length > 0) {
    const disambigMap = new Map<string, string>();
    const disambigTitles = stillMissing1.map((n) => {
      const t = `${n} (footballer)`;
      disambigMap.set(t, n);
      return t;
    });
    const temp = await (async () => {
      const titlesParam = encodeURIComponent(disambigTitles.join("|"));
      try {
        const data = await fetchJson(
          `https://en.wikipedia.org/w/api.php?action=query&titles=${titlesParam}&prop=pageimages&pithumbsize=320&redirects=1&format=json`,
          WIKI_HEADERS,
          86400
        );
        return data?.query;
      } catch {
        return null;
      }
    })();
    if (temp?.pages) {
      const redirMap = new Map<string, string>();
      for (const r of temp.redirects || []) redirMap.set(r.from, r.to);
      const pageByTitle = new Map<string, any>();
      for (const p of Object.values(temp.pages) as any[]) {
        if (p?.title) pageByTitle.set(p.title, p);
      }
      for (const [dTitle, origName] of disambigMap.entries()) {
        const resolved = redirMap.get(dTitle) || dTitle;
        const page = pageByTitle.get(resolved);
        const thumb = page?.thumbnail?.source;
        if (isUsablePhotoUrl(thumb)) {
          result[origName] = thumb;
        }
      }
    }
  }

  // Pass 3: Parallel batch across Italian, Spanish, French, German Wikipedias for remaining players
  const stillMissing2 = uniqueNames.filter((n) => !result[n]);
  if (stillMissing2.length > 0) {
    await Promise.all([
      queryLangBatch("it", stillMissing2),
      queryLangBatch("es", stillMissing2),
      queryLangBatch("fr", stillMissing2),
      queryLangBatch("de", stillMissing2),
    ]);
  }

  return result;
}

export async function fetchLivePlayerProfile(
  playerName: string,
  athleteId?: string | null
): Promise<LiveEnrichedProfile> {
  const result: LiveEnrichedProfile = {
    photoUrl: null,
    bioSummary: null,
    detectedFoot: null,
    careerPath: [],
    heightCm: null,
    heightImperial: null,
    weightKg: null,
    weightImperial: null,
    nationality: null,
    countryCode: null,
    flagUrl: null,
    age: null,
  };

  const tasks: Promise<void>[] = [];

  tasks.push(
    (async () => {
      let summary = await fetchWikiSummaryByTitle(playerName, "en");
      let resolvedTitle: string | null = null;

      if (summary && isFootballWikiPage(summary)) {
        resolvedTitle = summary.title || playerName;
      } else {
        const disambig = await fetchWikiSummaryByTitle(`${playerName} (footballer)`, "en");
        if (disambig && isFootballWikiPage(disambig)) {
          summary = disambig;
          resolvedTitle = disambig.title || `${playerName} (footballer)`;
        } else {
          try {
            const searchRes = await fetchJson(
              `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
                `${playerName} footballer`
              )}&srlimit=3&format=json`,
              WIKI_HEADERS,
              86400
            );
            const firstHit = searchRes?.query?.search?.[0]?.title;
            if (firstHit) {
              const hitSummary = await fetchWikiSummaryByTitle(firstHit, "en");
              if (hitSummary && isFootballWikiPage(hitSummary)) {
                summary = hitSummary;
                resolvedTitle = hitSummary.title || firstHit;
              }
            }
          } catch {
            // ignore search failure
          }
        }
      }

      if (summary && isFootballWikiPage(summary)) {
        const candidatePhoto =
          summary.thumbnail?.source || summary.originalimage?.source || null;
        if (isUsablePhotoUrl(candidatePhoto)) {
          result.photoUrl = candidatePhoto;
        }
        result.bioSummary = summary.extract
          ? String(summary.extract).slice(0, 260)
          : null;
        result.detectedFoot = detectFootFromText(
          `${summary.description || ""} ${summary.extract || ""}`
        );
      }

      // Fetch Career Path from Wikipedia Infobox + Multi-Wiki photo fallback in parallel
      const subTasks: Promise<void>[] = [];
      if (resolvedTitle) {
        subTasks.push(
          fetchCareerPathForWikiTitle(resolvedTitle).then((path) => {
            result.careerPath = path;
          })
        );
      }
      if (!result.photoUrl) {
        subTasks.push(
          fetchFallbackMultiWikiPhoto(playerName).then((url) => {
            if (url) result.photoUrl = url;
          })
        );
      }
      await Promise.all(subTasks);
    })()
  );

  if (athleteId && /^\d+$/.test(athleteId)) {
    tasks.push(
      (async () => {
        try {
          const ath = await fetchJson(
            `https://sports.core.api.espn.com/v2/sports/soccer/athletes/${athleteId}`,
            ESPN_HEADERS,
            86400
          );
          const hCm = inchesToCm(typeof ath.height === "number" ? ath.height : null);
          const wKg = lbsToKg(typeof ath.weight === "number" ? ath.weight : null);
          result.heightCm = hCm;
          result.heightImperial = cmToImperial(hCm);
          result.weightKg = wKg;
          result.weightImperial = kgToImperial(wKg);
          result.nationality = ath.citizenship || null;
          result.countryCode = ath.citizenshipCountry?.abbreviation || null;
          result.flagUrl =
            ath.flag?.href || getCountryFlagUrl(ath.citizenshipCountry?.abbreviation);
          result.age = typeof ath.age === "number" ? ath.age : null;
        } catch {
          // ignore
        }
      })()
    );
  }

  await Promise.all(tasks);
  return result;
}

