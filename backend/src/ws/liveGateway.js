import { WebSocketServer } from 'ws';
import { subscribe, unsubscribe, restart } from '../services/replayEngine.js';

export function attachLiveGateway(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.subscribedMatches = new Set();

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const { type, matchId } = msg;
      if (!matchId) return;

      try {
        if (type === 'subscribe') {
          ws.subscribedMatches.add(matchId);
          await subscribe(matchId, ws);
        } else if (type === 'unsubscribe') {
          ws.subscribedMatches.delete(matchId);
          unsubscribe(matchId, ws);
        } else if (type === 'restart') {
          await restart(matchId, ws);
        }
      } catch (err) {
        ws.send(JSON.stringify({ type: 'error', matchId, message: err.message }));
      }
    });

    ws.on('close', () => {
      for (const matchId of ws.subscribedMatches) unsubscribe(matchId, ws);
    });
  });

  return wss;
}
