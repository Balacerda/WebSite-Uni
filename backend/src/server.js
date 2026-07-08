import express from 'express';
import cors from 'cors';
import http from 'http';
import { config } from './config/env.js';
import { matchesRouter } from './routes/matches.js';
import { teamsRouter } from './routes/teams.js';
import { attachLiveGateway } from './ws/liveGateway.js';
import { QuotaExceededError, UpstreamUnavailableError } from './services/apiFootball.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true, season: config.season }));
app.use('/api/matches', matchesRouter);
app.use('/api/teams', teamsRouter);

app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof QuotaExceededError) {
    return res.status(429).json({ error: err.message });
  }
  if (err instanceof UpstreamUnavailableError) {
    return res.status(503).json({ error: err.message });
  }
  res.status(500).json({ error: err.message || 'Internal error' });
});

const server = http.createServer(app);
attachLiveGateway(server);

server.listen(config.port, () => {
  console.log(`World Cup backend listening on :${config.port} (season ${config.season})`);
});
