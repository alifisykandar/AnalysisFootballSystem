"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { LEAGUE_MAP } from "@/lib/leagues";
import { MINI_PITCH_COORDS, POSITION_FULL_NAMES } from "@/lib/formations";
import { buildWeakFootProfile } from "@/lib/scouting";
import { LiveEnrichedProfile, PlayerProfile } from "@/lib/types";

interface PlayerBroadcastModalProps {
  player: PlayerProfile;
  squadList: PlayerProfile[];
  initialAutoWalkout?: boolean;
  photoCache: Record<string, string | null>;
  onPhotoResolved: (playerName: string, url: string | null) => void;
  onSelectPlayer: (player: PlayerProfile) => void;
  onClose: () => void;
}

const REEL_DURATION = 8.0; // seconds per player broadcast reveal

function FootBootSvg({ side }: { side: "left" | "right" }) {
  return (
    <svg
      width="30"
      height="22"
      viewBox="0 0 36 24"
      fill="none"
      style={{ transform: side === "left" ? "scaleX(-1)" : undefined }}
      aria-hidden="true"
    >
      <path
        d="M5 18.5H29.5C31.4 18.5 33 17.2 33 15.6C33 14.3 31.8 13.5 30.1 13.1L23.5 11.5L18.4 5.8C17.8 5.1 16.7 5.2 16.2 6L13.6 9.8C12 9.4 10.6 8.3 9.7 6.8L7.6 7.5C6.1 8 5 9.5 5 11.2V18.5Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M8 21V18.5M14 21V18.5M21 21V18.5M27 21V18.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function PlayerBroadcastModal({
  player,
  squadList,
  initialAutoWalkout = false,
  photoCache,
  onPhotoResolved,
  onSelectPlayer,
  onClose,
}: PlayerBroadcastModalProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoWalkout, setAutoWalkout] = useState(initialAutoWalkout);
  const [elapsed, setElapsed] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const [showWipe, setShowWipe] = useState(true);
  const [liveExtra, setLiveExtra] = useState<LiveEnrichedProfile | null>(null);
  const [loadingExtra, setLoadingExtra] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const currentIndex = useMemo(
    () => squadList.findIndex((p) => p.id === player.id && p.teamId === player.teamId),
    [squadList, player.id, player.teamId]
  );

  const goToRelative = useCallback(
    (delta: number) => {
      if (squadList.length <= 1) return;
      const idx = currentIndex >= 0 ? currentIndex : 0;
      const nextIdx = (idx + delta + squadList.length) % squadList.length;
      onSelectPlayer(squadList[nextIdx]);
    },
    [squadList, currentIndex, onSelectPlayer]
  );

  // Reset timeline and trigger kinetic shutter wipe whenever player changes
  useEffect(() => {
    setElapsed(0);
    setIsPlaying(true);
    setAnimKey((k) => k + 1);
    setLiveExtra(null);
  }, [player.id, player.teamId]);

  // Automatically unmount shutter wipe after its 720ms sweep so it never obscures content
  useEffect(() => {
    setShowWipe(true);
    const timer = window.setTimeout(() => setShowWipe(false), 760);
    return () => window.clearTimeout(timer);
  }, [animKey]);

  // Fetch live Wikipedia portrait, foot mention & ESPN core fallback on open
  useEffect(() => {
    let cancelled = false;
    setLoadingExtra(true);
    const params = new URLSearchParams({ name: player.name });
    if (/^\d+$/.test(player.id)) {
      params.set("id", player.id);
    }

    fetch(`/api/players/profile?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled || !json?.profile) return;
        const prof = json.profile as LiveEnrichedProfile;
        setLiveExtra(prof);
        if (prof.photoUrl) {
          onPhotoResolved(player.name, prof.photoUrl);
        }
      })
      .catch(() => {
        // non-fatal fallback
      })
      .finally(() => {
        if (!cancelled) setLoadingExtra(false);
      });

    return () => {
      cancelled = true;
    };
  }, [player.id, player.name, onPhotoResolved]);

  // Keyboard shortcuts: Esc close, ArrowLeft/ArrowRight switch player, Space play/pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") goToRelative(1);
      else if (e.key === "ArrowLeft") goToRelative(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, goToRelative]);

  // Real-time 60fps broadcast video canvas + timeline clock
  useEffect(() => {
    let rafId = 0;
    lastFrameRef.current = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - (lastFrameRef.current || now)) / 1000, 0.1);
      lastFrameRef.current = now;

      if (isPlaying) {
        setElapsed((prev) => {
          const next = prev + dt;
          if (next >= REEL_DURATION) {
            if (autoWalkout && squadList.length > 1) {
              // Advance to next squad player automatically!
              setTimeout(() => goToRelative(1), 0);
              return 0;
            }
            return next % REEL_DURATION;
          }
          return next;
        });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const t = now * 0.001;
          const primary = player.teamColor || "#10B981";

          // Subtle diagonal broadcast kinetic ribbons (inspired by 2026/27 PL graphics)
          ctx.save();
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = primary;
          for (let i = 0; i < 4; i++) {
            const offset = ((t * 48 + i * 190) % (w + 340)) - 170;
            ctx.beginPath();
            ctx.moveTo(offset, 0);
            ctx.lineTo(offset + 52, 0);
            ctx.lineTo(offset - 90, h);
            ctx.lineTo(offset - 142, h);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Soft stadium spotlight beams sweeping across upper stage
          ctx.save();
          const beamX = w * 0.48 + Math.sin(t * 0.9) * 85;
          const grad = ctx.createRadialGradient(beamX, 40, 12, beamX, h * 0.45, w * 0.65);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.16)");
          grad.addColorStop(0.55, "rgba(255, 255, 255, 0.03)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();

          // Crisp geometric ticker ticks along bottom studio floor
          ctx.save();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
          ctx.lineWidth = 1;
          const step = 28;
          const shift = (t * 24) % step;
          for (let x = -step; x < w + step; x += step) {
            ctx.beginPath();
            ctx.moveTo(x + shift, h - 18);
            ctx.lineTo(x + shift + 10, h - 28);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, autoWalkout, squadList.length, goToRelative, player.teamColor]);

  // Merge base player data with live-enriched Wikipedia/ESPN fields
  const resolvedPhoto =
    liveExtra?.photoUrl || photoCache[player.name] || player.photoUrl;
  const resolvedHeightCm = liveExtra?.heightCm || player.heightCm;
  const resolvedHeightImp = liveExtra?.heightImperial || player.heightImperial;
  const resolvedWeightKg = liveExtra?.weightKg || player.weightKg;
  const resolvedWeightImp = liveExtra?.weightImperial || player.weightImperial;
  const resolvedNationality = liveExtra?.nationality || player.nationality;
  const resolvedCountryCode = liveExtra?.countryCode || player.countryCode;
  const resolvedFlag = liveExtra?.flagUrl || player.flagUrl;
  const resolvedAge = liveExtra?.age || player.age;

  const preferredFoot =
    player.scoutingSource === "verified"
      ? player.preferredFoot
      : liveExtra?.detectedFoot || player.preferredFoot;

  const weakFoot =
    preferredFoot !== player.preferredFoot
      ? buildWeakFootProfile(
          preferredFoot === "Both" ? 5 : player.weakFoot.stars,
          preferredFoot === "Both" ? 90 : player.weakFoot.usagePct,
          preferredFoot
        )
      : player.weakFoot;

  const league = LEAGUE_MAP[player.leagueId];
  const progressPct = Math.min(100, (elapsed / REEL_DURATION) * 100);
  const currentPhase =
    elapsed < 1.3
      ? "01 INTRO WIPE"
      : elapsed < 4.5
      ? "02 STUDIO WALK-IN"
      : "03 SCOUTING LOCK";

  const heightBarPct = resolvedHeightCm
    ? Math.max(20, Math.min(100, ((resolvedHeightCm - 158) / 44) * 100))
    : 55;
  const weightBarPct = resolvedWeightKg
    ? Math.max(20, Math.min(100, ((resolvedWeightKg - 55) / 45) * 100))
    : 55;

  const youtubeHighlightUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${player.name} ${player.teamName} skills goals highlights`
  )}`;

  const handleReplay = () => {
    setElapsed(0);
    setIsPlaying(true);
    setAnimKey((k) => k + 1);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setElapsed(ratio * REEL_DURATION);
  };

  return (
    <div
      className="broadcast-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Player broadcast showcase for ${player.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="broadcast-modal"
        style={{ "--club-primary": player.teamColor } as React.CSSProperties}
      >
        {/* 2026/27 Kinetic Broadcast Diagonal Shutter Wipe (unmounts cleanly after 760ms) */}
        {showWipe && (
          <div key={`wipe-${animKey}`} className="broadcast-wipe-layer">
            <div className="wipe-stripe s1" />
            <div className="wipe-stripe s2" />
            <div className="wipe-stripe s3" />
          </div>
        )}

        {/* LEFT COLUMN: 2026/27 Premier League-Style Broadcast Video Stage */}
        <div className="broadcast-stage">
          <canvas
            ref={canvasRef}
            width={620}
            height={580}
            className="stage-canvas"
          />

          {/* Signature 26/27 Vertical Role Strip */}
          <div key={`strip-${animKey}`} className="stage-vertical-strip">
            <img
              src={player.teamLogoUrl}
              alt={player.teamName}
              className="strip-club-badge"
            />
            <span className="strip-role-text">{player.roleGroup}</span>
            <span className="strip-season-tag">26/27</span>
          </div>

          {/* Broadcast Top Bug */}
          <div className="stage-top-bar">
            <span className="broadcast-bug">
              <span className="on-air-dot" />
              LINEUP REEL
            </span>
            <span className="stage-league-pill">
              <img
                src={league.logoUrl}
                alt={league.name}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: "#fff",
                  padding: 2,
                }}
              />
              {league.name} · {league.season}
            </span>
          </div>

          {/* Giant Kinetic Jersey Number */}
          <div key={`num-${animKey}`} className="stage-giant-number">
            {player.jersey || player.mainPosition}
          </div>

          {/* Animated Player Studio Walk-In Frame */}
          <div className="stage-hero-area">
            <div
              key={`actor-${animKey}`}
              className={`player-walkin-actor ${isPlaying ? "playing" : ""}`}
            >
              <div className="stage-portrait-frame">
                {resolvedPhoto ? (
                  <img
                    src={resolvedPhoto}
                    alt={player.name}
                    className="stage-portrait-img"
                  />
                ) : (
                  <div className="stage-kit-fallback">
                    {player.jerseyImageUrl ? (
                      <img
                        src={player.jerseyImageUrl}
                        alt={`${player.teamName} kit`}
                        className="stage-kit-img"
                      />
                    ) : (
                      <>
                        <img
                          src={player.teamLogoUrl}
                          alt={player.teamName}
                          style={{ width: 84, height: 84, objectFit: "contain" }}
                        />
                        <div className="stage-kit-svg-num">
                          #{player.jersey || "XI"}
                        </div>
                      </>
                    )}
                    <span
                      style={{
                        fontSize: 11,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        color: "rgba(255,255,255,0.65)",
                      }}
                    >
                      {loadingExtra ? "Loading studio portrait..." : player.teamName}
                    </span>
                  </div>
                )}
                <div className="stage-portrait-vignette" />
              </div>
            </div>
          </div>

          {/* Animated Broadcast Lower-Third Nameplate */}
          <div key={`nameplate-${animKey}`} className="stage-lower-third">
            <div className="lower-third-top">
              {player.jersey && (
                <span className="lower-third-num">#{player.jersey}</span>
              )}
              <div>
                <div className="lower-third-firstname">{player.firstName}</div>
                <div className="lower-third-lastname">{player.lastName}</div>
              </div>
            </div>
            <div className="lower-third-sub">
              <span>{player.teamName}</span>
              <span>•</span>
              <span>{player.mainPositionName}</span>
              {player.rating !== null && (
                <>
                  <span>•</span>
                  <strong style={{ color: "#34d399" }}>
                    Match Rating {player.rating.toFixed(1)}
                  </strong>
                </>
              )}
            </div>
          </div>

          {/* Interactive Video-Style Broadcast Playback Controls */}
          <div className="stage-controls">
            <div className="timeline-scrubber-row">
              <span className="timecode">
                00:0{Math.floor(elapsed)} / 00:0{REEL_DURATION}
              </span>
              <div
                className="scrubber-track"
                onClick={handleScrub}
                title="Scrub broadcast reveal timeline"
              >
                <div
                  className="scrubber-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="phase-label">{currentPhase}</span>
            </div>

            <div className="controls-buttons-row">
              <div className="controls-left">
                <button
                  id="modal-play-pause"
                  type="button"
                  className="ctrl-btn"
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                  {isPlaying ? "Pause" : "Play"}
                </button>
                <button
                  id="modal-replay"
                  type="button"
                  className="ctrl-btn"
                  onClick={handleReplay}
                >
                  <RotateCcw size={13} />
                  Replay
                </button>
                <button
                  id="modal-auto-walkout"
                  type="button"
                  className={`ctrl-btn ${autoWalkout ? "active" : ""}`}
                  onClick={() => setAutoWalkout((a) => !a)}
                  title="Automatically cycle through the full squad like a TV pre-match lineup intro"
                >
                  <Radio size={13} />
                  XI Walkout
                </button>
              </div>

              <div className="controls-right">
                <button
                  id="modal-prev-player"
                  type="button"
                  className="ctrl-btn"
                  onClick={() => goToRelative(-1)}
                  aria-label="Previous player"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  id="modal-next-player"
                  type="button"
                  className="ctrl-btn"
                  onClick={() => goToRelative(1)}
                  aria-label="Next player"
                >
                  <ChevronRight size={14} />
                </button>
                <a
                  href={youtubeHighlightUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="yt-clip-link"
                >
                  Highlights
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Complete 7-Point Player Scouting Bio Panel */}
        <div key={`bio-${animKey}`} className="broadcast-bio-panel">
          <div className="bio-header-row">
            <div>
              <div className="bio-kicker">Player Scouting Dossier</div>
              <h2 className="bio-heading">{player.name}</h2>
            </div>
            <button
              id="close-broadcast-modal"
              type="button"
              className="close-modal-btn"
              onClick={onClose}
              aria-label="Close player showcase"
            >
              <X size={18} />
            </button>
          </div>

          {/* 1. Nationality (Country), Age & Match Rating */}
          <div className="bio-card d1">
            <div className="bio-card-label">Country & Identity</div>
            <div className="bio-identity-grid">
              <div className="identity-box">
                <div className="identity-label">Country</div>
                <div className="country-value">
                  {resolvedFlag && (
                    <img
                      src={resolvedFlag}
                      alt={resolvedNationality}
                      className="country-flag-lg"
                    />
                  )}
                  <div>
                    <div>{resolvedNationality}</div>
                    {resolvedCountryCode && (
                      <div className="metric-sub">{resolvedCountryCode}</div>
                    )}
                  </div>
                </div>
              </div>
              <div className="identity-box">
                <div className="identity-label">Age</div>
                <div className="metric-big">{resolvedAge ?? "—"}</div>
                <div className="metric-sub">Years old</div>
              </div>
              <div className="identity-box">
                <div className="identity-label">Match Rating</div>
                <div
                  className="metric-big"
                  style={{
                    color:
                      player.rating && player.rating >= 7
                        ? "#34d399"
                        : player.rating && player.rating < 5.5
                        ? "#f87171"
                        : "#fbbf24",
                  }}
                >
                  {player.rating !== null ? player.rating.toFixed(1) : "—"}
                </div>
                <div className="metric-sub">
                  {player.starter ? "Starter" : player.subbedIn ? `Sub ${player.subbedInMinute || ""}` : "Bench"}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Height & Weight */}
          <div className="bio-card d2">
            <div className="bio-card-label">Physical Attributes · Height & Weight</div>
            <div className="physical-grid">
              <div className="physical-stat-box">
                <div className="identity-label">Height</div>
                <div className="metric-big">
                  {resolvedHeightCm ? `${resolvedHeightCm} cm` : "N/A"}
                </div>
                <div className="metric-sub">{resolvedHeightImp || "—"}</div>
                <div className="physical-bar-track">
                  <div
                    className="physical-bar-fill"
                    style={{ width: `${heightBarPct}%` }}
                  />
                </div>
              </div>
              <div className="physical-stat-box">
                <div className="identity-label">Weight</div>
                <div className="metric-big">
                  {resolvedWeightKg ? `${resolvedWeightKg} kg` : "N/A"}
                </div>
                <div className="metric-sub">{resolvedWeightImp || "—"}</div>
                <div className="physical-bar-track">
                  <div
                    className="physical-bar-fill"
                    style={{ width: `${weightBarPct}%`, background: "#0ea5e9" }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Preferred Foot & Weak Foot Usage Level */}
          <div className="bio-card d3">
            <div className="bio-card-label">Preferred Foot & Weak Foot Usage Level</div>
            <div className="foot-section-grid">
              <div>
                <div className="identity-label" style={{ marginBottom: 8 }}>
                  Preferred Foot: <strong style={{ color: "#f4f7fb" }}>{preferredFoot}</strong>
                </div>
                <div className="foot-selector-visual">
                  <div
                    className={`foot-pill-card ${
                      preferredFoot === "Left" || preferredFoot === "Both"
                        ? "active"
                        : ""
                    }`}
                  >
                    <FootBootSvg side="left" />
                    <span className="foot-pill-label">Left</span>
                  </div>
                  <div
                    className={`foot-pill-card ${
                      preferredFoot === "Right" || preferredFoot === "Both"
                        ? "active"
                        : ""
                    }`}
                  >
                    <FootBootSvg side="right" />
                    <span className="foot-pill-label">Right</span>
                  </div>
                </div>
              </div>

              <div className="weak-foot-box">
                <div className="weak-foot-top">
                  <span className="star-row" aria-label={`${weakFoot.stars} out of 5 weak foot stars`}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={15}
                        fill={s <= weakFoot.stars ? "currentColor" : "none"}
                        opacity={s <= weakFoot.stars ? 1 : 0.28}
                      />
                    ))}
                  </span>
                  <span className="weak-level-badge">
                    {weakFoot.stars}/5 · {weakFoot.level}
                  </span>
                </div>
                <div className="weak-bar-row">
                  <div className="weak-bar-track">
                    <div
                      className="weak-bar-fill"
                      style={{ width: `${weakFoot.usagePct}%` }}
                    />
                  </div>
                  <span className="weak-pct">{weakFoot.usagePct}%</span>
                </div>
                <p className="weak-note">{weakFoot.note}</p>
              </div>
            </div>
          </div>

          {/* 4. Main Position, Alternative Positions & Interactive Mini Tactical Map */}
          <div className="bio-card d4">
            <div className="bio-card-label">Tactical Positioning · Main & Alternative</div>
            <div className="positions-layout">
              <div className="pos-list-col">
                <div>
                  <div className="identity-label">Main Position</div>
                  <div className="main-pos-chip">
                    <span className="pos-code-tag">{player.mainPosition}</span>
                    <span className="pos-name-text">{player.mainPositionName}</span>
                  </div>
                </div>

                <div>
                  <div className="identity-label">Alternative Positions</div>
                  {player.alternativePositions.length > 0 ? (
                    <div className="alt-pos-row">
                      {player.alternativePositions.map((pos) => (
                        <span
                          key={pos}
                          className="alt-pos-chip"
                          title={POSITION_FULL_NAMES[pos]}
                        >
                          {pos} · {POSITION_FULL_NAMES[pos]}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="alt-pos-none">
                      Specialist {player.mainPositionName} (no secondary role)
                    </span>
                  )}
                </div>

                {liveExtra?.bioSummary && (
                  <p className="bio-summary-text">{liveExtra.bioSummary}</p>
                )}
              </div>

              {/* Mini Tactical Pitch Diagram */}
              <div className="mini-pitch" aria-label="Player tactical position map">
                <svg
                  viewBox="0 0 100 132"
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                  aria-hidden="true"
                >
                  <rect
                    x="4"
                    y="4"
                    width="92"
                    height="124"
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1"
                  />
                  <line
                    x1="4"
                    y1="66"
                    x2="96"
                    y2="66"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1"
                  />
                  <circle
                    cx="50"
                    cy="66"
                    r="13"
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1"
                  />
                  <rect
                    x="24"
                    y="4"
                    width="52"
                    height="20"
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1"
                  />
                  <rect
                    x="24"
                    y="108"
                    width="52"
                    height="20"
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1"
                  />
                </svg>

                {player.alternativePositions.map((pos) => {
                  const pt = MINI_PITCH_COORDS[pos];
                  if (!pt) return null;
                  return (
                    <span
                      key={pos}
                      className="mini-pitch-dot alt"
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                      title={`Alternative: ${POSITION_FULL_NAMES[pos]}`}
                    >
                      {pt.shortLabel}
                    </span>
                  );
                })}
                {(() => {
                  const mainPt = MINI_PITCH_COORDS[player.mainPosition];
                  if (!mainPt) return null;
                  return (
                    <span
                      className="mini-pitch-dot main"
                      style={{ left: `${mainPt.x}%`, top: `${mainPt.y}%` }}
                      title={`Main: ${player.mainPositionName}`}
                    >
                      {mainPt.shortLabel}
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* 5. Career Path (Senior Club History from Wikipedia) */}
          <div className="bio-card d5" id="player-career-path">
            <div className="career-header-row">
              <div className="bio-card-label" style={{ marginBottom: 0 }}>
                Career Path · Club History
              </div>
              {liveExtra?.careerPath && liveExtra.careerPath.length > 0 && (
                <span className="career-count-pill">
                  {liveExtra.careerPath.length}{" "}
                  {liveExtra.careerPath.length === 1 ? "Spell" : "Spells"}
                </span>
              )}
            </div>

            {loadingExtra && !liveExtra ? (
              <div className="career-skeleton-list">
                <div className="skeleton-box" style={{ height: 34 }} />
                <div className="skeleton-box" style={{ height: 34 }} />
                <div className="skeleton-box" style={{ height: 34 }} />
              </div>
            ) : liveExtra?.careerPath && liveExtra.careerPath.length > 0 ? (
              <ol className="career-timeline">
                {liveExtra.careerPath.map((entry, idx) => (
                  <li
                    key={`${entry.years}-${entry.club}-${idx}`}
                    className={`career-step ${entry.isCurrent ? "current" : ""}`}
                  >
                    <span className="career-node" aria-hidden="true" />
                    <div className="career-step-main">
                      <div className="career-club-row">
                        <span className="career-club-name">{entry.club}</span>
                        {entry.isLoan && (
                          <span className="career-loan-tag">LOAN</span>
                        )}
                        {entry.isCurrent && (
                          <span className="career-current-tag">CURRENT</span>
                        )}
                      </div>
                      <span className="career-years">{entry.years}</span>
                    </div>
                    {(entry.apps !== null || entry.goals !== null) && (
                      <div className="career-stats">
                        <span>{entry.apps ?? "0"} apps</span>
                        <span className="career-stats-sep">·</span>
                        <span>{entry.goals ?? "0"} G</span>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <div className="career-fallback-row">
                <span className="career-node current-only" aria-hidden="true" />
                <div className="career-step-main">
                  <div className="career-club-row">
                    <span className="career-club-name">{player.teamName}</span>
                    <span className="career-current-tag">CURRENT</span>
                  </div>
                  <span className="career-years">2026/27 Season</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
