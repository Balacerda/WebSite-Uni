export async function fetchMatches() {
  const res = await fetch('/api/matches');
  if (!res.ok) throw new Error('Failed to load matches');
  return res.json();
}

export async function fetchMatchDetail(id) {
  const res = await fetch(`/api/matches/${id}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || 'Failed to load match detail');
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function fetchMatchPlayers(id) {
  const res = await fetch(`/api/matches/${id}/players`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || 'Failed to load player stats');
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function fetchTeams() {
  const res = await fetch('/api/teams');
  if (!res.ok) throw new Error('Failed to load teams');
  return res.json();
}

export async function fetchTeamSquad(id) {
  const res = await fetch(`/api/teams/${id}/squad`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || 'Failed to load squad');
    err.status = res.status;
    throw err;
  }
  return res.json();
}
