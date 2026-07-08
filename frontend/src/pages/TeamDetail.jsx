import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchTeamSquad } from '../api.js';
import PlayerModal from '../components/PlayerModal.jsx';

export default function TeamDetail() {
  const { id } = useParams();
  const [squad, setSquad] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setError(null);
    setSquad(null);
    fetchTeamSquad(id)
      .then((d) => setSquad(d))
      .catch((err) => setError(err.message));
  }, [id]);

  return (
    <div>
      <Link to="/teams" className="back-link">
        ← All teams
      </Link>

      {error && (
        <div className="banner error">
          {error}. Run <code>npm run seed</code> on the backend once the
          API-Football account issue is resolved to cache this squad.
        </div>
      )}

      {!error && !squad && <div className="loading">Loading squad…</div>}

      {squad && (
        <>
          <div className="lineup-team-title" style={{ fontSize: 20, marginBottom: 16 }}>
            <img src={squad.team.logo} alt="" />
            {squad.team.name}
          </div>
          <div className="squad-grid">
            {squad.players.map((p) => (
              <div className="squad-card" key={p.id} onClick={() => setSelected(p)}>
                <img src={p.photo} alt="" />
                <div>
                  <div style={{ fontWeight: 600 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                    #{p.number ?? '—'} · {p.position} · {p.age}y
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {selected && (
        <PlayerModal
          player={selected}
          teamName={squad.team.name}
          stats={null}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
