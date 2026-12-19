import { MatchDetail, MatchSummaryCard, PlayerProfile, PositionCode } from "./types";
import { enrichScoutingProfile, getCountryFlagUrl } from "./scouting";

export const SHOWCASE_MATCH_ID = "showcase-como-bologna";

const COMO_LOGO = "https://a.espncdn.com/i/teamlogos/soccer/500/2572.png";
const BOLOGNA_LOGO = "https://a.espncdn.com/i/teamlogos/soccer/500/107.png";

interface RawShowcasePlayer {
  id: string;
  name: string;
  shortName: string;
  jersey: string;
  pos: PositionCode;
  pitchX: number;
  pitchY: number;
  rating: number | null;
  starter: boolean;
  age: number;
  nationality: string;
  countryCode: string;
  goals?: number;
  assists?: number;
  yellowCard?: boolean;
  redCard?: boolean;
  subbedOut?: boolean;
  subbedOutMinute?: string | null;
  subbedIn?: boolean;
  subbedInMinute?: string | null;
}

function toShowcasePlayer(
  raw: RawShowcasePlayer,
  team: {
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    color: string;
    altColor: string;
  }
): PlayerProfile {
  const parts = raw.name.split(" ");
  const firstName = parts[0] || raw.name;
  const lastName = parts.slice(1).join(" ") || raw.name;
  const scout = enrichScoutingProfile({
    id: raw.id,
    name: raw.name,
    mainPosition: raw.pos,
  });

  return {
    id: raw.id,
    name: raw.name,
    shortName: raw.shortName,
    firstName,
    lastName,
    jersey: raw.jersey,
    age: raw.age,
    dateOfBirth: null,
    heightCm: scout.heightCm,
    heightImperial: scout.heightImperial,
    weightKg: scout.weightKg,
    weightImperial: scout.weightImperial,
    nationality: raw.nationality,
    countryCode: raw.countryCode,
    flagUrl: getCountryFlagUrl(raw.countryCode),
    preferredFoot: scout.preferredFoot,
    weakFoot: scout.weakFoot,
    mainPosition: scout.mainPosition,
    mainPositionName: scout.mainPositionName,
    alternativePositions: scout.alternativePositions,
    roleGroup: scout.roleGroup,
    photoUrl: null, // Loaded live on demand from Wikipedia REST API!
    jerseyImageUrl: null,
    teamId: team.id,
    teamName: team.name,
    teamShortName: team.shortName,
    teamLogoUrl: team.logoUrl,
    teamColor: team.color,
    teamAltColor: team.altColor,
    leagueId: "ita.1",
    starter: raw.starter,
    formationPlace: null,
    pitchX: raw.pitchX,
    pitchY: raw.pitchY,
    rating: raw.rating,
    goals: raw.goals || 0,
    assists: raw.assists || 0,
    yellowCard: !!raw.yellowCard,
    redCard: !!raw.redCard,
    subbedOut: !!raw.subbedOut,
    subbedOutMinute: raw.subbedOutMinute || null,
    subbedIn: !!raw.subbedIn,
    subbedInMinute: raw.subbedInMinute || null,
    scoutingSource: scout.scoutingSource,
  };
}

const COMO_TEAM = {
  id: "2572",
  name: "Como",
  shortName: "Como",
  abbreviation: "COM",
  logoUrl: COMO_LOGO,
  color: "#0052A5",
  altColor: "#E2E8F0",
  score: "2",
  formation: "4-2-3-1",
  manager: "C. Fàbregas",
  winner: true,
};

const BOLOGNA_TEAM = {
  id: "107",
  name: "Bologna",
  shortName: "Bologna",
  abbreviation: "BOL",
  logoUrl: BOLOGNA_LOGO,
  color: "#A6192E",
  altColor: "#1D2F5F",
  score: "1",
  formation: "3-4-3",
  manager: "R. Palladino",
  winner: false,
};

