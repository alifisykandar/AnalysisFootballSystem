import { PositionCode, RoleGroup } from "./types";

export const POSITION_FULL_NAMES: Record<PositionCode, string> = {
  GK: "Goalkeeper",
  CB: "Center Back",
  LB: "Left Back",
  RB: "Right Back",
  LWB: "Left Wing-Back",
  RWB: "Right Wing-Back",
  CDM: "Defensive Midfielder",
  CM: "Central Midfielder",
  CAM: "Attacking Midfielder",
  LM: "Left Midfielder",
  RM: "Right Midfielder",
  LW: "Left Winger",
  RW: "Right Winger",
  CF: "Second Striker",
  ST: "Center Forward",
};

export const POSITION_ROLE_GROUP: Record<PositionCode, RoleGroup> = {
  GK: "GOALKEEPER",
  CB: "DEFENDERS",
  LB: "DEFENDERS",
  RB: "DEFENDERS",
  LWB: "DEFENDERS",
  RWB: "DEFENDERS",
  CDM: "MIDFIELDERS",
  CM: "MIDFIELDERS",
  CAM: "MIDFIELDERS",
  LM: "MIDFIELDERS",
  RM: "MIDFIELDERS",
  LW: "FORWARDS",
  RW: "FORWARDS",
  CF: "FORWARDS",
  ST: "FORWARDS",
};

/**
 * Coordinates on the vertical Mini Tactical Pitch inside the Player Broadcast Modal.
 * Orientation: attacking upward (GK at bottom y=89, ST at top y=13).
 */
export const MINI_PITCH_COORDS: Record<
  PositionCode,
  { x: number; y: number; shortLabel: string }
> = {
  GK: { x: 50, y: 89, shortLabel: "GK" },
  LB: { x: 16, y: 74, shortLabel: "LB" },
  CB: { x: 50, y: 76, shortLabel: "CB" },
  RB: { x: 84, y: 74, shortLabel: "RB" },
  LWB: { x: 15, y: 60, shortLabel: "LWB" },
  RWB: { x: 85, y: 60, shortLabel: "RWB" },
  CDM: { x: 50, y: 62, shortLabel: "CDM" },
  LM: { x: 16, y: 47, shortLabel: "LM" },
  CM: { x: 50, y: 48, shortLabel: "CM" },
  RM: { x: 84, y: 47, shortLabel: "RM" },
  CAM: { x: 50, y: 33, shortLabel: "CAM" },
  LW: { x: 18, y: 24, shortLabel: "LW" },
  RW: { x: 82, y: 24, shortLabel: "RW" },
  CF: { x: 50, y: 23, shortLabel: "CF" },
  ST: { x: 50, y: 13, shortLabel: "ST" },
};

export function mapEspnPositionToCode(
  abbr?: string | null,
  displayName?: string | null
): PositionCode {
  const a = (abbr || "").toUpperCase().trim();
  const d = (displayName || "").toLowerCase().trim();

  if (a === "G" || a === "GK" || d.includes("goalkeeper")) return "GK";
  if (a === "LB" || d.includes("left back")) return "LB";
  if (a === "RB" || d.includes("right back")) return "RB";
  if (a === "LWB" || d.includes("left wing back") || d.includes("left wing-back")) return "LWB";
  if (a === "RWB" || d.includes("right wing back") || d.includes("right wing-back")) return "RWB";
  if (a.startsWith("CD") || a === "CB" || d.includes("center defender") || d.includes("center left defender") || d.includes("center right defender") || d.includes("defender")) {
    if (d.includes("left back")) return "LB";
    if (d.includes("right back")) return "RB";
    return "CB";
  }
  if (a.startsWith("DM") || a === "CDM" || d.includes("defensive midfielder")) return "CDM";
  if (a === "AM-L" || a === "LW" || d.includes("left wing") || d.includes("attacking midfielder left")) return "LW";
  if (a === "AM-R" || a === "RW" || d.includes("right wing") || d.includes("attacking midfielder right")) return "RW";
  if (a === "AM" || a === "CAM" || d.includes("attacking midfielder")) return "CAM";
  if (a === "LM" || d.includes("left midfielder")) return "LM";
  if (a === "RM" || d.includes("right midfielder")) return "RM";
  if (a.startsWith("CM") || a === "M" || d.includes("midfielder")) return "CM";
  if (a === "CF" || a === "SS" || d.includes("second striker")) return "CF";
  if (a.startsWith("F") || a === "ST" || a.startsWith("CF-") || d.includes("forward") || d.includes("striker")) return "ST";
  return "CM";
}

interface SlotCoord {
  x: number;
  y: number; // 0..100 within the team's OWN half (0 = goal line, 100 = halfway line)
}

/**
 * Generates clean, evenly distributed row-by-row coordinates within a team's half
 * for any football formation string (e.g., "4-2-3-1", "3-4-3", "4-3-3", "3-5-2").
 * y is relative to team's half: GK near y=12, strikers near y=88.
 */
function buildFormationGrid(formation: string): SlotCoord[] {
  const parts = formation
    .split("-")
    .map((n) => parseInt(n, 10))
    .filter((n) => !Number.isNaN(n) && n > 0);

  const validSum = parts.reduce((s, v) => s + v, 0);
  const rows = validSum === 10 ? parts : [4, 3, 3];

  const coords: SlotCoord[] = [{ x: 50, y: 12 }]; // GK
  const rowCount = rows.length;

  // Vertical bands from defense to attack
  const yBands: Record<number, number[]> = {
    3: [34, 60, 86],
    4: [30, 50, 70, 88],
    5: [26, 42, 58, 74, 89],
  };
  const ys = yBands[rowCount] || rows.map((_, idx) => 30 + (58 * idx) / Math.max(1, rowCount - 1));

  rows.forEach((count, rowIdx) => {
    const y = ys[rowIdx];
    const xPresets: Record<number, number[]> = {
      1: [50],
      2: [32, 68],
      3: [20, 50, 80],
      4: [14, 38, 62, 86],
      5: [12, 31, 50, 69, 88],
    };
    const xs =
      xPresets[count] ||
      Array.from({ length: count }, (_, i) => 14 + (72 * i) / Math.max(1, count - 1));
    xs.forEach((x) => {
      coords.push({ x, y });
    });
  });

  return coords;
}

