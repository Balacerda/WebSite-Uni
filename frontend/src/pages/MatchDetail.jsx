import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLiveMatch } from '../hooks/useLiveMatch.js';
import { fetchMatchDetail, fetchMatchPlayers } from '../api.js';
import VideoPanel from '../components/VideoPanel.jsx';
import PossessionMeter from '../components/PossessionMeter.jsx';
import EventsTimeline from '../components/EventsTimeline.jsx';
import Lineup from '../components/Lineup.jsx';
import PlayerModal from '../components/PlayerModal.jsx';

function clockLabel(minute, finished) {
  if (finished) return 'FT';
  if (minute > 90) return `90+${Math.round(minute - 90)}'`;
  return `${Math.round(minute)}'`;
}

export default function MatchDetail() {
  const { id } = useParams();
  const matchId = Number(id);
  const live = useLiveMatch(matchId);

  const [videoUrl, setVideoUrl] = useState(null);
  const [restError, setRestError] = useState(null);
  const [playerStatsById, setPlayerStatsById] = useState({});
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setRestError(null);
    fetchMatchDetail(matchId)
      .then((d) => setVideoUrl(d.videoUrl))
      .catch((err) => setRestError(err.message));

    fetchMatchPlayers(matchId)
      .then((d) => {
        const map = {};
        for (const t of d.teams) {
          for (const p of t.players) map[p.player.id] = p.stats;
        }
        setPlayerStatsById(map);
      })
      .catch(() => setPlayerStatsById({}));
  }, [matchId]);

  if (restError) {
    return (
      <div>
        <Link to="/" className="back-link">
          ← All matches
        </Link>
        <div className="banner error">
          {restError}. This usually means detail data for this match hasn't been
          cached yet — run <code>npm run seed</code> on the backend once the
          API-Football account issue is resolved, or pick another match.
        </div>
      </div>
    );
  }

  if (!live.detail) {
    return (
      <div>
        <Link to="/" className="back-link">
          ← All matches
        </Link>
        <div className="loading">Connecting to live replay…</div>
      </div>
    );
  }

  const { detail } = live;

  return (
    <div>
      <Link to="/" className="back-link">
        ← All matches
      </Link>

      {live.error && <div className="banner error">{live.error}</div>}

      <div className="match-header">
        <div className="match-header-teams">
          <div className="match-header-team">
            <img src={detail.home.logo} alt="" />
            {detail.home.name}
          </div>
          <div className="match-header-score">
            {live.score.home} - {live.score.away}
          </div>
          <div className="match-header-team">
            <img src={detail.away.logo} alt="" />
            {detail.away.name}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="match-clock">
            {live.finished ? (
              <span className="badge finished">FT</span>
            ) : (
              <span className="badge live">{clockLabel(live.minute, live.finished)}</span>
            )}
          </div>
          {live.shootout && (live.shootout.live.home > 0 || live.shootout.live.away > 0) && (
            <div className="shootout-line">
              Penalties: {live.shootout.live.home}-{live.shootout.live.away}
              {live.finished && ` (Final ${live.shootout.final.home}-${live.shootout.final.away})`}
            </div>
          )}
          {live.finished && (
            <button className="badge" style={{ marginTop: 6 }} onClick={live.restart}>
              ↻ Rewatch replay
            </button>
          )}
        </div>
      </div>

      <VideoPanel videoUrl={videoUrl} />

      <PossessionMeter
        possession={live.possession}
        homeName={detail.home.name}
        awayName={detail.away.name}
        finished={live.finished}
      />

      <div className="two-col">
        <div className="panel">
          <h3>Match Events</h3>
          <EventsTimeline events={live.events} />
        </div>
        <div className="panel">
          <h3>Lineups</h3>
          <Lineup
            lineups={detail.lineups}
            playerStatsById={playerStatsById}
            onSelectPlayer={(player, teamName, stats) => setSelected({ player, teamName, stats })}
          />
        </div>
      </div>

      {selected && (
        <PlayerModal
          player={selected.player}
          teamName={selected.teamName}
          stats={selected.stats}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