const COMO_STARTERS_RAW: RawShowcasePlayer[] = [
  { id: "sc-butez", name: "Jean Butez", shortName: "J. Butez", jersey: "1", pos: "GK", pitchX: 50, pitchY: 7.5, rating: 5.8, starter: true, age: 31, nationality: "France", countryCode: "FRA" },
  { id: "sc-chalobah", name: "Trevoh Chalobah", shortName: "T. Chalobah", jersey: "99", pos: "CB", pitchX: 14, pitchY: 17, rating: 5.9, starter: true, age: 27, nationality: "England", countryCode: "ENG" },
  { id: "sc-ramon", name: "Jacobo Ramón", shortName: "J. Ramón", jersey: "4", pos: "CB", pitchX: 38, pitchY: 17, rating: 7.1, starter: true, age: 21, nationality: "Spain", countryCode: "ESP", goals: 1 },
  { id: "sc-kempf", name: "Marc-Oliver Kempf", shortName: "M. Kempf", jersey: "2", pos: "CB", pitchX: 62, pitchY: 17, rating: 5.8, starter: true, age: 31, nationality: "Germany", countryCode: "GER" },
  { id: "sc-bruno", name: "Kevin Bruno", shortName: "K. Bruno", jersey: "16", pos: "RB", pitchX: 86, pitchY: 17, rating: 5.4, starter: true, age: 21, nationality: "Italy", countryCode: "ITA", subbedOut: true, subbedOutMinute: "45'" },
  { id: "sc-dacunha", name: "Lucas Da Cunha", shortName: "L. Da Cunha", jersey: "7", pos: "CM", pitchX: 30, pitchY: 26.5, rating: 6.4, starter: true, age: 25, nationality: "France", countryCode: "FRA" },
  { id: "sc-ricci", name: "Samuele Ricci", shortName: "S. Ricci", jersey: "21", pos: "CDM", pitchX: 70, pitchY: 26.5, rating: 6.3, starter: true, age: 25, nationality: "Italy", countryCode: "ITA", subbedOut: true, subbedOutMinute: "62'" },
  { id: "sc-addai", name: "Jayden Addai", shortName: "J. Addai", jersey: "42", pos: "LW", pitchX: 19, pitchY: 36, rating: 5.5, starter: true, age: 21, nationality: "Netherlands", countryCode: "NED", yellowCard: true, subbedOut: true, subbedOutMinute: "52'" },
  { id: "sc-paz", name: "Nico Paz", shortName: "N. Paz", jersey: "10", pos: "CAM", pitchX: 50, pitchY: 36, rating: 6.1, starter: true, age: 22, nationality: "Argentina", countryCode: "ARG", assists: 1, subbedOut: true, subbedOutMinute: "88'" },
  { id: "sc-baturina", name: "Martin Baturina", shortName: "M. Baturina", jersey: "20", pos: "RW", pitchX: 81, pitchY: 36, rating: 6.3, starter: true, age: 23, nationality: "Croatia", countryCode: "CRO", subbedOut: true, subbedOutMinute: "45'" },
  { id: "sc-douvikas", name: "Anastasios Douvikas", shortName: "A. Douvikas", jersey: "9", pos: "ST", pitchX: 50, pitchY: 45, rating: 6.3, starter: true, age: 27, nationality: "Greece", countryCode: "GRE", assists: 1 },
];

