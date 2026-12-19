"use client";

import React from "react";
import { MatchDetail } from "@/lib/types";

interface MatchStatsProps {
  match: MatchDetail;
}

export default function MatchStats({ match }: MatchStatsProps) {
  if (match.stats.length === 0) {
    return (
      <section className="panel-card">
        <h2 className="panel-heading">Match Statistics</h2>
        <div className="empty-state">
          Team telemetry and match statistics become available once the match kicks off.
        </div>
      </section>
    );
  }

  return (
    <section className="panel-card">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 18,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <img src={match.home.logoUrl} alt={match.home.name} className="fixture-crest" />
          <strong>{match.home.name}</strong>
        </div>
        <h2 className="panel-heading" style={{ marginBottom: 0 }}>
          Team Stats
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <strong>{match.away.name}</strong>
          <img src={match.away.logoUrl} alt={match.away.name} className="fixture-crest" />
        </div>
      </div>

      <div className="stats-list">
        {match.stats.map((row) => {
          const total = Math.max(row.homeNum + row.awayNum, 1);
          const homePct = Math.round((row.homeNum / total) * 100);
          const awayPct = Math.round((row.awayNum / total) * 100);
          return (
            <div key={row.key}>
              <div className="stat-row-header">
                <span className="stat-val">{row.homeValue}</span>
                <span className="stat-label">{row.label}</span>
                <span className="stat-val away">{row.awayValue}</span>
              </div>
              <div className="stat-bars">
                <div className="stat-track home">
                  <div
                    className="stat-fill"
                    style={{ width: `${homePct}%`, background: match.home.color }}
                  />
                </div>
                <div className="stat-track away">
                  <div
                    className="stat-fill"
                    style={{ width: `${awayPct}%`, background: match.away.color }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
