// At most a few file requests at a time. Firing dozens at once overflows the tiny connection queue of
// `python -m http.server`, and the browser then waits many seconds before retrying (START seemed to hang).
// A real web host (GitHub Pages) handles many at once, and there a small limit only adds waiting.

import { publishedMode } from './files.js';

const MAX = publishedMode ? 16 : 4;
let active = 0;
const waiting = [];

function next() {
  if (active >= MAX || !waiting.length) return;
  const { task, resolve, reject } = waiting.shift();
  active++;
  task().then(resolve, reject).finally(() => { active--; next(); });
}

/** Run an async task when a slot is free. */
export function queued(task) {
  return new Promise((resolve, reject) => { waiting.push({ task, resolve, reject }); next(); });
}
