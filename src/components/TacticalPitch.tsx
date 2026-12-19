"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";
import { MatchDetail, PlayerProfile } from "@/lib/types";

type PitchDisplayMode = "performance" | "age" | "country";

interface TacticalPitchProps {
  match: MatchDetail;
  photoCache: Record<string, string | null>;
  onSelectPlayer: (player: PlayerProfile, teamWalkout?: boolean) => void;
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

export default function TacticalPitch({
  match,
  photoCache,
  onSelectPlayer,
}: TacticalPitchProps) {
  const [mode, setMode] = useState<PitchDisplayMode>("performance");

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
