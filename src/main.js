// Boot: sizes the canvas, wires input, loads assets, runs the loop, and hands everything to the current screen.

import { createInput, LOGICAL_W, LOGICAL_H } from './engine/input.js';
import { startLoop } from './engine/loop.js';
import { loadSprites } from './engine/sprites.js';
import { loadFonts } from './engine/text.js';
import { sound } from './engine/sound.js';
import { SPRITE_SPECS } from './data/sprite-specs.js';
import { createTitle } from './screens/title.js';
import { createStyleSheet } from './screens/style-sheet.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');

// ---- Canvas scaling: fit 1024×768 into the window, centred, letterboxed ----
function resize() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min(vw / LOGICAL_W, vh / LOGICAL_H);
  const cssW = LOGICAL_W * scale;
  const cssH = LOGICAL_H * scale;
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.style.left = (vw - cssW) / 2 + 'px';
  canvas.style.top = (vh - cssH) / 2 + 'px';

  // Sharp rendering on retina screens, capped at 2× to keep the iPad fast.
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  // From now on we draw in logical units; this transform does the rest.
  g.setTransform(canvas.width / LOGICAL_W, 0, 0, canvas.height / LOGICAL_H, 0, 0);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resize();

// ---- Screen manager (tiny for now; grows in step 3) ----
const loading = {
  background: '#E8DCC4',
  update() {},
  draw(g) {
    g.fillStyle = this.background; g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    g.fillStyle = '#1A1A1A'; g.font = '700 32px sans-serif'; g.textAlign = 'center';
    g.fillText('Loading…', LOGICAL_W / 2, LOGICAL_H / 2);
  },
};
let screen = loading;
export function setScreen(next) { screen = next; }

createInput(canvas, {
  // iOS only starts audio inside a user gesture, so unlock on every press (it's a no-op once running).
  onDown: (p) => { sound.unlock(); screen.onDown?.(p); },
  onMove: (p) => screen.onMove?.(p),
  onUp:   (p) => screen.onUp?.(p),
  onWheel: (dy) => screen.onWheel?.(dy),
});

let lastBackground = '';
startLoop(
  (dt) => screen.update(dt),
  () => {
    screen.draw(g);
    // Keep the letterbox bars the same colour as the screen.
    if (screen.background && screen.background !== lastBackground) {
      lastBackground = screen.background;
      document.documentElement.style.setProperty('--letterbox', lastBackground);
    }
  },
);

// ---- Load fonts, sprites and any override sounds, then show the right screen ----
const devMode = new URLSearchParams(location.search).get('dev');
await Promise.all([
  loadFonts(),
  loadSprites(Object.keys(SPRITE_SPECS)),
  sound.preload(sound.names()),
]);
setScreen(devMode === 'style' ? createStyleSheet() : createTitle());
