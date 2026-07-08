export default function PlayerModal({ player, teamName, stats, onClose }) {
  if (!player) return null;
  const games = stats?.games;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <h3 style={{ marginBottom: 2 }}>{player.name}</h3>
        <p style={{ color: 'var(--text-dim)', marginTop: 0, marginBottom: 16, fontSize: 14 }}>
          {teamName}
        </p>
        <div className="modal-row">
          <span>Shirt number</span>
          <span>{player.number ?? '—'}</span>
        </div>
        <div className="modal-row">
          <span>Position</span>
          <span>{games?.position || player.pos || '—'}</span>
        </div>
        {games?.rating && (
          <div className="modal-row">
            <span>Match rating</span>
            <span>{Number(games.rating).toFixed(1)}</span>
          </div>
        )}
        {games?.minutes != null && (
          <div className="modal-row">
            <span>Minutes played</span>
            <span>{games.minutes}'</span>
          </div>
        )}
        {stats?.shots && (
          <div className="modal-row">
            <span>Shots (on target)</span>
            <span>{stats.shots.total ?? 0} ({stats.shots.on ?? 0})</span>
          </div>
        )}
        {stats?.goals && (
          <div className="modal-row">
            <span>Goals / Assists</span>
            <span>{stats.goals.total ?? 0} / {stats.goals.assists ?? 0}</span>
          </div>
        )}
        {stats?.passes && (
          <div className="modal-row">
            <span>Passes (accuracy)</span>
            <span>{stats.passes.total ?? 0} ({stats.passes.accuracy ?? '—'}%)</span>
          </div>
        )}
        {!stats && (
          <p style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 12 }}>
            Detailed per-match stats not cached for this fixture yet.
          </p>
        )}
      </div>
    </div>
  );
}