/**
 * Assigns each of the 11 starters to a clean non-overlapping pitch slot,
 * preserving left-to-right tactical positioning (LB/RB, CD-L/CD-R, LW/RW, etc.).
 * Home team renders in the TOP half (y: 6..46), Away team in the BOTTOM half (y: 94..54).
 */
export function layoutTeamOnPitch<
  T extends {
    formationPlace: number | null;
    mainPosition: PositionCode;
    rawPositionAbbr?: string;
    rawPositionName?: string;
  }
>(players: T[], formation: string, side: "home" | "away"): (T & { pitchX: number; pitchY: number })[] {
  const grid = buildFormationGrid(formation);

  // Depth score (0 = GK, 1 = DEF, 2 = DM, 3 = CM, 4 = AM/W, 5 = ST) & lateral preference (-1 left, 0 center, +1 right)
  const getTacticalRank = (p: T) => {
    const abbr = (p.rawPositionAbbr || p.mainPosition).toUpperCase();
    const name = (p.rawPositionName || "").toLowerCase();

    let depth = 3;
    let lateral = 0;

    if (p.mainPosition === "GK" || abbr === "G" || p.formationPlace === 1) {
      depth = 0;
    } else if (["LB", "RB", "CB", "LWB", "RWB"].includes(p.mainPosition) || abbr.startsWith("CD")) {
      depth = abbr.includes("WB") ? 1.5 : 1;
    } else if (p.mainPosition === "CDM" || abbr.startsWith("DM")) {
      depth = 2;
    } else if (["CM", "LM", "RM"].includes(p.mainPosition)) {
      depth = 3;
    } else if (["CAM", "LW", "RW"].includes(p.mainPosition) || abbr.startsWith("AM")) {
      depth = 4;
    } else {
      depth = 5;
    }

    if (
      abbr.includes("-L") ||
      abbr === "LB" ||
      abbr === "LWB" ||
      abbr === "LM" ||
      abbr === "LW" ||
      name.includes("left")
    ) {
      lateral = -1;
    } else if (
      abbr.includes("-R") ||
      abbr === "RB" ||
      abbr === "RWB" ||
      abbr === "RM" ||
      abbr === "RW" ||
      name.includes("right")
    ) {
      lateral = 1;
    } else if (p.formationPlace) {
      // Tie-break using ESPN formationPlace numbering
      if ([3, 6, 11].includes(p.formationPlace)) lateral = -0.35;
      if ([2, 5, 7].includes(p.formationPlace)) lateral = 0.35;
    }

    return { depth, lateral };
  };

  // Sort players into tactical rows from GK -> Defense -> Midfield -> Attack
  const indexed = players.map((p, idx) => ({
    player: p,
    idx,
    ...getTacticalRank(p),
  }));

  // Group into exact row sizes of `grid`
  indexed.sort((a, b) => a.depth - b.depth || (a.player.formationPlace || 99) - (b.player.formationPlace || 99));

  // Slice into formation rows and sort each row left-to-right!
  const parts = formation
    .split("-")
    .map((n) => parseInt(n, 10))
    .filter((n) => !Number.isNaN(n) && n > 0);
  const rowSizes = parts.reduce((s, v) => s + v, 0) === 10 ? [1, ...parts] : [1, 4, 3, 3];

  const ordered: typeof indexed = [];
  let cursor = 0;
  for (const size of rowSizes) {
    const slice = indexed.slice(cursor, cursor + size);
    // Home attacks downward: viewer's left is team's right? Actually standard Google/FotMob pitch puts LB on viewer's left for home OR consistent left-to-right.
    // Let's keep viewer's left = left-sided players for intuitive reading (LB on left, RB on right for away; mirrored or standard for home).
    // In Google's screenshot (image.png), Como (top) has 99 Chalobah (left) -> 16 Bruno (right), and Bologna (bottom) has 33 Miranda (LB, left) -> 20 Zortea (RB, right).
    slice.sort((a, b) => {
      if (side === "home") {
        // Home attacking down: RB is on viewer's left, LB on viewer's right (classic tactical mirror)
        // Wait: in image.png Como RB/LB: 99 Chalobah on left, 16 K. Bruno on right; Bologna LB Miranda on left, RB Zortea on right.
        return a.lateral - b.lateral;
      }
      return a.lateral - b.lateral;
    });
    ordered.push(...slice);
    cursor += size;
  }
  if (cursor < indexed.length) {
    ordered.push(...indexed.slice(cursor));
  }

  return ordered.map((item, slotIdx) => {
    const slot = grid[slotIdx] || { x: 50, y: 50 };
    // Map team-half y (0..100) into full pitch y (0..100):
    // Home occupies y = 6..45.5, Away occupies y = 94..54.5
    const pitchY =
      side === "home"
        ? Number((5.5 + (slot.y / 100) * 42).toFixed(1))
        : Number((94.5 - (slot.y / 100) * 42).toFixed(1));
    return {
      ...item.player,
      pitchX: slot.x,
      pitchY,
    };
  });
}