const BOLOGNA_STARTERS_RAW: RawShowcasePlayer[] = [
  { id: "sc-skorupski", name: "Łukasz Skorupski", shortName: "Ł. Skorupski", jersey: "1", pos: "GK", pitchX: 50, pitchY: 92.5, rating: 4.5, starter: true, age: 35, nationality: "Poland", countryCode: "POL" },
  { id: "sc-theate", name: "Arthur Theate", shortName: "A. Theate", jersey: "3", pos: "CB", pitchX: 20, pitchY: 81.5, rating: 5.9, starter: true, age: 26, nationality: "Belgium", countryCode: "BEL", yellowCard: true },
  { id: "sc-casale", name: "Nicolò Casale", shortName: "N. Casale", jersey: "16", pos: "CB", pitchX: 50, pitchY: 81.5, rating: 5.4, starter: true, age: 28, nationality: "Italy", countryCode: "ITA", yellowCard: true, subbedOut: true, subbedOutMinute: "58'" },
  { id: "sc-darmian", name: "Matteo Darmian", shortName: "M. Darmian", jersey: "36", pos: "CB", pitchX: 80, pitchY: 81.5, rating: 4.9, starter: true, age: 37, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-miranda", name: "Juan Miranda", shortName: "J. Miranda", jersey: "33", pos: "LWB", pitchX: 15, pitchY: 69, rating: 7.5, starter: true, age: 26, nationality: "Spain", countryCode: "ESP", assists: 1, subbedOut: true, subbedOutMinute: "70'" },
  { id: "sc-pobega", name: "Tommaso Pobega", shortName: "T. Pobega", jersey: "4", pos: "CM", pitchX: 38, pitchY: 69, rating: 5.5, starter: true, age: 27, nationality: "Italy", countryCode: "ITA", yellowCard: true, subbedOut: true, subbedOutMinute: "69'" },
  { id: "sc-ferguson", name: "Lewis Ferguson", shortName: "L. Ferguson", jersey: "19", pos: "CM", pitchX: 62, pitchY: 69, rating: 7.1, starter: true, age: 27, nationality: "Scotland", countryCode: "SCO", goals: 1, subbedOut: true, subbedOutMinute: "82'" },
  { id: "sc-zortea", name: "Nadir Zortea", shortName: "N. Zortea", jersey: "20", pos: "RWB", pitchX: 85, pitchY: 69, rating: 5.6, starter: true, age: 27, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-cambiaghi", name: "Nicolò Cambiaghi", shortName: "N. Cambiaghi", jersey: "28", pos: "LW", pitchX: 20, pitchY: 57, rating: 5.8, starter: true, age: 26, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-odgaard", name: "Jens Odgaard", shortName: "J. Odgaard", jersey: "21", pos: "ST", pitchX: 50, pitchY: 57, rating: 5.3, starter: true, age: 27, nationality: "Denmark", countryCode: "DEN" },
  { id: "sc-orsolini", name: "Riccardo Orsolini", shortName: "R. Orsolini", jersey: "7", pos: "RW", pitchX: 80, pitchY: 57, rating: 5.8, starter: true, age: 29, nationality: "Italy", countryCode: "ITA", subbedOut: true, subbedOutMinute: "59'" },
];

const COMO_BENCH_RAW: RawShowcasePlayer[] = [
  { id: "sc-valle", name: "Álex Valle", shortName: "Á. Valle", jersey: "18", pos: "LB", pitchX: 0, pitchY: 0, rating: 7.1, starter: false, age: 22, nationality: "Spain", countryCode: "ESP", subbedIn: true, subbedInMinute: "45'", goals: 1 },
  { id: "sc-perrone", name: "Máximo Perrone", shortName: "M. Perrone", jersey: "23", pos: "CDM", pitchX: 0, pitchY: 0, rating: 6.5, starter: false, age: 23, nationality: "Argentina", countryCode: "ARG", subbedIn: true, subbedInMinute: "62'" },
  { id: "sc-diao", name: "Assane Diao", shortName: "A. Diao", jersey: "38", pos: "RW", pitchX: 0, pitchY: 0, rating: 6.6, starter: false, age: 21, nationality: "Senegal", countryCode: "SEN", subbedIn: true, subbedInMinute: "52'" },
  { id: "sc-couto", name: "Yan Couto", shortName: "Y. Couto", jersey: "25", pos: "RB", pitchX: 0, pitchY: 0, rating: 5.5, starter: false, age: 24, nationality: "Brazil", countryCode: "BRA", subbedIn: true, subbedInMinute: "45'" },
  { id: "sc-smolcic", name: "Ivan Smolčić", shortName: "I. Smolčić", jersey: "28", pos: "CB", pitchX: 0, pitchY: 0, rating: 6.1, starter: false, age: 26, nationality: "Croatia", countryCode: "CRO", subbedIn: true, subbedInMinute: "88'" },
  { id: "sc-caqueret", name: "Maxence Caqueret", shortName: "M. Caqueret", jersey: "8", pos: "CM", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 26, nationality: "France", countryCode: "FRA" },
  { id: "sc-dossena", name: "Alberto Dossena", shortName: "A. Dossena", jersey: "13", pos: "CB", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 28, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-goldaniga", name: "Edoardo Goldaniga", shortName: "E. Goldaniga", jersey: "18", pos: "CB", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 33, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-vigorito", name: "Mauro Vigorito", shortName: "M. Vigorito", jersey: "22", pos: "GK", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 36, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-liberali", name: "Mattia Liberali", shortName: "M. Liberali", jersey: "30", pos: "CAM", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 19, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-kambwala", name: "Willy Kambwala", shortName: "W. Kambwala", jersey: "53", pos: "CB", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 22, nationality: "France", countryCode: "FRA" },
  { id: "sc-rsanchez", name: "Robert Sánchez", shortName: "R. Sánchez", jersey: "97", pos: "GK", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 29, nationality: "Spain", countryCode: "ESP" },
];

const BOLOGNA_BENCH_RAW: RawShowcasePlayer[] = [
  { id: "sc-helland", name: "Eivind Helland", shortName: "E. Helland", jersey: "5", pos: "CB", pitchX: 0, pitchY: 0, rating: 5.5, starter: false, age: 21, nationality: "Norway", countryCode: "NOR", subbedIn: true, subbedInMinute: "58'" },
  { id: "sc-moro", name: "Nikola Moro", shortName: "N. Moro", jersey: "6", pos: "CDM", pitchX: 0, pitchY: 0, rating: 5.7, starter: false, age: 28, nationality: "Croatia", countryCode: "CRO", subbedIn: true, subbedInMinute: "69'" },
  { id: "sc-bernardeschi", name: "Federico Bernardeschi", shortName: "F. Bernardeschi", jersey: "10", pos: "RW", pitchX: 0, pitchY: 0, rating: 5.0, starter: false, age: 32, nationality: "Italy", countryCode: "ITA", subbedIn: true, subbedInMinute: "59'" },
  { id: "sc-libra", name: "Marco Libra", shortName: "M. Libra", jersey: "27", pos: "CM", pitchX: 0, pitchY: 0, rating: 5.6, starter: false, age: 20, nationality: "Italy", countryCode: "ITA", subbedIn: true, subbedInMinute: "82'" },
  { id: "sc-alhassane", name: "Rahim Alhassane", shortName: "R. Alhassane", jersey: "15", pos: "LB", pitchX: 0, pitchY: 0, rating: 5.6, starter: false, age: 25, nationality: "Niger", countryCode: "NIG", subbedIn: true, subbedInMinute: "70'" },
  { id: "sc-dovbyk", name: "Artem Dovbyk", shortName: "A. Dovbyk", jersey: "9", pos: "ST", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 29, nationality: "Ukraine", countryCode: "UKR" },
  { id: "sc-mbangula", name: "Samuel Mbangula", shortName: "S. Mbangula", jersey: "11", pos: "LW", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 22, nationality: "Belgium", countryCode: "BEL" },
  { id: "sc-heggem", name: "Torbjørn Heggem", shortName: "T. Heggem", jersey: "14", pos: "CB", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 27, nationality: "Norway", countryCode: "NOR" },
  { id: "sc-elazzouzi", name: "Oussama El Azzouzi", shortName: "O. El Azzouzi", jersey: "17", pos: "CDM", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 25, nationality: "Morocco", countryCode: "MAR" },
  { id: "sc-desilvestri", name: "Lorenzo De Silvestri", shortName: "L. De Silvestri", jersey: "29", pos: "RB", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 38, nationality: "Italy", countryCode: "ITA" },
  { id: "sc-piccoli", name: "Roberto Piccoli", shortName: "R. Piccoli", jersey: "91", pos: "ST", pitchX: 0, pitchY: 0, rating: null, starter: false, age: 25, nationality: "Italy", countryCode: "ITA" },
];

export function getShowcaseMatchCard(): MatchSummaryCard {
  return {
    id: SHOWCASE_MATCH_ID,
    leagueId: "ita.1",
    date: "2026-12-14T19:45:00Z",
    statusState: "post",
    statusDetail: "Full Time · Showcase",
    statusShort: "FT",
    venue: "Stadio Giuseppe Sinigaglia",
    featured: true,
    home: {
      id: COMO_TEAM.id,
      name: COMO_TEAM.name,
      shortName: COMO_TEAM.shortName,
      abbreviation: COMO_TEAM.abbreviation,
      logoUrl: COMO_TEAM.logoUrl,
      color: COMO_TEAM.color,
      score: COMO_TEAM.score,
      winner: true,
    },
    away: {
      id: BOLOGNA_TEAM.id,
      name: BOLOGNA_TEAM.name,
      shortName: BOLOGNA_TEAM.shortName,
      abbreviation: BOLOGNA_TEAM.abbreviation,
      logoUrl: BOLOGNA_TEAM.logoUrl,
      color: BOLOGNA_TEAM.color,
      score: BOLOGNA_TEAM.score,
      winner: false,
    },
  };
}

export function getShowcaseMatchDetail(): MatchDetail {
  return {
    id: SHOWCASE_MATCH_ID,
    leagueId: "ita.1",
    leagueName: "Serie A",
    date: "2026-12-14T19:45:00Z",
    venue: "Stadio Giuseppe Sinigaglia",
    city: "Como, Italy",
    attendance: "10,642",
    statusState: "post",
    statusDetail: "Full Time · Featured Matchday Replay",
    statusShort: "FT",
    lineupConfirmed: true,
    featured: true,
    home: COMO_TEAM,
    away: BOLOGNA_TEAM,
    homeStarters: COMO_STARTERS_RAW.map((p) => toShowcasePlayer(p, COMO_TEAM)),
    awayStarters: BOLOGNA_STARTERS_RAW.map((p) => toShowcasePlayer(p, BOLOGNA_TEAM)),
    homeBench: COMO_BENCH_RAW.map((p) => toShowcasePlayer(p, COMO_TEAM)),
    awayBench: BOLOGNA_BENCH_RAW.map((p) => toShowcasePlayer(p, BOLOGNA_TEAM)),
    timeline: [
      { id: "tl-1", minute: "18'", type: "yellow", side: "away", teamName: "Bologna", title: "Arthur Theate", detail: "Yellow Card — Tactical foul on counter-attack", playerId: "sc-theate", playerName: "Arthur Theate" },
      { id: "tl-2", minute: "29'", type: "goal", side: "away", teamName: "Bologna", title: "Lewis Ferguson (0 - 1)", detail: "Assist: Juan Miranda — Driven low finish into far corner", playerId: "sc-ferguson", playerName: "Lewis Ferguson" },
      { id: "tl-3", minute: "39'", type: "yellow", side: "home", teamName: "Como", title: "Jayden Addai", detail: "Yellow Card — Late challenge on touchline", playerId: "sc-addai", playerName: "Jayden Addai" },
      { id: "tl-4", minute: "44'", type: "goal", side: "home", teamName: "Como", title: "Jacobo Ramón (1 - 1)", detail: "Assist: Nico Paz — Towering header from in-swinging delivery", playerId: "sc-ramon", playerName: "Jacobo Ramón" },
      { id: "tl-5", minute: "45'", type: "sub", side: "home", teamName: "Como", title: "Álex Valle IN · Kevin Bruno OUT", detail: "Half-time tactical change by C. Fàbregas", playerId: "sc-valle", playerName: "Álex Valle" },
      { id: "tl-6", minute: "45'", type: "sub", side: "home", teamName: "Como", title: "Yan Couto IN · Martin Baturina OUT", detail: "Fresh width added on the right flank", playerId: "sc-couto", playerName: "Yan Couto" },
      { id: "tl-7", minute: "52'", type: "sub", side: "home", teamName: "Como", title: "Assane Diao IN · Jayden Addai OUT", detail: "Direct pace introduced on the wing", playerId: "sc-diao", playerName: "Assane Diao" },
      { id: "tl-8", minute: "58'", type: "yellow", side: "away", teamName: "Bologna", title: "Nicolò Casale", detail: "Yellow Card before making way for E. Helland", playerId: "sc-casale", playerName: "Nicolò Casale" },
      { id: "tl-9", minute: "59'", type: "sub", side: "away", teamName: "Bologna", title: "Federico Bernardeschi IN · Riccardo Orsolini OUT", detail: "Bologna refresh the right attacking channel", playerId: "sc-bernardeschi", playerName: "Federico Bernardeschi" },
      { id: "tl-10", minute: "62'", type: "sub", side: "home", teamName: "Como", title: "Máximo Perrone IN · Samuele Ricci OUT", detail: "Fresh composure in central midfield", playerId: "sc-perrone", playerName: "Máximo Perrone" },
      { id: "tl-11", minute: "74'", type: "goal", side: "home", teamName: "Como", title: "Álex Valle (2 - 1)", detail: "Assist: Anastasios Douvikas — Overlapping run & crisp far-post strike", playerId: "sc-valle", playerName: "Álex Valle" },
      { id: "tl-12", minute: "88'", type: "sub", side: "home", teamName: "Como", title: "Ivan Smolčić IN · Nico Paz OUT", detail: "Defensive reinforcement to lock out stoppage time", playerId: "sc-smolcic", playerName: "Ivan Smolčić" },
    ],
    stats: [
      { key: "possession", label: "Possession", homeValue: "56.4%", awayValue: "43.6%", homeNum: 56.4, awayNum: 43.6, isPercentage: true },
      { key: "shots", label: "Total Shots", homeValue: "15", awayValue: "11", homeNum: 15, awayNum: 11 },
      { key: "shotsOnTarget", label: "Shots on Target", homeValue: "6", awayValue: "4", homeNum: 6, awayNum: 4 },
      { key: "passes", label: "Accurate Passes", homeValue: "468", awayValue: "342", homeNum: 468, awayNum: 342 },
      { key: "passAcc", label: "Pass Accuracy", homeValue: "87%", awayValue: "81%", homeNum: 87, awayNum: 81, isPercentage: true },
      { key: "tackles", label: "Tackles Won", homeValue: "14", awayValue: "16", homeNum: 14, awayNum: 16 },
      { key: "interceptions", label: "Interceptions", homeValue: "11", awayValue: "9", homeNum: 11, awayNum: 9 },
      { key: "corners", label: "Corners", homeValue: "7", awayValue: "4", homeNum: 7, awayNum: 4 },
      { key: "fouls", label: "Fouls Committed", homeValue: "11", awayValue: "14", homeNum: 11, awayNum: 14 },
      { key: "saves", label: "Goalkeeper Saves", homeValue: "3", awayValue: "4", homeNum: 3, awayNum: 4 },
    ],
  };
}
