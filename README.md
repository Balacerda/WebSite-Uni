# World Cup Live

Aula Cloud Computing

A full-stack World Cup companion app: browse every match, watch a live-ticking
scoreboard with real lineups and events, see who's currently "in possession",
and drill into player details — built on real 2022 FIFA World Cup data from
[API-Football](https://www.api-football.com/), with the app pre-wired to
follow the current tournament (e.g. 2026) the moment a paid API plan is
available.

## Why 2022 data, and what "live" means here

Two hard constraints shaped this app, and it's worth being upfront about them:

1. **Real live broadcast video doesn't exist as a public API.** Match video is
   FIFA/broadcaster-licensed content. No football data API — free or paid —
   hands you a live video feed. The app has a `VideoPanel` slot ready to embed
   one if you have rights to a stream (see `backend/src/data/videoLinks.js`);
   without one it shows a clear placeholder instead of pretending.
2. **The API-Football free plan only unlocks the 2022–2024 seasons.** The
   *current*, actually-live tournament requires a paid plan. So this app runs
   on the real, complete 2022 Qatar World Cup dataset (all 64 matches, real
   lineups, real events, real possession stats) and replays each match's
   real timeline on a shared server-side clock — goals, cards, subs land at
   their real match minute, and the score/clock tick forward exactly like a
   live broadcast would. It's labeled "live replay" everywhere in the UI so
   it's never mistaken for the original live broadcast.

   Flipping to a real, currently-live tournament once you have paid API
   access is a **one-line change**: `WORLDCUP_SEASON` in `backend/.env`.
   Nothing else in the code is season-specific.

3. **"Who has the ball right now" is a simulated timeline, not tracking data.**
   No public API (free or paid) exposes frame-by-frame ball-tracking data —
   that comes from stadium camera systems FIFA licenses to broadcasters only.
   What the app does instead: it takes the real final possession split for a
   match (e.g. Argentina 54% / France 46%, straight from API-Football) and
   runs a realistic possession-holder simulation that changes sides
   frequently (like real football) and mathematically converges to that real
   final percentage by full time. The UI labels this honestly as a live
   simulated timeline anchored to a real final stat.

## Architecture

```
backend/                       Node + Express + WebSocket
  src/config/env.js            season, API key, daily request budget
  src/services/apiFootball.js  api-sports.io client, disk-cached, quota-aware
  src/services/cache.js        permanent JSON disk cache (2022 data never changes)
  src/services/matchService.js normalizes fixtures/lineups/events/stats
  src/services/replayEngine.js shared per-match "live" clock + possession sim
  src/ws/liveGateway.js        WebSocket: subscribe/restart per match
  src/routes/matches.js        GET /api/matches, /api/matches/:id, /:id/players
  src/routes/teams.js          GET /api/teams, /api/teams/:id/squad
  src/data/videoLinks.js       per-match video embed config (empty by default)
  src/data/cache/*.json        pre-fetched real data, committed so the app
                                works out of the box without live API calls
  scripts/seed.js              pre-fetches marquee matches within the daily
                                API budget (npm run seed)

frontend/                      React + Vite
  src/pages/Home.jsx           all 64 matches grouped by stage
  src/pages/MatchDetail.jsx    video panel, live score/clock, possession,
                                events timeline, lineups, player modal
  src/pages/Teams.jsx / TeamDetail.jsx
  src/hooks/useLiveMatch.js    WebSocket client for the shared replay clock
```

Every viewer watching the same match sees the same clock/score/possession —
like a real broadcast — because the clock lives on the server (`replayEngine.js`),
not in the browser.

## Running it

**Backend**

```
cd backend
cp .env.example .env   # fill in API_FOOTBALL_KEY (api-sports.io key, not RapidAPI)
npm install
npm run seed            # optional: pre-cache more marquee matches (uses API budget)
npm run dev              # http://localhost:4000
```

**Frontend**

```
cd frontend
npm install
npm run dev              # http://localhost:5173 (proxies /api and /ws to :4000)
```

## Notes on the API-Football account

- Free plan: 100 requests/day, seasons 2022–2024 only, no video.
- The client in `src/services/apiFootball.js` caches every response to disk
  forever (historical data never changes) and enforces a configurable daily
  budget (`API_FOOTBALL_DAILY_BUDGET`, default 90) so the app can't
  accidentally burn the whole day's quota.
- If the upstream account is suspended or the quota is hit, routes return a
  503/429 with a clear message instead of crashing, and the frontend shows a
  friendly banner — matches/teams without cached detail just show basic
  score/name info until re-seeded.
