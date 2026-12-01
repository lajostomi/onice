// Boot: sizes the canvas, wires input, loads assets, runs the loop, and hands everything to the current screen.

import { createInput, LOGICAL_W, LOGICAL_H } from './engine/input.js';
import { startLoop } from './engine/loop.js';
import { loadSprites } from './engine/sprites.js';
import { theme, loadTheme, applyTheme, colour, drawFrame } from './engine/theme.js';
import { loadFonts } from './engine/text.js';
import { sound } from './engine/sound.js';
import { nav } from './engine/nav.js';
import { dev } from './engine/dev.js';
import { SPRITE_SPECS } from './data/sprite-specs.js';
import { createTitle } from './screens/title.js';
import { createCornerMenu } from './screens/corner-menu.js';
import { createStyleSheet } from './screens/style-sheet.js';
import { createDevMenu } from './screens/dev-menu.js';
import { createBlowLab } from './screens/blow-lab.js';
import { startStyleLab } from './screens/runner.js';
import { ALL_GAMES, spritesFor } from './games/registry.js';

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
  // A pixel style draws into a tiny canvas and lets the browser blow it up with hard edges.
  canvas.width = Math.round(theme.pixel ? LOGICAL_W / theme.pixel : cssW * dpr);
  canvas.height = Math.round(theme.pixel ? LOGICAL_H / theme.pixel : cssH * dpr);
  canvas.style.imageRendering = theme.pixel ? 'pixelated' : 'auto';
  // From now on we draw in logical units; this transform does the rest.
  g.setTransform(canvas.width / LOGICAL_W, 0, 0, canvas.height / LOGICAL_H, 0, 0);
  g.imageSmoothingEnabled = !theme.pixel;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resize();

// ---- Screen manager ----
// A screen is { background, enter?(), update(dt), draw(g), onDown/onMove/onUp/onWheel/onKey?, destroy?() }.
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
// The theme plays on screens marked `music: true` and carries on from one to the next without restarting.
let music = null;
function setMusic(wanted) {
  if (wanted && !music) music = sound.loop('title_theme');
  else if (!wanted && music) { music.stop(); music = null; }
}
function setScreen(next) {
  setMusic(!!next.music);
  menu.close(false);
  screen.destroy?.();
  screen = next;
  screen.enter?.();
}
nav.go = setScreen;

// The corner button (sound, shake, pause, quit) sits above every screen except loading and the style sheet.
const menu = createCornerMenu(() => screen);
const hasMenu = () => screen !== loading && !dev.styleSheet;

const input = createInput(canvas, {
  // iOS only starts audio inside a user gesture, so unlock on every press (it's a no-op once running).
  onDown: (p) => { sound.unlock(); if (!(hasMenu() && menu.down(p))) screen.onDown?.(p); },
  onMove: (p) => { if (!menu.move()) screen.onMove?.(p); },
  onUp:   (p) => { if (!menu.up(p)) screen.onUp?.(p); },
  onWheel: (dy) => screen.onWheel?.(dy),
});

window.addEventListener('keydown', (e) => {
  if (['SELECT', 'TEXTAREA'].includes(e.target.tagName) || e.repeat || e.metaKey || e.ctrlKey) return;
  if (e.key === ' ') e.preventDefault();
  sound.unlock();
  if (hasMenu() && menu.key(e.key)) return;
  screen.onKey?.(e.key);
});
window.addEventListener('keyup', (e) => { if (!menu.keyUp(e.key)) screen.onKeyUp?.(e.key); });
// A day pauses itself when the game goes into the background or the iPad is turned upright.
const autoPause = () => { if (screen.pausable) menu.open(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
window.matchMedia('(orientation: portrait)').addEventListener('change', (e) => { if (e.matches) autoPause(); });
// Some iOS versions only start audio when the finger LIFTS, so unlock then as well.
window.addEventListener('pointerup', () => sound.unlock());
// No long-press / right-click menu and no pinch zoom (Safari ignores the viewport setting for pinches).
for (const type of ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick']) window.addEventListener(type, (e) => { if (!e.target.closest?.('#devmenu')) e.preventDefault(); });
// A key released while the window is in the background never reports it, so let go on blur.
window.addEventListener('blur', () => screen.onKeyUp?.(' '));

// ---- Loop (+ dev overlays: FPS and pointer trail) ----
let lastBackground = '';
startLoop(
  (dt) => {
    dev.fps += (1 / Math.max(dt, 0.001) - dev.fps) * 0.05;
    if (menu.isOpen) menu.update(dt);        // everything underneath stands still
    else screen.update(dt * dev.timeScale);
  },
  () => {
    screen.draw(g);
    if (hasMenu()) menu.draw(g);
    drawFrame(g);
    if (dev.showTrail && input.trail.length > 1) {
      g.save(); g.strokeStyle = 'rgba(255,0,255,0.8)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath();
      input.trail.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); g.restore();
    }
    if (dev.showFps) { g.save(); g.fillStyle = '#000'; g.fillRect(LOGICAL_W - 130, LOGICAL_H - 34, 126, 30); g.fillStyle = '#0f0'; g.font = '700 20px monospace'; g.textAlign = 'right'; g.fillText(dev.fps.toFixed(0) + ' fps', LOGICAL_W - 12, LOGICAL_H - 12); g.restore(); }
    // Keep the letterbox bars the same colour as the screen.
    if (screen.background && screen.background !== lastBackground) {
      lastBackground = screen.background;
      document.documentElement.style.setProperty('--letterbox', colour(lastBackground));
    }
  },
);

// ---- Load fonts, sprites and any override sounds, then show the right screen ----
// Only what the first screen needs is awaited; the rest streams in behind the title screen.
const shared = Object.keys(SPRITE_SPECS).filter((name) => dev.styleSheet || name.startsWith('ui/'));
await loadTheme();                       // first: it decides which colours, fonts and sprite files to use
applyTheme(g);
resize();                                // again, now that the pixel size is known
await Promise.all([loadFonts(), loadSprites(shared)]);
if (dev.enabled) createDevMenu();
setScreen(dev.styleSheet ? createStyleSheet() : createTitle());
if (dev.styleLab) startStyleLab();
if (dev.blowLab) createBlowLab();
loadSprites(spritesFor(ALL_GAMES));     // game art, so START is instant
sound.preload([...sound.names(), ...sound.musicNames()]);   // optional override files

// ---- Offline support (the installed Home Screen app) ----
// Off on localhost, so a reload always shows your latest changes; add ?sw to try it there.
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && window.isSecureContext && (!local || new URLSearchParams(location.search).has('sw'))) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[offline] not available:', err.message));
}
