"use client";

import React from "react";
import { LeagueConfig, StandingRow } from "@/lib/types";

interface StandingsTableProps {
  league: LeagueConfig;
  rows: StandingRow[];
  loading: boolean;
}

export default function StandingsTable({
  league,
  rows,
  loading,
}: StandingsTableProps) {
  return (
    <div className="standings-wrap">
      <section className="panel-card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 18,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img
              src={league.logoUrl}
              alt={league.name}
              className="rail-league-logo"
              style={{ width: 34, height: 34 }}
            />
            <div>
              <h2 className="panel-heading" style={{ marginBottom: 2 }}>
                {league.name} Standings · {league.season}
              </h2>
              <div className="rail-subtitle">
                Live updated table · {league.country}
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="skeleton-box" style={{ height: 42 }} />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-state">Standings are temporarily unavailable.</div>
        ) : (
          <>
            <div className="standings-table-scroll">
              <table className="standings-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Club</th>
                    <th className="num">MP</th>
                    <th className="num">W</th>
                    <th className="num">D</th>
                    <th className="num">L</th>
                    <th className="num">GF</th>
                    <th className="num">GA</th>
                    <th className="num">GD</th>
                    <th className="num">PTS</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.teamId}>
                      <td>
                        <span className="rank-cell">
                          <span className={`zone-bar ${r.zone}`} />
                          {r.rank}
                        </span>
                      </td>
                      <td>
                        <div className="standings-club">
                          <img
                            src={r.logoUrl}
                            alt={r.teamName}
                            className="fixture-crest"
                          />
                          <span>{r.teamName}</span>
                        </div>
                      </td>
                      <td className="num">{r.played}</td>
                      <td className="num">{r.wins}</td>
                      <td className="num">{r.draws}</td>
                      <td className="num">{r.losses}</td>
                      <td className="num">{r.goalsFor}</td>
                      <td className="num">{r.goalsAgainst}</td>
                      <td className="num">{r.goalDiff}</td>
                      <td className="num standings-pts">{r.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="zone-legend">
              <span className="zone-legend-item">
                <span className="zone-dot" style={{ background: "var(--emerald)" }} />
                Champions League
              </span>
              <span className="zone-legend-item">
                <span className="zone-dot" style={{ background: "var(--sky)" }} />
                Europa League
              </span>
              <span className="zone-legend-item">
                <span className="zone-dot" style={{ background: "var(--amber)" }} />
                Conference League
              </span>
              <span className="zone-legend-item">
                <span className="zone-dot" style={{ background: "var(--crimson)" }} />
                Relegation Zone
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
