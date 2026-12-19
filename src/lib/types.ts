export type LeagueId = "ita.1" | "eng.1" | "esp.1" | "ger.1" | "fra.1";

export interface LeagueConfig {
  id: LeagueId;
  name: string;
  shortName: string;
  country: string;
  countryCode: string;
  season: string;
  logoUrl: string;
  accentColor: string;
}

export type PositionCode =
  | "GK"
  | "CB"
  | "LB"
  | "RB"
  | "LWB"
  | "RWB"
  | "CDM"
  | "CM"
  | "CAM"
  | "LM"
  | "RM"
  | "LW"
  | "RW"
  | "CF"
  | "ST";

export type RoleGroup = "GOALKEEPER" | "DEFENDERS" | "MIDFIELDERS" | "FORWARDS";

export type FootPreference = "Right" | "Left" | "Both";

export interface WeakFootProfile {
  stars: 1 | 2 | 3 | 4 | 5;
  usagePct: number;
  level: "Elite" | "High" | "Moderate" | "Developing" | "Rare";
  note: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  shortName: string;
  firstName: string;
  lastName: string;
  jersey: string;
  age: number | null;
  dateOfBirth: string | null;
  heightCm: number | null;
  heightImperial: string | null;
  weightKg: number | null;
  weightImperial: string | null;
  nationality: string;
  countryCode: string;
  flagUrl: string | null;
  preferredFoot: FootPreference;
  weakFoot: WeakFootProfile;
  mainPosition: PositionCode;
  mainPositionName: string;
  alternativePositions: PositionCode[];
  roleGroup: RoleGroup;
  photoUrl: string | null;
  jerseyImageUrl: string | null;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamLogoUrl: string;
  teamColor: string;
  teamAltColor: string;
  leagueId: LeagueId;
  starter: boolean;
  formationPlace: number | null;
  pitchX: number;
  pitchY: number;
  rating: number | null;
  goals: number;
  assists: number;
  yellowCard: boolean;
  redCard: boolean;
  subbedOut: boolean;
  subbedOutMinute: string | null;
  subbedIn: boolean;
  subbedInMinute: string | null;
  bioSummary?: string;
  scoutingSource: "verified" | "enriched";
}

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logoUrl: string;
  color: string;
  altColor: string;
  score: string;
  formation: string;
  manager: string;
  winner?: boolean;
}

export interface MatchSummaryCard {
  id: string;
  leagueId: LeagueId;
  date: string;
  statusState: "pre" | "in" | "post";
  statusDetail: string;
  statusShort: string;
  venue: string;
  featured?: boolean;
  home: {
    id: string;
    name: string;
    shortName: string;
    abbreviation: string;
    logoUrl: string;
    color: string;
    score: string;
    winner?: boolean;
  };
  away: {
    id: string;
    name: string;
    shortName: string;
    abbreviation: string;
    logoUrl: string;
    color: string;
    score: string;
    winner?: boolean;
  };
}

export interface MatchTimelineEvent {
  id: string;
  minute: string;
  type: "goal" | "penalty" | "own_goal" | "yellow" | "red" | "sub" | "var" | "info";
  side: "home" | "away" | "neutral";
  teamName: string;
  title: string;
  detail: string;
  playerId?: string;
  playerName?: string;
}

export interface MatchStatRow {
  key: string;
  label: string;
  homeValue: string;
  awayValue: string;
  homeNum: number;
  awayNum: number;
  isPercentage?: boolean;
}

export interface CareerEntry {
  years: string;
  club: string;
  isLoan: boolean;
  apps: string | null;
  goals: string | null;
  isCurrent: boolean;
}

export interface MatchDetail {
  id: string;
  leagueId: LeagueId;
  leagueName: string;
  date: string;
  venue: string;
  city: string;
  attendance: string | null;
  statusState: "pre" | "in" | "post";
  statusDetail: string;
  statusShort: string;
  lineupConfirmed: boolean;
  featured?: boolean;
  home: TeamInfo;
  away: TeamInfo;
  homeStarters: PlayerProfile[];
  awayStarters: PlayerProfile[];
  homeBench: PlayerProfile[];
  awayBench: PlayerProfile[];
  timeline: MatchTimelineEvent[];
  stats: MatchStatRow[];
}

export interface StandingRow {
  rank: number;
  teamId: string;
  teamName: string;
  shortName: string;
  abbreviation: string;
  logoUrl: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: string;
  points: number;
  zone: "ucl" | "uel" | "uecl" | "relegation" | "mid";
}

export interface LiveEnrichedProfile {
  photoUrl: string | null;
  bioSummary: string | null;
  detectedFoot: FootPreference | null;
  careerPath: CareerEntry[];
  heightCm: number | null;
  heightImperial: string | null;
  weightKg: number | null;
  weightImperial: string | null;
  nationality: string | null;
  countryCode: string | null;
  flagUrl: string | null;
  age: number | null;
}
