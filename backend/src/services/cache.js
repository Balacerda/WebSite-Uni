import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '..', 'data', 'cache');

fs.mkdirSync(CACHE_DIR, { recursive: true });

function keyToFile(key) {
  const safe = key.replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(CACHE_DIR, `${safe}.json`);
}

// Historical World Cup data (2022 and earlier) never changes, so once we've
// paid the API-Football request budget for a resource we keep it on disk
// forever. This is what lets a 90-req/day free plan serve unlimited replays.
export function readCache(key) {
  const file = keyToFile(key);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch {
    return null;
  }
}

export function writeCache(key, data) {
  fs.writeFileSync(keyToFile(key), JSON.stringify(data));
}

export function hasCache(key) {
  return fs.existsSync(keyToFile(key));
}
