import { getMatchDetail } from './matchService.js';

const TICK_MS = 800; // real ms per tick
const MINUTE_STEP = 1; // virtual match-minutes advanced per tick

// One shared "live" clock per match, no matter how many clients are
// watching — mirrors how a real broadcast has a single running clock that
// every viewer sees the same state of, rather than each viewer replaying
// independently.
const matches = new Map();

function scoreAtMinute(events, minute) {
  let home = 0;
  let away = 0;
  for (const e of events) {
    if (e.minute > minute) break;
    if (e.shootout) continue;
    if (e.type === 'Goal' && e.detail !== 'Missed Penalty') {
      if (e.isHome) home += 1;
      else away += 1;
    }
  }
  return { home, away };
}

function shootoutScoreAtMinute(events, minute) {
  let home = 0;
  let away = 0;
  for (const e of events) {
    if (e.minute > minute) break;
    if (!e.shootout) continue;
    if (e.type === 'Goal' && e.detail !== 'Missed Penalty') {
      if (e.isHome) home += 1;
      else away += 1;
    }
  }
  return { home, away };
}

function pickPossessionHolder(finalPossession) {
  return Math.random() * 100 < finalPossession.home ? 'home' : 'away';
}

async function ensureLoaded(matchId) {
  let state = matches.get(matchId);
  if (state) return state;

  const detail = await getMatchDetail(matchId);
  if (!detail) throw new Error('Match not found');

  const eventsWithSide = detail.events.map((e) => ({ ...e, isHome: e.teamId === detail.home.id }));
  const lastEventMinute = eventsWithSide.reduce((max, e) => Math.max(max, e.minute + (e.extra || 0)), 0);
  const maxMinute = Math.max(90, lastEventMinute);

  state = {
    detail,
    eventsWithSide,
    maxMinute,
    minute: 0,
    finished: false,
    running: false,
    intervalHandle: null,
    subscribers: new Set(),
    liveAccum: { home: 0, away: 0, ticks: 0 },
    possessionHolder: pickPossessionHolder(detail.possessionFinal),
    emittedCount: 0,
  };
  matches.set(matchId, state);
  return state;
}

function currentLivePossessionPct(state) {
  const { home, away, ticks } = state.liveAccum;
  if (ticks === 0) return { home: 50, away: 50 };
  return {
    home: Math.round((home / ticks) * 100),
    away: Math.round((away / ticks) * 100),
  };
}

function hadShootout(state) {
  return state.detail.penalties?.home != null;
}

function shootoutPayload(state) {
  if (!hadShootout(state)) return null;
  return {
    live: shootoutScoreAtMinute(state.eventsWithSide, state.minute),
    final: state.detail.penalties,
  };
}

function buildSnapshot(state) {
  return {
    type: 'snapshot',
    matchId: state.detail.id,
    detail: state.detail,
    minute: state.minute,
    finished: state.finished,
    score: scoreAtMinute(state.eventsWithSide, state.minute),
    shootout: shootoutPayload(state),
    possession: {
      holder: state.finished ? null : state.possessionHolder,
      live: state.finished ? state.detail.possessionFinal : currentLivePossessionPct(state),
      final: state.detail.possessionFinal,
    },
    eventsSoFar: state.eventsWithSide.slice(0, state.emittedCount),
  };
}

function broadcast(state, message) {
  const payload = JSON.stringify(message);
  for (const ws of state.subscribers) {
    if (ws.readyState === ws.OPEN) ws.send(payload);
  }
}

function tick(matchId) {
  const state = matches.get(matchId);
  if (!state || state.finished) return;

  state.minute = Math.min(state.maxMinute, state.minute + MINUTE_STEP);
  state.possessionHolder = pickPossessionHolder(state.detail.possessionFinal);
  state.liveAccum.ticks += 1;
  if (state.possessionHolder === 'home') state.liveAccum.home += 1;
  else state.liveAccum.away += 1;

  const newEvents = [];
  while (
    state.emittedCount < state.eventsWithSide.length &&
    state.eventsWithSide[state.emittedCount].minute <= state.minute
  ) {
    newEvents.push(state.eventsWithSide[state.emittedCount]);
    state.emittedCount += 1;
  }

  state.finished = state.minute >= state.maxMinute;

  broadcast(state, {
    type: 'tick',
    matchId,
    minute: state.minute,
    finished: state.finished,
    score: scoreAtMinute(state.eventsWithSide, state.minute),
    shootout: shootoutPayload(state),
    possession: {
      holder: state.finished ? null : state.possessionHolder,
      live: state.finished ? state.detail.possessionFinal : currentLivePossessionPct(state),
      final: state.detail.possessionFinal,
    },
    newEvents,
  });

  if (state.finished) stopClock(state);
}

function startClock(state, matchId) {
  if (state.running) return;
  state.running = true;
  state.intervalHandle = setInterval(() => tick(matchId), TICK_MS);
}

function stopClock(state) {
  state.running = false;
  if (state.intervalHandle) clearInterval(state.intervalHandle);
  state.intervalHandle = null;
}

export async function subscribe(matchId, ws) {
  const state = await ensureLoaded(matchId);
  state.subscribers.add(ws);
  ws.send(JSON.stringify(buildSnapshot(state)));
  if (!state.finished) startClock(state, matchId);
  return state;
}

export function unsubscribe(matchId, ws) {
  const state = matches.get(matchId);
  if (!state) return;
  state.subscribers.delete(ws);
  if (state.subscribers.size === 0) stopClock(state);
}

export async function restart(matchId, ws) {
  const state = matches.get(matchId);
  if (!state) return subscribe(matchId, ws);
  stopClock(state);
  state.minute = 0;
  state.finished = false;
  state.emittedCount = 0;
  state.liveAccum = { home: 0, away: 0, ticks: 0 };
  state.possessionHolder = pickPossessionHolder(state.detail.possessionFinal);
  ws.send(JSON.stringify(buildSnapshot(state)));
  startClock(state, matchId);
  return state;
}
