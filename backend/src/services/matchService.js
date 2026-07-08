import { apiFootball, isCached } from './apiFootball.js';
import { config } from '../config/env.js';

function stagePriority(round) {
  const order = [
    'Final',
    '3rd Place Final',
    'Semi-finals',
    'Quarter-finals',
    'Round of 16',
    'Group Stage - 8',
    'Group Stage - 7',
    'Group Stage - 6',
    'Group Stage - 5',
    'Group Stage - 4',
    'Group Stage - 3',
    'Group Stage - 2',
    'Group Stage - 1',
  ];
  const idx = order.indexOf(round);
  return idx === -1 ? order.length : idx;
}

function normalizeFixture(f) {
  return {
    id: f.fixture.id,
    date: f.fixture.date,
    venue: f.fixture.venue?.name || null,
    round: f.league.round,
    status: f.fixture.status.short, // e.g. FT, NS
    statusLong: f.fixture.status.long,
    home: { id: f.teams.home.id, name: f.teams.home.name, logo: f.teams.home.logo, winner: f.teams.home.winner },
    away: { id: f.teams.away.id, name: f.teams.away.name, logo: f.teams.away.logo, winner: f.teams.away.winner },
    goals: f.goals,
    penalties: f.score.penalty,
  };
}

export async function listMatches() {
  const fixtures = await apiFootball.getFixtures(config.season);
  return fixtures
    .map(normalizeFixture)
    .sort((a, b) => stagePriority(a.round) - stagePriority(b.round) || new Date(a.date) - new Date(b.date))
    .map((m) => ({ ...m, detailCached: isCached(`lineups_${m.id}`) }));
}

function extractPossession(statsResponse, homeTeamId, awayTeamId) {
  const find = (teamId) => {
    const teamStats = statsResponse.find((t) => t.team.id === teamId);
    const stat = teamStats?.statistics.find((s) => s.type === 'Ball Possession');
    return stat?.value ? Number(String(stat.value).replace('%', '')) : null;
  };
  const home = find(homeTeamId);
  const away = find(awayTeamId);
  if (home != null && away != null) return { home, away };
  if (home != null) return { home, away: 100 - home };
  if (away != null) return { home: 100 - away, away };
  return { home: 50, away: 50 };
}

function extractStats(statsResponse, teamId) {
  const teamStats = statsResponse.find((t) => t.team.id === teamId);
  if (!teamStats) return [];
  return teamStats.statistics.filter((s) => s.value !== null);
}

export async function getMatchDetail(fixtureId) {
  const fixtures = await apiFootball.getFixtures(config.season);
  const raw = fixtures.find((f) => f.fixture.id === Number(fixtureId));
  if (!raw) return null;
  const fixture = normalizeFixture(raw);

  const [lineups, events, statistics] = await Promise.all([
    apiFootball.getFixtureLineups(fixtureId),
    apiFootball.getFixtureEvents(fixtureId),
    apiFootball.getFixtureStatistics(fixtureId),
  ]);

  const possession = extractPossession(statistics, fixture.home.id, fixture.away.id);

  return {
    ...fixture,
    possessionFinal: possession,
    lineups: lineups.map((l) => ({
      team: l.team,
      coach: l.coach,
      formation: l.formation,
      startXI: l.startXI.map((p) => p.player),
      substitutes: l.substitutes.map((p) => p.player),
    })),
    events: events
      .map((e) => ({
        minute: e.time.elapsed,
        extra: e.time.extra,
        teamId: e.team.id,
        teamName: e.team.name,
        player: e.player.name,
        assist: e.assist?.name || null,
        type: e.type,
        detail: e.detail,
        // API-Football tags shootout kicks via this comment; they must not
        // be counted toward the match score (fixture.penalties holds the
        // real shootout result instead).
        shootout: e.comments === 'Penalty Shootout',
      }))
      .sort((a, b) => a.minute - b.minute || (a.extra || 0) - (b.extra || 0)),
    statistics: {
      home: extractStats(statistics, fixture.home.id),
      away: extractStats(statistics, fixture.away.id),
    },
  };
}
