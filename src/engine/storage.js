// Save data. localStorage can throw (private mode, blocked site data), so every access is wrapped
// and we fall back to a plain in-memory object. The game never crashes because of storage.

const PREFIX = 'office-game:';
const memory = {};

export function loadValue(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw !== null) return JSON.parse(raw);
  } catch (_) { /* fall through to memory */ }
  return key in memory ? memory[key] : fallback;
}

export function saveValue(key, value) {
  memory[key] = value;   // always keep a copy, so reads work even if localStorage is dead
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (_) { /* in-memory copy is enough for this session */ }
}
