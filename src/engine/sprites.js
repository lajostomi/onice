// Sprite loader. For every name like "ui/coffee_full" it tries assets/sprites/ui/coffee_full.png first
// (the human's hand-drawn 2× version) and falls back to coffee_full.svg (Claude's placeholder).
// Either way the result is pre-rendered to a canvas at 2× the logical size, so drawing is cheap and
// sharp on retina iPads. Sizes and anchors come from data/sprite-specs.js, never from the file.
// With an art style active, the same two files are looked for in its folder first (engine/theme.js).

import { SPRITE_SPECS } from '../data/sprite-specs.js';
import { queued } from './load-queue.js';
import { mayExist } from './files.js';
import { theme } from './theme.js';

const BASE = './assets/sprites/';
const RENDER_SCALE = 2;
const cache = new Map();     // name -> { canvas, w, h, anchor, source: 'png'|'svg'|'missing' }
const pending = new Map();   // name -> promise, so a sprite is never requested twice

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('failed ' + url));
    img.src = url;
  });
}

// Ordered-dither pattern: spreads the lost shades as the regular speckle old consoles had.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// Pixel styles: shrink the picture to the size of the chunky pixels, then give it hard edges and fewer
// shades. Works on anything, including photos, which keep their proportions inside the sprite's box.
function pixelate(img, w, h, anchor) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w / theme.pixel));
  canvas.height = Math.max(1, Math.round(h / theme.pixel));
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const fit = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  const dw = img.naturalWidth * fit, dh = img.naturalHeight * fit;
  const dx = anchor === 'top-left' ? 0 : (canvas.width - dw) / 2;
  const dy = anchor === 'bottom-center' ? canvas.height - dh : anchor === 'center' ? (canvas.height - dh) / 2 : 0;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, dx, dy, dw, dh);
  const data = c.getImageData(0, 0, canvas.width, canvas.height);
  const p = data.data, step = theme.colourSteps > 1 ? 255 / (theme.colourSteps - 1) : 0;
  for (let i = 0; i < p.length; i += 4) {
    const a = p[i + 3];
    p[i + 3] = a < 56 ? 0 : a < 190 ? 128 : 255;          // solid, see-through or gone: no soft edges
    if (!p[i + 3]) continue;
    const grey = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
    const x = (i / 4) % canvas.width, y = Math.floor(i / 4 / canvas.width);
    const dither = (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.47) * step * 0.5;
    for (let k = 0; k < 3; k++) {
      let v = grey + (p[i + k] - grey) * theme.saturation;
      if (step) v = Math.round((v + dither) / step) * step;
      p[i + k] = v;                                        // the array clamps to 0..255 itself
    }
  }
  c.putImageData(data, 0, 0);
  return canvas;
}

function rasterise(img, w, h, anchor) {
  if (theme.pixel) return pixelate(img, w, h, anchor);
  const canvas = document.createElement('canvas');
  canvas.width = w * RENDER_SCALE;
  canvas.height = h * RENDER_SCALE;
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// A loud magenta box so a missing sprite is impossible to overlook.
function placeholder(name, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w * RENDER_SCALE;
  canvas.height = h * RENDER_SCALE;
  const c = canvas.getContext('2d');
  c.scale(RENDER_SCALE, RENDER_SCALE);
  c.fillStyle = '#FF00FF'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#1A1A1A'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
  return canvas;
}

function loadOne(name) {
  if (cache.has(name)) return Promise.resolve();
  if (!pending.has(name)) pending.set(name, fetchSprite(name).finally(() => pending.delete(name)));
  return pending.get(name);
}

async function fetchSprite(name) {
  const spec = SPRITE_SPECS[name];
  if (!spec) { console.warn('[sprites] no spec for', name, '- add it to data/sprite-specs.js'); return; }
  let canvas = null, source = 'missing';
  // An art style (?art=name) is searched first; whatever it doesn't have comes from the originals.
  for (const base of theme.folder ? [theme.folder, BASE] : [BASE]) {
    for (const ext of ['png', 'svg']) {
      const url = `${base}${name}.${ext}`;
      if (!mayExist(url)) continue;
      try {
        canvas = rasterise(await queued(() => loadImage(url)), spec.w, spec.h, spec.anchor);
        source = ext;
        break;
      } catch (_) { /* try the next format */ }
    }
    if (canvas) break;
  }
  if (!canvas) { console.warn('[sprites] missing', name); canvas = placeholder(name, spec.w, spec.h); }
  cache.set(name, { canvas, ...spec, source });
}

/** Load a list of sprite names. Safe to call many times; already-loaded names are skipped. */
export function loadSprites(names) {
  return Promise.all(names.map(loadOne));
}

export function hasSprite(name) { return cache.has(name); }
export function spriteInfo(name) { return cache.get(name); }

/**
 * Draw a sprite so its ANCHOR sits at (x, y).
 * opts: scale, scaleX, scaleY (squash & stretch), rot (radians), alpha, flipX
 */
export function drawSprite(g, name, x, y, opts = {}) {
  const s = cache.get(name);
  if (!s) return;
  const sx = (opts.scaleX ?? opts.scale ?? 1) * (opts.flipX ? -1 : 1);
  const sy = opts.scaleY ?? opts.scale ?? 1;
  // Anchor offset inside the sprite, in logical px.
  let ax = s.w / 2, ay = s.h / 2;
  if (s.anchor === 'top-left') { ax = 0; ay = 0; }
  else if (s.anchor === 'bottom-center') { ax = s.w / 2; ay = s.h; }
  else if (s.anchor === 'top-center') { ax = s.w / 2; ay = 0; }

  g.save();
  if (opts.alpha !== undefined) g.globalAlpha *= opts.alpha;
  g.translate(x, y);
  if (opts.rot) g.rotate(opts.rot);
  g.scale(sx, sy);
  g.drawImage(s.canvas, -ax, -ay, s.w, s.h);
  g.restore();
}
