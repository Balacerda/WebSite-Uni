import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 4000,
  apiFootballKey: process.env.API_FOOTBALL_KEY || '',
  apiFootballBase: process.env.API_FOOTBALL_BASE || 'https://v3.football.api-sports.io',
  // World Cup league id in API-Football is fixed (1). The season is the one
  // knob that needs to change: the free plan only unlocks 2022-2024, the
  // live/current tournament (e.g. 2026) requires a paid plan. Flip this one
  // value once the plan is upgraded and the whole app follows the real,
  // currently-live tournament instead of the 2022 replay.
  worldCupLeagueId: Number(process.env.WORLDCUP_LEAGUE_ID || 1),
  season: Number(process.env.WORLDCUP_SEASON || 2022),
  // Free plan is capped at 100 requests/day. Keep a safety margin so the
  // server never gets the whole app locked out mid-demo.
  dailyRequestBudget: Number(process.env.API_FOOTBALL_DAILY_BUDGET || 90),
};
