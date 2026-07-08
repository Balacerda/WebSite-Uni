import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchTeams } from '../api.js';

export default function Teams() {
  const [teams, setTeams] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTeams()
      .then((d) => setTeams(d.teams))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="banner error">{error}</div>;
  if (!teams) return <div className="loading">Loading teams…</div>;

  return (
    <div>
      <div className="banner">
        All 32 nations from the 2022 World Cup. Squads shown load from
        API-Football on demand and are cached permanently once fetched.
      </div>
      <div className="team-grid">
        {teams.map((t) => (
          <Link to={`/teams/${t.id}`} className="team-card" key={t.id}>
            <img src={t.logo} alt="" />
            <span>{t.name}</span>
            {!t.squadCached && <span className="badge idle">squad not cached</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
