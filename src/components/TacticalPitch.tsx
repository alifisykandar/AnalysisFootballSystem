"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Play, Radio, RefreshCw } from "lucide-react";
import { MatchDetail, PlayerProfile } from "@/lib/types";

type PitchDisplayMode = "performance" | "age" | "country";

interface TacticalPitchProps {
  match: MatchDetail;
  photoCache: Record<string, string | null>;
  onSelectPlayer: (player: PlayerProfile, teamWalkout?: boolean) => void;
  onRefreshMatch?: () => void;
  refreshing?: boolean;
}

function getRatingClass(rating: number | null): string {
  if (rating === null) return "rating-neutral";
  if (rating >= 7.0) return "rating-high";
  if (rating >= 5.5) return "rating-mid";
  return "rating-low";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function formatDurationMinutes(totalMins: number): string {
  const clamped = Math.max(0, Math.round(totalMins));
  const days = Math.floor(clamped / 1440);
  const hours = Math.floor((clamped % 1440) / 60);
  const mins = clamped % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins} min${mins === 1 ? "" : "s"}`;
}

function formatLocalTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function TacticalPitch({
  match,
  photoCache,
  onSelectPlayer,
  onRefreshMatch,
  refreshing = false,
}: TacticalPitchProps) {
  const [mode, setMode] = useState<PitchDisplayMode>("performance");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Tick every 30s so pre-match 50-minute countdown stays accurate live
  useEffect(() => {
    if (match.statusState !== "pre") return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, [match.statusState, match.id]);

  const kickoffMs = Date.parse(match.date);
  const hasValidKickoff = !Number.isNaN(kickoffMs);
  const minsToKickoff = hasValidKickoff
    ? Math.round((kickoffMs - nowMs) / 60000)
    : null;
  const lineupDropMs = hasValidKickoff ? kickoffMs - 50 * 60000 : null;
  const minsToLineupDrop =
    minsToKickoff !== null ? minsToKickoff - 50 : null;

  const renderLineupBanner = () => {
    if (match.statusState === "in") {
      return (
        <div className="lineup-status-banner live">
          <div className="lineup-banner-left">
            <Radio size={15} className="banner-icon-pulse" />
            <div>
              <div className="lineup-banner-title">
                Live Match · Official Starting XI Active
              </div>
              <div className="lineup-banner-sub">
                Auto-syncing live scores, substitutions, cards &amp; ratings every 60 seconds.
              </div>
            </div>
          </div>
          {onRefreshMatch && (
            <button
              type="button"
              className="banner-check-btn"
              onClick={onRefreshMatch}
              disabled={refreshing}
            >
              <RefreshCw size={12} className={refreshing ? "spin-icon" : ""} />
              Refresh
            </button>
          )}
        </div>
      );
    }

    if (match.statusState === "pre" && match.lineupConfirmed) {
      return (
        <div className="lineup-status-banner confirmed">
          <div className="lineup-banner-left">
            <CheckCircle2 size={15} />
            <div>
              <div className="lineup-banner-title">
                Official Starting XI Confirmed
              </div>
              <div className="lineup-banner-sub">
                Official matchday lineups are live ahead of kickoff
                {minsToKickoff !== null && minsToKickoff > 0
                  ? ` (kickoff in ${formatDurationMinutes(minsToKickoff)})`
                  : ""}
                .
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (match.statusState === "pre" && !match.lineupConfirmed) {
      const within50Window = minsToKickoff !== null && minsToKickoff <= 50;
      return (
        <div
          id="prematch-lineup-banner"
          className={`lineup-status-banner ${within50Window ? "window-open" : "projected"}`}
        >
          <div className="lineup-banner-left">
            <Clock size={15} />
            <div>
              <div className="lineup-banner-title">
                {within50Window
                  ? "≤ 50 Mins to Kickoff · Official Lineup Window Open!"
                  : "Projected XI · Official Lineup Releases ~50 Mins Before Kickoff"}
              </div>
              <div className="lineup-banner-sub">
                {within50Window ? (
                  <>
                    Clubs typically confirm their official Starting XI right now —
                    auto-checking every 60s for official squad confirmation.
                  </>
                ) : minsToLineupDrop !== null && lineupDropMs !== null ? (
                  <>
                    Official lineup expected in{" "}
                    <strong>{formatDurationMinutes(minsToLineupDrop)}</strong>{" "}
                    (around <strong>{formatLocalTime(lineupDropMs)}</strong> local time ·
                    kickoff in {formatDurationMinutes(minsToKickoff || 0)}). Showing
                    projected squad below.
                  </>
                ) : (
                  <>
                    Official Starting XI is normally released ~50 minutes before kickoff.
                    Showing projected squad below.
                  </>
                )}
              </div>
            </div>
          </div>
          {onRefreshMatch && (
            <button
              id="check-official-xi-btn"
              type="button"
              className="banner-check-btn"
              onClick={onRefreshMatch}
              disabled={refreshing}
            >
              <RefreshCw size={12} className={refreshing ? "spin-icon" : ""} />
              Check Official XI
            </button>
          )}
        </div>
      );
    }

    return null;
  };

  const renderPlayerNode = (player: PlayerProfile) => {
    const resolvedPhoto = photoCache[player.name] ?? player.photoUrl;
    return (
      <button
        key={`${player.teamId}-${player.id}-${player.jersey}`}
        id={`pitch-player-${player.id}`}
        type="button"
        className="pitch-player-node"
        style={{ left: `${player.pitchX}%`, top: `${player.pitchY}%` }}
        onClick={() => onSelectPlayer(player, false)}
        title={`Click to open broadcast reveal & scouting bio for ${player.name}`}
      >
        <div className="player-avatar-wrap">
          <div
            className="player-avatar-circle"
            style={{ borderColor: player.teamColor }}
          >
            {resolvedPhoto ? (
              <img
                src={resolvedPhoto}
                alt={player.name}
                className="player-avatar-img"
                loading="lazy"
              />
            ) : player.jerseyImageUrl ? (
              <img
                src={player.jerseyImageUrl}
                alt={player.name}
                className="player-avatar-img"
                loading="lazy"
              />
            ) : (
              <div
                className="player-avatar-fallback"
                style={{ background: player.teamColor }}
              >
                {player.jersey || getInitials(player.name)}
              </div>
            )}
            <div className="pitch-node-play-hint">
              <Play size={16} fill="currentColor" />
            </div>
          </div>

          {player.subbedOut && (
            <span className="pitch-badge sub-out" title="Substituted off">
              ↓
            </span>
          )}
          {player.redCard ? (
            <span className="pitch-badge card-red" title="Red card" />
          ) : player.yellowCard ? (
            <span className="pitch-badge card-yellow" title="Yellow card" />
          ) : null}
          {player.goals > 0 && (
            <span className="pitch-badge goal-icon" title={`${player.goals} goal(s)`}>
              ⚽{player.goals > 1 ? player.goals : ""}
            </span>
          )}
          {player.assists > 0 && (
            <span className="pitch-badge assist-icon" title={`${player.assists} assist(s)`}>
              A
            </span>
          )}
        </div>

        {mode === "performance" && (
          <span className={`pitch-metric-pill ${getRatingClass(player.rating)}`}>
            {player.rating !== null ? player.rating.toFixed(1) : player.mainPosition}
          </span>
        )}
        {mode === "age" && (
          <span className="pitch-metric-pill rating-neutral">
            {player.age ? `${player.age} yrs` : "—"}
          </span>
        )}
        {mode === "country" && (
          <span className="pitch-metric-pill rating-neutral">
            {player.flagUrl && (
              <img src={player.flagUrl} alt={player.nationality} className="pill-flag" />
            )}
            <span>{player.countryCode || player.nationality.slice(0, 3).toUpperCase()}</span>
          </span>
        )}

        <span className="pitch-player-label">
          {player.jersey ? `${player.jersey} ` : ""}
          {player.shortName}
        </span>
      </button>
    );
  };

  return (
    <section className="pitch-card" aria-label="Match Tactical Lineups">
      <div className="lineup-subtabs" role="tablist" aria-label="Pitch display mode">
        <button
          id="subtab-performance"
          type="button"
          role="tab"
          aria-selected={mode === "performance"}
          className={`subtab-btn ${mode === "performance" ? "active" : ""}`}
          onClick={() => setMode("performance")}
        >
          Performance
        </button>
        <button
          id="subtab-age"
          type="button"
          role="tab"
          aria-selected={mode === "age"}
          className={`subtab-btn ${mode === "age" ? "active" : ""}`}
          onClick={() => setMode("age")}
        >
          Age
        </button>
        <button
          id="subtab-country"
          type="button"
          role="tab"
          aria-selected={mode === "country"}
          className={`subtab-btn ${mode === "country" ? "active" : ""}`}
          onClick={() => setMode("country")}
        >
          Country
        </button>
      </div>

      {renderLineupBanner()}

      <div className="pitch-container-outer">
        <div className="pitch-surface">
          {/* Home Team Top Bar */}
          <div className="pitch-team-bar top">
            <div className="pitch-team-id">
              <img
                src={match.home.logoUrl}
                alt={match.home.name}
                className="pitch-team-logo"
              />
              <span className="pitch-team-name">{match.home.name}</span>
            </div>
            <div className="pitch-bar-right">
              <span className="formation-pill">{match.home.formation}</span>
              {match.homeStarters[0] && (
                <button
                  id="home-xi-walkout-btn"
                  type="button"
                  className="mini-walkout-btn"
                  onClick={() => onSelectPlayer(match.homeStarters[0], true)}
                >
                  <Play size={11} fill="currentColor" />
                  XI Intro
                </button>
              )}
            </div>
          </div>

          {/* Vertical Tactical Pitch Field */}
          <div className="pitch-field">
            <svg
              className="pitch-svg"
              viewBox="0 0 100 152"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Outer boundary */}
              <rect
                x="2"
                y="1.5"
                width="96"
                height="149"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
              {/* Halfway line */}
              <line
                x1="2"
                y1="76"
                x2="98"
                y2="76"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
              {/* Center circle & spot */}
              <circle
                cx="50"
                cy="76"
                r="11.5"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
              <circle cx="50" cy="76" r="0.8" fill="rgba(255,255,255,0.45)" />

              {/* Top Penalty Area & 6-Yard Box */}
              <rect
                x="21"
                y="1.5"
                width="58"
                height="20.5"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
              <rect
                x="35"
                y="1.5"
                width="30"
                height="7.5"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
              <path
                d="M 41 22 A 11 11 0 0 0 59 22"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />

              {/* Bottom Penalty Area & 6-Yard Box */}
              <rect
                x="21"
                y="130"
                width="58"
                height="20.5"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
              <rect
                x="35"
                y="143"
                width="30"
                height="7.5"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
              <path
                d="M 41 130 A 11 11 0 0 1 59 130"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.45"
              />
            </svg>

            {match.homeStarters.map(renderPlayerNode)}
            {match.awayStarters.map(renderPlayerNode)}
          </div>

          {/* Away Team Bottom Bar */}
          <div className="pitch-team-bar bottom">
            <div className="pitch-team-id">
              <img
                src={match.away.logoUrl}
                alt={match.away.name}
                className="pitch-team-logo"
              />
              <span className="pitch-team-name">{match.away.name}</span>
            </div>
            <div className="pitch-bar-right">
              <span className="formation-pill">{match.away.formation}</span>
              {match.awayStarters[0] && (
                <button
                  id="away-xi-walkout-btn"
                  type="button"
                  className="mini-walkout-btn"
                  onClick={() => onSelectPlayer(match.awayStarters[0], true)}
                >
                  <Play size={11} fill="currentColor" />
                  XI Intro
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
