"use client";

import React from "react";
import { MatchDetail, PlayerProfile } from "@/lib/types";

interface MatchTimelineProps {
  match: MatchDetail;
  onSelectPlayer: (player: PlayerProfile) => void;
}

const EVENT_ICON: Record<string, string> = {
  goal: "⚽",
  penalty: "⚽ (P)",
  own_goal: "⚽ (OG)",
  yellow: "🟨",
  red: "🟥",
  sub: "🔄",
  var: "📺",
  info: "•",
};

export default function MatchTimeline({ match, onSelectPlayer }: MatchTimelineProps) {
  const allPlayers = [
    ...match.homeStarters,
    ...match.awayStarters,
    ...match.homeBench,
    ...match.awayBench,
  ];

  const findPlayer = (playerId?: string, playerName?: string) => {
    if (playerId) {
      const byId = allPlayers.find((p) => p.id === playerId);
      if (byId) return byId;
    }
    if (playerName) {
      const lower = playerName.toLowerCase();
      return allPlayers.find((p) => p.name.toLowerCase() === lower);
    }
    return undefined;
  };

  if (match.timeline.length === 0) {
    return (
      <section className="panel-card">
        <h2 className="panel-heading">Match Timeline</h2>
        <div className="empty-state">
          Match events will appear here live once kickoff begins. You can still inspect the
          projected lineups and click any player for their broadcast reveal.
        </div>
      </section>
    );
  }

  return (
    <section className="panel-card">
      <h2 className="panel-heading">Match Timeline</h2>
      <div className="timeline-list">
        {match.timeline.map((ev) => {
          const matchedPlayer = findPlayer(ev.playerId, ev.playerName);
          const card = (
            <div
              className={`timeline-card ${ev.side} ${matchedPlayer ? "clickable" : ""}`}
              onClick={() => matchedPlayer && onSelectPlayer(matchedPlayer)}
            >
              <div className="timeline-card-title">
                <span>{EVENT_ICON[ev.type] || "•"}</span>
                <span>{ev.title}</span>
              </div>
              <div className="timeline-card-detail">{ev.detail}</div>
            </div>
          );

          return (
            <div key={ev.id} className="timeline-row">
              <div>{ev.side === "home" ? card : null}</div>
              <div className="timeline-minute">{ev.minute}</div>
              <div>{ev.side !== "home" ? card : null}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
