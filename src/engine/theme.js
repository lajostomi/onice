// Art styles. `?art=<name>` loads assets/styles/<name>/ on top of the original art:
//   · sprites in that folder replace the originals (anything missing falls back to the original), and
//   · its theme.json restyles what is drawn in code: colours, fonts and the weight of text outlines.
// Without ?art nothing here changes anything. See assets/styles/README.md.

const wanted = new URLSearchParams(location.search).get('art') ?? '';
const name = /^[a-z0-9_-]+$/i.test(wanted) ? wanted : '';      // a folder name, never a path

export const theme = {
  name,                                     // '' = the original look
  folder: name ? `./assets/styles/${name}/` : null,
  fonts: {},                                // { display: 'MyFont.ttf', body: 'Georgia, serif' }
  textOutline: 1,                           // multiplies the outline around big text (0 = none)
};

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
    theme.textOutline = Number.isFinite(file.textOutline) ? file.textOutline : 1;
  } catch (err) {
    console.warn(`[theme] style "${theme.name}": ${err.message}. Using the original colours and fonts.`);
  }
}
