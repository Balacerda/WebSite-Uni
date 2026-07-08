import fetch from 'node-fetch';
import { config } from '../config/env.js';
import { readCache, writeCache, hasCache } from './cache.js';

export class QuotaExceededError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'QuotaExceededError';
    this.status = 429;
  }
}

// Any non-quota failure from the upstream API (account suspended, transient
// outage, etc). Kept distinct from generic bugs so routes can degrade
// gracefully instead of a raw 500, and the frontend can show
// "detail not available yet" instead of crashing.
export class UpstreamUnavailableError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'UpstreamUnavailableError';
    this.status = 503;
  }
}

let requestsToday = 0;
let dayKey = new Date().toISOString().slice(0, 10);

function checkBudget() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== dayKey) {
    dayKey = today;
    requestsToday = 0;
  }
  if (requestsToday >= config.dailyRequestBudget) {
    throw new QuotaExceededError(
      'Daily API-Football request budget reached. Cached data still works; ' +
        'uncached matches will load once the quota resets.'
    );
  }
}

async function rawGet(endpoint, params = {}) {
  checkBudget();
  const url = new URL(`${config.apiFootballBase}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }

  const res = await fetch(url, {
    headers: { 'x-apisports-key': config.apiFootballKey },
  });
  requestsToday += 1;

  if (!res.ok) {
    throw new Error(`API-Football error ${res.status}: ${await res.text()}`);
  }
  const body = await res.json();
  if (body.errors && Object.keys(body.errors).length > 0) {
    throw new UpstreamUnavailableError(`API-Football error: ${JSON.stringify(body.errors)}`);
  }
  return body.response;
}

// cache-aside: permanent disk cache keyed by endpoint+params, since this is
// all historical (2022-and-earlier) data that never changes.
async function cachedGet(cacheKey, endpoint, params) {
  const cached = readCache(cacheKey);
  if (cached) return cached;
  const data = await rawGet(endpoint, params);
  writeCache(cacheKey, data);
  return data;
}

export function isCached(cacheKey) {
  return hasCache(cacheKey);
}

export function getRemainingBudget() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== dayKey) return config.dailyRequestBudget;
  return Math.max(0, config.dailyRequestBudget - requestsToday);
}

export const apiFootball = {
  getFixtures(season = config.season) {
    return cachedGet(`fixtures_${config.worldCupLeagueId}_${season}`, '/fixtures', {
      league: config.worldCupLeagueId,
      season,
    });
  },
  getFixtureLineups(fixtureId) {
    return cachedGet(`lineups_${fixtureId}`, '/fixtures/lineups', { fixture: fixtureId });
  },
  getFixtureEvents(fixtureId) {
    return cachedGet(`events_${fixtureId}`, '/fixtures/events', { fixture: fixtureId });
  },
  getFixtureStatistics(fixtureId) {
    return cachedGet(`stats_${fixtureId}`, '/fixtures/statistics', { fixture: fixtureId });
  },
  getFixturePlayers(fixtureId) {
    return cachedGet(`players_${fixtureId}`, '/fixtures/players', { fixture: fixtureId });
  },
  getTeamSquad(teamId) {
    return cachedGet(`squad_${teamId}`, '/players/squads', { team: teamId });
  },
};
