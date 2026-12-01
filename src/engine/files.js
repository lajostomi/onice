// Which optional files are worth asking for. The sprite and sound loaders look for several versions of
// each file (a hand-drawn PNG, an SVG, a recorded sound). Online, each missing one is a wasted request,
// so there they ask only for files in the list that tools/make-sw.mjs writes.
// On localhost everything is still tried, so a newly dropped-in file shows up without running the tool.
// Add ?sw to test the published behaviour locally.

import { ASSET_FILES } from '../data/asset-files.js';

const known = new Set(ASSET_FILES);
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
/** True online, and on localhost with ?sw: behave like the published site. */
export const publishedMode = !local || new URLSearchParams(location.search).has('sw');
const tryEverything = !publishedMode;

/** True if the file at this relative URL (./assets/...) may exist. */
export function mayExist(url) {
  return tryEverything || known.has(url);
}
