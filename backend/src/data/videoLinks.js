// Per-match video source configuration.
//
// API-Football (and every free football-data API) provides scores/stats
// only — never video, live or otherwise. Real live match video is
// broadcaster/FIFA copyrighted content and requires an actual licensing deal.
//
// To wire up video: add an entry keyed by the fixture id (see /api/matches
// for ids) pointing at an embeddable URL you have the rights to show —
// a YouTube embed URL (e.g. an official highlights video), an HLS/DASH
// manifest, or a licensed stream endpoint. Leave a match out of this map
// and the UI shows a "no live feed configured" placeholder instead.
export const videoLinks = {
  // 979139: 'https://www.youtube.com/embed/VIDEO_ID',
};

export function getVideoUrl(fixtureId) {
  return videoLinks[fixtureId] || null;
}
