"use client";

import React from "react";
import { ArrowUp, Play } from "lucide-react";
import { MatchDetail, PlayerProfile } from "@/lib/types";

interface BenchPanelProps {
  match: MatchDetail;
  photoCache: Record<string, string | null>;
  onSelectPlayer: (player: PlayerProfile) => void;
}

function ratingClass(rating: number | null): string {
  if (rating === null) return "rating-neutral";
  if (rating >= 7.0) return "rating-high";
  if (rating >= 5.5) return "rating-mid";
  return "rating-low";
}

export default function BenchPanel({
  match,
  photoCache,
  onSelectPlayer,
}: BenchPanelProps) {
  const renderRow = (player: PlayerProfile, side: "home" | "away") => {
    const resolvedPhoto = photoCache[player.name] ?? player.photoUrl;
    return (
      <button
        key={`${side}-${player.id}-${player.jersey}`}
        id={`bench-player-${player.id}`}
        type="button"
        className={`bench-row ${side}`}
        onClick={() => onSelectPlayer(player)}
      >
        <div className="bench-avatar-col">
          <div className="bench-avatar" style={{ borderColor: player.teamColor }}>
            {resolvedPhoto ? (
              <img
                src={resolvedPhoto}
                alt={player.name}
                className="player-avatar-img"
                loading="lazy"
              />
            ) : (
              <div
                className="player-avatar-fallback"
                style={{ background: player.teamColor, fontSize: "15px" }}
              >
                {player.jersey || player.mainPosition}
              </div>
            )}
          </div>
          {player.rating !== null && (
            <span className={`bench-rating-chip ${ratingClass(player.rating)}`}>
              {player.rating.toFixed(1)}
            </span>
          )}
        </div>

        <div className="bench-info">
          <div className="bench-name">{player.name}</div>
          <div className="bench-sub-meta">
            {player.subbedIn ? (
              <>
                <span className="sub-in-tag">
                  <ArrowUp size={12} />
                  {player.subbedInMinute || "Sub"}
                </span>
                {player.goals > 0 && <span>⚽ {player.goals}</span>}
                {player.yellowCard && <span>🟨</span>}
              </>
            ) : (
              <span>
                {player.mainPositionName}
                {player.jersey ? ` #${player.jersey}` : ""}
              </span>
            )}
          </div>
        </div>

        <span className="bench-reveal-cue">
          <Play size={11} style={{ display: "inline", marginRight: 3 }} />
          Reveal
        </span>
      </button>
    );
  };

  return (
    <section className="bench-card" aria-label="Substitutes and Managers">
      <div className="bench-header">
        <img src={match.home.logoUrl} alt={match.home.name} className="fixture-crest" />
        <h2 className="bench-title">Bench</h2>
        <img src={match.away.logoUrl} alt={match.away.name} className="fixture-crest" />
      </div>

      <div className="bench-grid">
        <div className="bench-col">
          {match.homeBench.length > 0 ? (
            match.homeBench.map((p) => renderRow(p, "home"))
          ) : (
            <div className="empty-state">No substitutes listed</div>
          )}
        </div>
        <div className="bench-col">
          {match.awayBench.length > 0 ? (
            match.awayBench.map((p) => renderRow(p, "away"))
          ) : (
            <div className="empty-state">No substitutes listed</div>
          )}
        </div>
      </div>

      <div className="managers-bar">
        <div className="manager-block">
          <div className="manager-name">{match.home.manager}</div>
          <div className="manager-role">Manager · {match.home.name}</div>
        </div>
        <div className="manager-block away">
          <div className="manager-name">{match.away.manager}</div>
          <div className="manager-role">{match.away.name} · Manager</div>
        </div>
      </div>
    </section>
  );
}
