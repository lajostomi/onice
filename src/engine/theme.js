// Art styles. The game wears the style named in DEFAULT_STYLE. `?art=<name>` picks another one and
// `?art=original` shows the first doodle look. A style loads assets/styles/<name>/ on top of the original art:
//   · sprites in that folder replace the originals (anything missing falls back to the original), and
//   · its theme.json restyles what is drawn in code: colours, fonts, the weight of text outlines, and
//     optionally big pixels, a patterned backdrop and a border around the screen.
// See assets/styles/README.md.

export const DEFAULT_STYLE = 'pixel';

const asked = new URLSearchParams(location.search).get('art') ?? '';
const wanted = /^[a-z0-9_-]+$/i.test(asked) ? asked : DEFAULT_STYLE;      // a folder name, never a path
const name = wanted === 'original' ? '' : wanted;

export const theme = {
  name,                                     // '' = the original look
  folder: name ? `./assets/styles/${name}/` : null,
  fonts: {},                                // { display: 'MyFont.ttf', body: 'Georgia, serif' }
  fontScale: 1,                             // makes the style's font files larger or smaller
  textOutline: 1,                           // multiplies the outline around big text (0 = none)
  pixel: 0,                                 // size of one chunky pixel in logical px (0 = smooth)
  colourSteps: 0,                           // pixel mode: shades per colour channel in pictures (0 = all)
  saturation: 1,                            // pixel mode: colour strength of pictures
  backdrop: null,                           // see-through colour of a checker pattern on flat backgrounds
  frame: null,                              // two colours of a checkered border around the screen
};

const W = 1024, H = 768;
const cached = {};                          // backdrop and frame are painted once, then reused

function painted(key, paint) {
  if (!cached[key]) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    paint(c.getContext('2d'));
    cached[key] = c;
  }
  return cached[key];
}

/** Big soft checks over a flat background colour. */
export function drawBackdrop(g) {
  if (!theme.backdrop) return;
  g.drawImage(painted('backdrop', (c) => {
    c.fillStyle = theme.backdrop;
    for (let y = 0; y < H; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x < W; x += 128) c.fillRect(x, y, 64, 64);
  }), 0, 0, W, H);
}

/** A checkered border, drawn over every screen. It stays inside the 40 px safe margin. */
export function drawFrame(g) {
  if (!theme.frame) return;
  g.drawImage(painted('frame', (c) => {
    const size = (theme.pixel || 3.2) * 4, band = size;
    for (let y = 0; y < H - 1; y += size) {
      for (let x = 0; x < W - 1; x += size) {
        if (x >= band && x < W - band - 1 && y >= band && y < H - band - 1) continue;
        c.fillStyle = theme.frame[(Math.round(x / size) + Math.round(y / size)) % 2];
        c.fillRect(x, y, size + 0.5, size + 0.5);
      }
    }
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 5; c.strokeRect(band + 2.5, band + 2.5, W - band * 2 - 5, H - band * 2 - 5);
  }), 0, 0, W, H);
}

const swaps = new Map();                    // '#1a1a1a' -> replacement
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
const rgbSwaps = new Map();                 // '26,26,26' -> '43,29,20', for see-through versions of a colour

/** The style's replacement for a colour (or the colour itself). */
export function colour(value) {
  if (!swaps.size || typeof value !== 'string') return value;      // gradients and patterns pass through
  if (value[0] === '#') return swaps.get(value.toLowerCase()) ?? value;
  return value.replace(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i, (all, r, g, b) => {
    const to = rgbSwaps.get(`${r},${g},${b}`);
    return to ? `rgba(${to}` : all;
  });
}

/**
 * Make a canvas context swap colours as they are set. This way every screen and game follows the style
 * without knowing about it.
 */
export function applyTheme(g) {
  if (!swaps.size) return g;
  for (const property of ['fillStyle', 'strokeStyle', 'shadowColor']) {
    const native = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, property);
    Object.defineProperty(g, property, {
      configurable: true,
      get() { return native.get.call(this); },
      set(value) { native.set.call(this, colour(value)); },
    });
  }
  return g;
}

/** Read the style's theme.json (optional). Call before fonts and sprites load. */
export async function loadTheme() {
  if (!theme.folder) return;
  try {
    const response = await fetch(`${theme.folder}theme.json`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`no theme.json (${response.status})`);
    const file = await response.json();
    for (const [from, to] of Object.entries(file.colours ?? {})) {
      const a = from.toLowerCase(), b = String(to).toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(a) || !/^#[0-9a-f]{6}$/.test(b)) { console.warn('[theme] colours must look like #1A1A1A:', from, to); continue; }
      if (a === b) continue;
      swaps.set(a, b);
      rgbSwaps.set(channels(a), channels(b));
    }
    theme.fonts = file.fonts ?? {};
    const number = (value, fallback) => (Number.isFinite(value) ? value : fallback);
    theme.textOutline = number(file.textOutline, 1);
    theme.fontScale = Math.max(0.5, Math.min(2, number(file.fontScale, 1)));
    theme.pixel = Math.max(0, Math.min(8, number(file.pixel, 0)));
    theme.colourSteps = number(file.colourSteps, 0);
    theme.saturation = number(file.saturation, 1);
    theme.backdrop = typeof file.backdrop === 'string' ? file.backdrop : null;
    theme.frame = Array.isArray(file.frame) && file.frame.length === 2 ? file.frame : null;
  } catch (err) {
    console.warn(`[theme] style "${theme.name}": ${err.message}. Using the original colours and fonts.`);
  }
}
