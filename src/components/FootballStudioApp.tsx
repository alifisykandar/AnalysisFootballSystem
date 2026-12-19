"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  MapPin,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
  Tv,
} from "lucide-react";
import { LEAGUE_MAP, TOP_5_LEAGUES } from "@/lib/leagues";
import {
  LeagueId,
  MatchDetail,
  MatchSummaryCard,
  PlayerProfile,
  StandingRow,
} from "@/lib/types";
import TacticalPitch from "./TacticalPitch";
import BenchPanel from "./BenchPanel";
import MatchTimeline from "./MatchTimeline";
import MatchStats from "./MatchStats";
import StandingsTable from "./StandingsTable";
import PlayerBroadcastModal from "./PlayerBroadcastModal";

interface FootballStudioAppProps {
  initialLeague: LeagueId;
  initialMatches: MatchSummaryCard[];
  initialMatchDetail: MatchDetail | null;
  initialPhotos?: Record<string, string | null>;
}

type MainTab = "timeline" | "lineups" | "stats";
type AppView = "matchday" | "standings";

function formatMatchDate(iso: string): string {
  try {
    const dt = new Date(iso);
    return dt.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function FootballStudioApp({
  initialLeague,
  initialMatches,
  initialMatchDetail,
  initialPhotos = {},
}: FootballStudioAppProps) {
  const [activeLeague, setActiveLeague] = useState<LeagueId>(initialLeague);
  const [appView, setAppView] = useState<AppView>("matchday");
  const [matches, setMatches] = useState<MatchSummaryCard[]>(initialMatches);
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    initialMatchDetail?.id || initialMatches[0]?.id || ""
  );
  const [matchDetail, setMatchDetail] = useState<MatchDetail | null>(
    initialMatchDetail
  );
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>("lineups");

  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [loadingStandings, setLoadingStandings] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  // Client-side portrait URL cache seeded with SSR batch Wikipedia photos
  const [photoCache, setPhotoCache] = useState<Record<string, string | null>>(
    initialPhotos
  );

  // Broadcast Player Modal state
  const [activePlayer, setActivePlayer] = useState<PlayerProfile | null>(null);
  const [modalAutoWalkout, setModalAutoWalkout] = useState(false);

  const leagueConfig = LEAGUE_MAP[activeLeague];

  const handlePhotoResolved = useCallback((name: string, url: string | null) => {
    setPhotoCache((prev) => {
      if (prev[name] === url) return prev;
      return { ...prev, [name]: url };
    });
  }, []);

  const loadMatchDetail = useCallback(async (league: LeagueId, eventId: string) => {
    if (!eventId) return;
    setLoadingDetail(true);
    setSelectedMatchId(eventId);
    try {
      const res = await fetch(`/api/matches/${league}/${eventId}`);
      if (res.ok) {
        const json = await res.json();
        setMatchDetail(json.match || null);
      }
    } catch {
      // keep existing UI intact
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadLeagueData = useCallback(
    async (league: LeagueId) => {
      setActiveLeague(league);
      setLoadingMatches(true);
      try {
        const res = await fetch(`/api/leagues/${league}/matches`);
        if (res.ok) {
          const json = await res.json();
          const list: MatchSummaryCard[] = json.matches || [];
          setMatches(list);
          if (list.length > 0) {
            await loadMatchDetail(league, list[0].id);
          } else {
            setMatchDetail(null);
          }
        }
      } catch {
        // graceful fallback
      } finally {
        setLoadingMatches(false);
      }
    },
    [loadMatchDetail]
  );

  // Auto-sync live matches & pre-match fixtures within the 50-min lineup release window every 60s
  useEffect(() => {
    if (!matchDetail) return;
    const kickoffMs = Date.parse(matchDetail.date);
    const minsToKickoff = Number.isNaN(kickoffMs)
      ? 999
      : (kickoffMs - Date.now()) / 60000;
    const shouldPoll =
      matchDetail.statusState === "in" ||
      (matchDetail.statusState === "pre" &&
        !matchDetail.lineupConfirmed &&
        minsToKickoff <= 50 &&
        minsToKickoff >= -20);

    if (!shouldPoll) return;
    const interval = window.setInterval(() => {
      loadMatchDetail(matchDetail.leagueId, matchDetail.id);
    }, 60000);
    return () => window.clearInterval(interval);
  }, [matchDetail, loadMatchDetail]);

  // Fetch standings whenever switching to standings view or changing league while in standings view
  useEffect(() => {
    if (appView !== "standings") return;
    let cancelled = false;
    setLoadingStandings(true);
    fetch(`/api/leagues/${activeLeague}/standings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.standings) {
          setStandings(json.standings);
        }
      })
      .catch(() => {
        if (!cancelled) setStandings([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStandings(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appView, activeLeague]);

  // Batch-resolve real Wikipedia portraits for ALL starters AND ALL bench players in one request
  useEffect(() => {
    if (!matchDetail) return;
    let cancelled = false;

    const missingNames = Array.from(
      new Set(
        [
          ...matchDetail.homeStarters,
          ...matchDetail.awayStarters,
          ...matchDetail.homeBench,
          ...matchDetail.awayBench,
        ]
          .map((p) => p.name)
          .filter((name) => !(name in photoCache))
      )
    );

    if (missingNames.length === 0) return;

    (async () => {
      try {
        const res = await fetch("/api/players/photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ names: missingNames }),
        });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (json?.photos && !cancelled) {
          setPhotoCache((prev) => ({ ...prev, ...json.photos }));
        }
      } catch {
        // non-fatal fallback
      }
    })();

    return () => {
      cancelled = true;
    };
    // Intentionally run when active match changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchDetail?.id]);

  // All players in the active match for search & walkout cycling
  const allMatchPlayers = useMemo(() => {
    if (!matchDetail) return [];
    return [
      ...matchDetail.homeStarters,
      ...matchDetail.awayStarters,
      ...matchDetail.homeBench,
      ...matchDetail.awayBench,
    ];
  }, [matchDetail]);

  const activeSquadForModal = useMemo(() => {
    if (!activePlayer || !matchDetail) return [];
    if (activePlayer.teamId === matchDetail.home.id) {
      return [...matchDetail.homeStarters, ...matchDetail.homeBench];
    }
    return [...matchDetail.awayStarters, ...matchDetail.awayBench];
  }, [activePlayer, matchDetail]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { players: [] as PlayerProfile[], fixtures: [] as MatchSummaryCard[] };

    const matchingPlayers = allMatchPlayers
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.teamName.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q) ||
          p.mainPosition.toLowerCase() === q
      )
      .slice(0, 6);

    const matchingFixtures = matches
      .filter(
        (m) =>
          m.home.name.toLowerCase().includes(q) ||
          m.away.name.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { players: matchingPlayers, fixtures: matchingFixtures };
  }, [searchQuery, allMatchPlayers, matches]);

  const openPlayerReveal = useCallback(
    (player: PlayerProfile, startWalkout = false) => {
      setModalAutoWalkout(startWalkout);
      setActivePlayer(player);
    },
    []
  );

  // Group fixtures into Live / Recent / Upcoming for clean visual hierarchy
  const liveMatches = matches.filter((m) => m.statusState === "in");
  const finishedMatches = matches.filter((m) => m.statusState === "post");
  const upcomingMatches = matches.filter((m) => m.statusState === "pre");

  const renderFixtureCard = (m: MatchSummaryCard) => (
    <button
      key={m.id}
      id={`fixture-${m.id}`}
      type="button"
      className={`fixture-card ${selectedMatchId === m.id ? "selected" : ""}`}
      onClick={() => {
        setAppView("matchday");
        loadMatchDetail(m.leagueId, m.id);
      }}
    >
      <div className="fixture-meta">
        <span>{formatMatchDate(m.date)}</span>
        <span
          className={`status-chip ${
            m.statusState === "in"
              ? "live"
              : m.featured
              ? "showcase"
              : ""
          }`}
        >
          {m.featured ? "SHOWCASE" : m.statusShort}
        </span>
      </div>
      <div className="fixture-team-row">
        <div className="fixture-team-left">
          <img src={m.home.logoUrl} alt={m.home.name} className="fixture-crest" />
          <span
            className={`fixture-team-name ${
              m.statusState === "post" && !m.home.winner && m.away.winner
                ? "muted"
                : ""
            }`}
          >
            {m.home.shortName}
          </span>
        </div>
        <span className="fixture-score">{m.home.score}</span>
      </div>
      <div className="fixture-team-row">
        <div className="fixture-team-left">
          <img src={m.away.logoUrl} alt={m.away.name} className="fixture-crest" />
          <span
            className={`fixture-team-name ${
              m.statusState === "post" && !m.away.winner && m.home.winner
                ? "muted"
                : ""
            }`}
          >
            {m.away.shortName}
          </span>
        </div>
        <span className="fixture-score">{m.away.score}</span>
      </div>
    </button>
  );

  return (
    <div className="app-shell">
      {/* Top Broadcast Navigation */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-lockup">
            <div className="brand-mark">XI</div>
            <div>
              <h1 className="brand-title">PITCHCAST</h1>
              <div className="brand-sub">Top 5 European Leagues · 2026/27</div>
            </div>
          </div>

          <nav className="league-nav" aria-label="Top 5 European Leagues">
            {TOP_5_LEAGUES.map((lg) => (
              <button
                key={lg.id}
                id={`league-tab-${lg.id}`}
                type="button"
                className={`league-tab ${activeLeague === lg.id ? "active" : ""}`}
                onClick={() => loadLeagueData(lg.id)}
              >
                <img
                  src={lg.logoUrl}
                  alt={lg.name}
                  className="league-tab-logo"
                />
                <span>{lg.name}</span>
              </button>
            ))}
          </nav>

          <div className="topbar-controls">
            <div className="view-switcher">
              <button
                id="view-matchday"
                type="button"
                className={`view-btn ${appView === "matchday" ? "active" : ""}`}
                onClick={() => setAppView("matchday")}
              >
                <Tv size={14} />
                Matches
              </button>
              <button
                id="view-standings"
                type="button"
                className={`view-btn ${appView === "standings" ? "active" : ""}`}
                onClick={() => setAppView("standings")}
              >
                <Table2 size={14} />
                Table
              </button>
            </div>

            <div className="search-box">
              <Search size={15} />
              <input
                id="global-search-input"
                type="search"
                className="search-input"
                placeholder="Search player or club..."
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
              />
              {searchOpen &&
                searchQuery.trim().length > 0 &&
                (searchResults.players.length > 0 ||
                  searchResults.fixtures.length > 0) && (
                  <div className="search-dropdown">
                    {searchResults.players.map((p) => (
                      <button
                        key={`sp-${p.teamId}-${p.id}`}
                        type="button"
                        className="search-hit"
                        onMouseDown={() => {
                          openPlayerReveal(p, false);
                          setSearchQuery("");
                          setSearchOpen(false);
                        }}
                      >
                        <div>
                          <div className="search-hit-name">{p.name}</div>
                          <div className="search-hit-meta">
                            {p.teamName} · {p.mainPosition} · {p.nationality}
                          </div>
                        </div>
                        <span className="search-hit-badge">▶ Reveal</span>
                      </button>
                    ))}
                    {searchResults.fixtures.map((m) => (
                      <button
                        key={`sf-${m.id}`}
                        type="button"
                        className="search-hit"
                        onMouseDown={() => {
                          setAppView("matchday");
                          loadMatchDetail(m.leagueId, m.id);
                          setSearchQuery("");
                          setSearchOpen(false);
                        }}
                      >
                        <div>
                          <div className="search-hit-name">
                            {m.home.shortName} vs {m.away.shortName}
                          </div>
                          <div className="search-hit-meta">{m.statusDetail}</div>
                        </div>
                        <span className="search-hit-badge">Match</span>
                      </button>
                    ))}
                  </div>
                )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {appView === "standings" ? (
        <main>
          <StandingsTable
            league={leagueConfig}
            rows={standings}
            loading={loadingStandings}
          />
        </main>
      ) : (
        <main className="workspace">
          {/* Left Fixtures Rail */}
          <aside className="fixtures-rail" aria-label="League Fixtures">
            <div className="rail-header">
              <div className="rail-title-wrap">
                <img
                  src={leagueConfig.logoUrl}
                  alt={leagueConfig.name}
                  className="rail-league-logo"
                />
                <div>
                  <div className="rail-title">{leagueConfig.name}</div>
                  <div className="rail-subtitle">
                    {matches.length} matches · Live & Matchweek
                  </div>
                </div>
              </div>
              <button
                id="refresh-matches-btn"
                type="button"
                className="refresh-btn"
                onClick={() => loadLeagueData(activeLeague)}
                title="Refresh live scores"
              >
                <RefreshCw size={15} />
              </button>
            </div>

            <div className="rail-list">
              {loadingMatches ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton-box" style={{ height: 84 }} />
                ))
              ) : matches.length === 0 ? (
                <div className="empty-state">
                  No matches found in this window for {leagueConfig.name}.
                </div>
              ) : (
                <>
                  {liveMatches.length > 0 && (
                    <>
                      <div className="rail-group-label">Live Now</div>
                      {liveMatches.map(renderFixtureCard)}
                    </>
                  )}
                  {finishedMatches.length > 0 && (
                    <>
                      <div className="rail-group-label">Recent & Featured</div>
                      {finishedMatches.map(renderFixtureCard)}
                    </>
                  )}
                  {upcomingMatches.length > 0 && (
                    <>
                      <div className="rail-group-label">Upcoming Fixtures</div>
                      {upcomingMatches.map(renderFixtureCard)}
                    </>
                  )}
                </>
              )}
            </div>
          </aside>

          {/* Right Match Center */}
          <div className="match-center">
            {loadingDetail && !matchDetail ? (
              <div className="skeleton-box" style={{ height: 680 }} />
            ) : !matchDetail ? (
              <div className="panel-card empty-state">
                Select a fixture from the left panel to inspect lineups and broadcast
                player profiles.
              </div>
            ) : (
              <>
                {/* Broadcast Match Scoreboard Header */}
                <section className="match-scoreboard">
                  <div
                    className="scoreboard-accent-bar"
                    style={{
                      background: `linear-gradient(90deg, ${matchDetail.home.color} 0%, ${matchDetail.home.color} 49%, ${matchDetail.away.color} 51%, ${matchDetail.away.color} 100%)`,
                    }}
                  />
                  <div className="scoreboard-body">
                    <div className="scoreboard-top">
                      <div className="scoreboard-league-meta">
                        <span>{matchDetail.leagueName}</span>
                        <span>•</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Calendar size={13} />
                          {formatMatchDate(matchDetail.date)}
                        </span>
                        {matchDetail.venue && (
                          <>
                            <span>•</span>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <MapPin size={13} />
                              {matchDetail.venue}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="scoreboard-actions">
                        {matchDetail.homeStarters[0] && (
                          <button
                            id="play-home-broadcast-intro"
                            type="button"
                            className="broadcast-cta-btn"
                            onClick={() =>
                              openPlayerReveal(matchDetail.homeStarters[0], true)
                            }
                          >
                            <Play size={14} fill="currentColor" />
                            Play {matchDetail.home.shortName} XI Intro
                          </button>
                        )}
                        {matchDetail.awayStarters[0] && (
                          <button
                            id="play-away-broadcast-intro"
                            type="button"
                            className="broadcast-cta-secondary"
                            onClick={() =>
                              openPlayerReveal(matchDetail.awayStarters[0], true)
                            }
                          >
                            <Play size={13} fill="currentColor" />
                            {matchDetail.away.shortName} XI Intro
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="scoreboard-teams">
                      <div className="scoreboard-side home">
                        <img
                          src={matchDetail.home.logoUrl}
                          alt={matchDetail.home.name}
                          className="scoreboard-crest"
                        />
                        <div>
                          <div className="scoreboard-club-name">
                            {matchDetail.home.name}
                          </div>
                          <div className="scoreboard-formation">
                            Formation {matchDetail.home.formation}
                          </div>
                        </div>
                      </div>

                      <div className="scoreboard-center">
                        <div className="scoreboard-scoreline">
                          {matchDetail.statusState === "pre"
                            ? "VS"
                            : `${matchDetail.home.score} - ${matchDetail.away.score}`}
                        </div>
                        <div className="scoreboard-status">
                          {matchDetail.statusDetail}
                        </div>
                      </div>

                      <div className="scoreboard-side away">
                        <div>
                          <div className="scoreboard-club-name">
                            {matchDetail.away.name}
                          </div>
                          <div className="scoreboard-formation">
                            Formation {matchDetail.away.formation}
                          </div>
                        </div>
                        <img
                          src={matchDetail.away.logoUrl}
                          alt={matchDetail.away.name}
                          className="scoreboard-crest"
                        />
                      </div>
                    </div>

                    <div className="scoreboard-hint">
                      <span className="hint-callout">
                        <Sparkles size={14} />
                        Click any player on the pitch or bench to trigger the 2026/27
                        broadcast reveal animation & full scouting bio
                      </span>
                      {loadingDetail && <span>Updating match data...</span>}
                    </div>
                  </div>

                  {/* TIMELINE | LINEUPS | STATS Tabs */}
                  <div className="match-tabs" role="tablist" aria-label="Match sections">
                    <button
                      id="tab-timeline"
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "timeline"}
                      className={`match-tab-btn ${activeTab === "timeline" ? "active" : ""}`}
                      onClick={() => setActiveTab("timeline")}
                    >
                      Timeline
                    </button>
                    <button
                      id="tab-lineups"
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "lineups"}
                      className={`match-tab-btn ${activeTab === "lineups" ? "active" : ""}`}
                      onClick={() => setActiveTab("lineups")}
                    >
                      Lineups
                    </button>
                    <button
                      id="tab-stats"
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "stats"}
                      className={`match-tab-btn ${activeTab === "stats" ? "active" : ""}`}
                      onClick={() => setActiveTab("stats")}
                    >
                      Stats
                    </button>
                  </div>
                </section>

                {/* Active Tab Content */}
                {activeTab === "lineups" && (
                  <div className="lineups-wrapper">
                    <TacticalPitch
                      match={matchDetail}
                      photoCache={photoCache}
                      onSelectPlayer={(p, walkout) => openPlayerReveal(p, !!walkout)}
                      onRefreshMatch={() =>
                        loadMatchDetail(matchDetail.leagueId, matchDetail.id)
                      }
                      refreshing={loadingDetail}
                    />
                    <BenchPanel
                      match={matchDetail}
                      photoCache={photoCache}
                      onSelectPlayer={(p) => openPlayerReveal(p, false)}
                    />
                  </div>
                )}

                {activeTab === "timeline" && (
                  <MatchTimeline
                    match={matchDetail}
                    onSelectPlayer={(p) => openPlayerReveal(p, false)}
                  />
                )}

                {activeTab === "stats" && <MatchStats match={matchDetail} />}
              </>
            )}
          </div>
        </main>
      )}

      {/* 2026/27 Animated Broadcast Player Showcase Modal */}
      {activePlayer && (
        <PlayerBroadcastModal
          player={activePlayer}
          squadList={activeSquadForModal}
          initialAutoWalkout={modalAutoWalkout}
          photoCache={photoCache}
          onPhotoResolved={handlePhotoResolved}
          onSelectPlayer={(next) => setActivePlayer(next)}
          onClose={() => {
            setActivePlayer(null);
            setModalAutoWalkout(false);
          }}
        />
      )}
    </div>
  );
}
