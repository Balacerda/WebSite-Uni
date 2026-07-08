// One-off script: pre-fetch full detail (lineups, events, statistics,
// per-player ratings, squads) for the marquee 2022 World Cup matches, so the
// deployed app works fully offline-from-the-API on first run instead of
// depending on hitting the 90-req/day free-plan budget live.
//
// Run with: npm run seed
import { config } from '../src/config/env.js';
import { apiFootball, getRemainingBudget } from '../src/services/apiFootball.js';
import { listMatches, getMatchDetail } from '../src/services/matchService.js';

const MARQUEE_ROUNDS = new Set([
  'Final',
  '3rd Place Final',
  'Semi-finals',
  'Quarter-finals',
]);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log(`Seeding season ${config.season}, budget remaining: ${getRemainingBudget()}`);
  const matches = await listMatches();
  const marquee = matches.filter((m) => MARQUEE_ROUNDS.has(m.round));
  console.log(`Found ${marquee.length} marquee matches:`, marquee.map((m) => `${m.home.name} v ${m.away.name}`));

  const teamIds = new Set();

  for (const m of marquee) {
    if (getRemainingBudget() < 5) {
      console.log('Stopping early: budget nearly exhausted, resume tomorrow.');
      break;
    }
    console.log(`Fetching detail for ${m.home.name} v ${m.away.name} (${m.round})...`);
    await getMatchDetail(m.id);
    await apiFootball.getFixturePlayers(m.id);
    teamIds.add(m.home.id);
    teamIds.add(m.away.id);
    await sleep(300);
  }

  for (const teamId of teamIds) {
    if (getRemainingBudget() < 2) {
      console.log('Stopping early on squads: budget nearly exhausted, resume tomorrow.');
      break;
    }
    console.log(`Fetching squad for team ${teamId}...`);
    await apiFootball.getTeamSquad(teamId);
    await sleep(300);
  }

  console.log(`Done. Budget remaining: ${getRemainingBudget()}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
