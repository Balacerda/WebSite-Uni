import { Router } from 'express';
import { listMatches, getMatchDetail } from '../services/matchService.js';
import { getVideoUrl } from '../data/videoLinks.js';
import { apiFootball, getRemainingBudget } from '../services/apiFootball.js';

export const matchesRouter = Router();

matchesRouter.get('/', async (req, res, next) => {
  try {
    const matches = await listMatches();
    res.json({ matches, remainingApiBudget: getRemainingBudget() });
  } catch (err) {
    next(err);
  }
});

matchesRouter.get('/:id', async (req, res, next) => {
  try {
    const detail = await getMatchDetail(req.params.id);
    if (!detail) return res.status(404).json({ error: 'Match not found' });
    res.json({ ...detail, videoUrl: getVideoUrl(Number(req.params.id)) });
  } catch (err) {
    next(err);
  }
});

// Per-player match stats (rating, shots, passes, duels, ...) for this fixture.
matchesRouter.get('/:id/players', async (req, res, next) => {
  try {
    const response = await apiFootball.getFixturePlayers(req.params.id);
    const teams = response.map((t) => ({
      team: t.team,
      players: t.players.map((p) => ({ player: p.player, stats: p.statistics[0] })),
    }));
    res.json({ teams });
  } catch (err) {
    next(err);
  }
});
