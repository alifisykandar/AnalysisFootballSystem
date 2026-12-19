import { LeagueConfig, LeagueId } from "./types";

export const TOP_5_LEAGUES: LeagueConfig[] = [
  {
    id: "ita.1",
    name: "Serie A",
    shortName: "Serie A",
    country: "Italy",
    countryCode: "ITA",
    season: "2026/27",
    logoUrl: "https://a.espncdn.com/i/leaguelogos/soccer/500/12.png",
    accentColor: "#0EA5E9",
  },
  {
    id: "eng.1",
    name: "Premier League",
    shortName: "Premier League",
    country: "England",
    countryCode: "ENG",
    season: "2026/27",
    logoUrl: "https://a.espncdn.com/i/leaguelogos/soccer/500/23.png",
    accentColor: "#10B981",
  },
  {
    id: "esp.1",
    name: "La Liga",
    shortName: "La Liga",
    country: "Spain",
    countryCode: "ESP",
    season: "2026/27",
    logoUrl: "https://a.espncdn.com/i/leaguelogos/soccer/500/15.png",
    accentColor: "#EF4444",
  },
  {
    id: "ger.1",
    name: "Bundesliga",
    shortName: "Bundesliga",
    country: "Germany",
    countryCode: "GER",
    season: "2026/27",
    logoUrl: "https://a.espncdn.com/i/leaguelogos/soccer/500/10.png",
    accentColor: "#F59E0B",
  },
  {
    id: "fra.1",
    name: "Ligue 1",
    shortName: "Ligue 1",
    country: "France",
    countryCode: "FRA",
    season: "2026/27",
    logoUrl: "https://a.espncdn.com/i/leaguelogos/soccer/500/9.png",
    accentColor: "#3B82F6",
  },
];

export const LEAGUE_MAP: Record<LeagueId, LeagueConfig> = TOP_5_LEAGUES.reduce(
  (acc, lg) => {
    acc[lg.id] = lg;
    return acc;
  },
  {} as Record<LeagueId, LeagueConfig>
);

export function isValidLeagueId(value: string): value is LeagueId {
  return value in LEAGUE_MAP;
}

export function normalizeTeamColor(hex?: string | null, fallback = "#10B981"): string {
  if (!hex) return fallback;
  const cleaned = hex.replace(/^#/, "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  // Prevent near-black colors from blending into dark broadcast canvas
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luminance < 38) {
    return "#334155";
  }
  return `#${cleaned.toUpperCase()}`;
}

const CLUB_MANAGERS: Record<string, string> = {
  // Serie A
  como: "C. Fàbregas",
  bologna: "R. Palladino",
  internazionale: "C. Chivu",
  "ac milan": "M. Allegri",
  juventus: "L. Spalletti",
  napoli: "A. Conte",
  lazio: "M. Sarri",
  "as roma": "G. Gasperini",
  atalanta: "I. Jurić",
  fiorentina: "S. Pioli",
  torino: "M. Baroni",
  udinese: "K. Runjaić",
  genoa: "P. Vieira",
  lecce: "E. Di Francesco",
  frosinone: "P. Bianco",
  parma: "C. Cuesta",
  sassuolo: "F. Grosso",
  cagliari: "F. Pisacane",
  venezia: "G. Stroppa",
  monza: "A. Nesta",
  // Premier League
  arsenal: "M. Arteta",
  "manchester city": "P. Guardiola",
  liverpool: "A. Slot",
  chelsea: "E. Maresca",
  "manchester united": "R. Amorim",
  "tottenham hotspur": "T. Frank",
  "newcastle united": "E. Howe",
  "aston villa": "U. Emery",
  "brighton & hove albion": "F. Hürzeler",
  brentford: "K. Andrews",
  "afc bournemouth": "A. Iraola",
  fulham: "M. Silva",
  "crystal palace": "O. Glasner",
  everton: "D. Moyes",
  "nottingham forest": "N. Espírito Santo",
  "leeds united": "D. Farke",
  sunderland: "R. Le Bris",
  "coventry city": "F. Lampard",
  "ipswich town": "K. McKenna",
  "hull city": "R. Sellés",
  // La Liga
  "real madrid": "X. Alonso",
  barcelona: "H. Flick",
  "atlético madrid": "D. Simeone",
  "athletic club": "E. Valverde",
  villarreal: "Marcelino",
  "real betis": "M. Pellegrini",
  "real sociedad": "S. Francisco",
  sevilla: "M. Almeyda",
  valencia: "C. Corberán",
  espanyol: "M. González",
  // Bundesliga
  "bayern munich": "V. Kompany",
  "bayer leverkusen": "E. ten Hag",
  "borussia dortmund": "N. Kovač",
  "rb leipzig": "O. Werner",
  "eintracht frankfurt": "D. Toppmöller",
  "werder bremen": "H. Steffen",
  "vfb stuttgart": "S. Hoeneß",
  // Ligue 1
  "paris saint-germain": "L. Enrique",
  marseille: "R. De Zerbi",
  "as monaco": "A. Hütter",
  lille: "B. Génésio",
  lyon: "P. Fonseca",
  "stade rennais": "H. Beye",
  lorient: "O. Pantaloni",
  nice: "F. Haise",
};

export function getClubManager(teamName?: string | null): string {
  if (!teamName) return "First Team Coach";
  const key = teamName.toLowerCase().trim();
  if (CLUB_MANAGERS[key]) return CLUB_MANAGERS[key];
  for (const [club, coach] of Object.entries(CLUB_MANAGERS)) {
    if (key.includes(club) || club.includes(key)) {
      return coach;
    }
  }
  return "First Team Coach";
}

