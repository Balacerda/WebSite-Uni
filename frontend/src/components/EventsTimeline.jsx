const ICONS = {
  Goal: '⚽',
  Card: '🟨',
  subst: '🔄',
  Var: '📺',
};

function iconFor(event) {
  if (event.type === 'Card') return event.detail === 'Red Card' ? '🟥' : '🟨';
  if (event.type === 'Goal' && event.detail === 'Missed Penalty') return '❌';
  return ICONS[event.type] || '•';
}

function label(event) {
  if (event.shootout) {
    const result = event.detail === 'Missed Penalty' ? 'missed' : 'scored';
    return `Shootout: ${event.player} ${result}`;
  }
  if (event.type === 'Goal') return `Goal! ${event.player}${event.assist ? ` (assist: ${event.assist})` : ''}`;
  if (event.type === 'Card') return `${event.detail} — ${event.player}`;
  if (event.type === 'subst') return `Substitution — ${event.player}`;
  return `${event.detail} — ${event.player}`;
}

export default function EventsTimeline({ events }) {
  if (events.length === 0) {
    return <p style={{ color: 'var(--text-dim)', fontSize: 14 }}>Kick-off — no events yet.</p>;
  }
  return (
    <ul className="events-list">
      {events.map((e, i) => (
        <li className={`event-row ${e.shootout ? 'event-shootout' : ''}`} key={i}>
          <span className="event-minute">{e.shootout ? 'PENS' : `${e.minute}'`}</span>
          <span className="event-icon">{iconFor(e)}</span>
          <span>
            {label(e)} <span style={{ color: 'var(--text-dim)' }}>({e.teamName})</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
