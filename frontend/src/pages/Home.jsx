import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMatches } from '../api.js';

function groupByRound(matches) {
  const groups = [];
  for (const m of matches) {
    const last = groups[groups.length - 1];
    if (last && last.round === m.round) last.matches.push(m);
    else groups.push({ round: m.round, matches: [m] });
  }
  return groups;
}

export default function Home() {
  const [matches, setMatches] = useState(null);
  const [budget, setBudget] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMatches()
      .then((data) => {
        setMatches(data.matches);
        setBudget(data.remainingApiBudget);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="banner error">{error}</div>;
  if (!matches) return <div className="loading">Loading matches…</div>;

  const groups = groupByRound(matches);

  return (
    <div>
      <div className="banner">
        Real 2022 FIFA World Cup fixtures (API-Football). Each match plays back its
        real events, lineups and possession as a shared <strong>live replay</strong> —
        open a match to start its clock. Matches marked with real cached detail are
        fully playable now; the rest show final score only until re-seeded.
        {budget != null && ` · API budget left today: ${budget}`}
      </div>
      {groups.map((g) => (
        <div className="stage-group" key={g.round}>
          <div className="stage-title">{g.round}</div>
          <div className="match-grid">
            {g.matches.map((m) => (
              <Link to={`/match/${m.id}`} className="match-card" key={m.id}>
                <div className="match-card-top">
                  <span className={`badge ${m.detailCached ? 'finished' : 'idle'}`}>
                    {m.detailCached ? 'Watch Replay' : 'Score Only'}
                  </span>
                  <span className="badge">{m.status}</span>
                </div>
                <div className="match-teams">
                  <div className="match-team-row">
                    <span className={`match-team-name ${m.home.winner ? 'winner' : ''}`}>
                      <img src={m.home.logo} alt="" />
                      {m.home.name}
                    </span>
                    <span className="match-score">{m.goals.home ?? '-'}</span>
                  </div>
                  <div className="match-team-row">
                    <span className={`match-team-name ${m.away.winner ? 'winner' : ''}`}>
                      <img src={m.away.logo} alt="" />
                      {m.away.name}
                    </span>
                    <span className="match-score">{m.goals.away ?? '-'}</span>
                  </div>
                </div>
                {m.penalties?.home != null && (
                  <div className="shootout-line">
                    Pens {m.penalties.home}-{m.penalties.away}
                  </div>
                )}
                <div className="match-meta">
                  {new Date(m.date).toLocaleDateString()} · {m.venue}
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
