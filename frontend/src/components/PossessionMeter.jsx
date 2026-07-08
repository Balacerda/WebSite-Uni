export default function PossessionMeter({ possession, homeName, awayName, finished }) {
  const { holder, live, final } = possession;
  const pct = finished ? final : live;

  return (
    <div className="possession-block">
      <div className="possession-title">
        <span>Ball Possession</span>
        <span title="Final % is API-Football's recorded stat for this match. Moment-to-moment holder is a realistic simulated timeline (no public API exposes frame-level ball-tracking data), converging to that real final split.">
          {finished ? 'Final' : 'Live (simulated timeline, real final %)'}
        </span>
      </div>
      {!finished && holder && (
        <div className="possession-holder">
          <span className="possession-ball">⚽</span>
          {holder === 'home' ? homeName : awayName} currently in possession
        </div>
      )}
      <div className="possession-bar">
        <div className="possession-bar-home" style={{ width: `${pct.home}%` }}>
          {pct.home}%
        </div>
        <div className="possession-bar-away" style={{ width: `${pct.away}%` }}>
          {pct.away}%
        </div>
      </div>
    </div>
  );
}
