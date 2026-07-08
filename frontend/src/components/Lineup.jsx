export default function Lineup({ lineups, playerStatsById, onSelectPlayer }) {
  if (!lineups || lineups.length === 0) {
    return <p style={{ color: 'var(--text-dim)', fontSize: 14 }}>Lineups not available.</p>;
  }

  return (
    <>
      {lineups.map((l) => (
        <div className="lineup-team" key={l.team.id}>
          <div className="lineup-team-title">
            <img src={l.team.logo} alt="" />
            {l.team.name} <span className="formation">({l.formation}) · {l.coach?.name}</span>
          </div>
          <div>
            {l.startXI.map((p) => (
              <span
                className="player-chip"
                key={p.id}
                onClick={() => onSelectPlayer(p, l.team.name, playerStatsById?.[p.id])}
              >
                <span className="player-number">{p.number}</span>
                {p.name}
              </span>
            ))}
          </div>
          <div className="subs-title">Substitutes</div>
          <div>
            {l.substitutes.map((p) => (
              <span
                className="player-chip"
                key={p.id}
                onClick={() => onSelectPlayer(p, l.team.name, playerStatsById?.[p.id])}
              >
                <span className="player-number">{p.number}</span>
                {p.name}
              </span>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
