import { Router } from 'express';
import { apiFootball, isCached } from '../services/apiFootball.js';
import { listMatches } from '../services/matchService.js';

export const teamsRouter = Router();

teamsRouter.get('/', async (req, res, next) => {
  try {
    const matches = await listMatches();
    const teamsById = new Map();
    for (const m of matches) {
      teamsById.set(m.home.id, m.home);
      teamsById.set(m.away.id, m.away);
    }
    const teams = [...teamsById.values()]
      .map((t) => ({ id: t.id, name: t.name, logo: t.logo, squadCached: isCached(`squad_${t.id}`) }))
      .sort((a, b) => a.name.localeCompare(b.name));
    res.json({ teams });
  } catch (err) {
    next(err);
  }
});

teamsRouter.get('/:id/squad', async (req, res, next) => {
  try {
    const response = await apiFootball.getTeamSquad(req.params.id);
    const squad = response[0] || null;
    if (!squad) return res.status(404).json({ error: 'Squad not found' });
    res.json({ team: squad.team, players: squad.players });
  } catch (err) {
    next(err);
  }
});
