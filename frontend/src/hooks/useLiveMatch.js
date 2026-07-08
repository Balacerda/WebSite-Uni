import { useEffect, useRef, useState, useCallback } from 'react';

function wsUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${protocol}://${window.location.host}/ws`;
}

// Subscribes to the shared server-side replay clock for one match. Multiple
// components/tabs watching the same matchId all see the same live state,
// same as tuning into a real broadcast.
export function useLiveMatch(matchId) {
  const [state, setState] = useState({
    connected: false,
    detail: null,
    minute: 0,
    finished: false,
    score: { home: 0, away: 0 },
    shootout: null,
    possession: { holder: null, live: { home: 50, away: 50 }, final: { home: 50, away: 50 } },
    events: [],
    error: null,
  });
  const wsRef = useRef(null);

  useEffect(() => {
    if (!matchId) return undefined;
    const ws = new WebSocket(wsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'subscribe', matchId }));
      setState((s) => ({ ...s, connected: true, error: null }));
    };

    ws.onmessage = (raw) => {
      const msg = JSON.parse(raw.data);
      if (msg.matchId !== matchId) return;

      if (msg.type === 'snapshot') {
        setState((s) => ({
          ...s,
          detail: msg.detail,
          minute: msg.minute,
          finished: msg.finished,
          score: msg.score,
          shootout: msg.shootout,
          possession: msg.possession,
          events: msg.eventsSoFar,
          error: null,
        }));
      } else if (msg.type === 'tick') {
        setState((s) => ({
          ...s,
          minute: msg.minute,
          finished: msg.finished,
          score: msg.score,
          shootout: msg.shootout,
          possession: msg.possession,
          events: msg.newEvents.length ? [...s.events, ...msg.newEvents] : s.events,
        }));
      } else if (msg.type === 'error') {
        setState((s) => ({ ...s, error: msg.message }));
      }
    };

    ws.onclose = () => setState((s) => ({ ...s, connected: false }));
    ws.onerror = () => setState((s) => ({ ...s, error: 'Connection error' }));

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'unsubscribe', matchId }));
      }
      ws.close();
    };
  }, [matchId]);

  const restart = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'restart', matchId }));
    }
  }, [matchId]);

  return { ...state, restart };
}
