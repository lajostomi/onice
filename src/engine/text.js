// Text: one chunky display font (Lilita One, OFL) for big words, a readable sans for small text.

import { theme } from './theme.js';

// `let`, because an art style may swap the fonts while the game loads.
export let DISPLAY_FONT = '"Lilita One", "Arial Black", Impact, sans-serif';
export let BODY_FONT = '"Trebuchet MS", "Helvetica Neue", Arial, system-ui, sans-serif';

/** Load the bundled font. Resolves even on failure (the fallback font is used then). */
export async function loadFonts() {
  try {
    const face = new FontFace('Lilita One', 'url(./assets/fonts/LilitaOne-Regular.ttf)');
    document.fonts.add(await face.load());
  } catch (err) {
    console.warn('[text] display font failed to load, using fallback', err);
  }
  // An art style's fonts: a file in its folder (.ttf/.otf/.woff2) or the name of a system font.
  for (const role of ['display', 'body']) {
    let font = theme.fonts[role];
    if (!font) continue;
    if (/\.(ttf|otf|woff2?)$/i.test(font)) {
      try {
        const face = new FontFace(`Style ${role}`, `url("${theme.folder}${encodeURIComponent(font)}")`,
          { weight: '100 900', sizeAdjust: `${Math.round(theme.fontScale * 100)}%` });   // one cut for every weight: no smeary fake bold
        document.fonts.add(await face.load());
        font = `"Style ${role}"`;
      } catch (err) { console.warn('[text] style font failed to load', font, err); continue; }
    }
    if (role === 'display') DISPLAY_FONT = `${font}, ${DISPLAY_FONT}`;
    else BODY_FONT = `${font}, ${BODY_FONT}`;
  }
}

/**
 * Big outlined display text with optional rotation and scale (for slams, titles, messages).
 * opts: size, rot (radians), scale, fill, outline, outlineWidth, align, baseline, shadow (px offset), alpha
 */
export function drawDisplayText(g, text, x, y, opts = {}) {
  const {
    size = 64, rot = 0, scale = 1, fill = '#FFFDF6', outline = '#1A1A1A',
    align = 'center', baseline = 'middle', shadow = 0, alpha = 1,
  } = opts;
  const outlineWidth = opts.outlineWidth ?? Math.max(4, size * 0.14);
  const stroke = outlineWidth * theme.textOutline;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.rotate(rot);
  g.scale(scale, scale);
  g.font = `${size}px ${DISPLAY_FONT}`;
  g.textAlign = align;
  g.textBaseline = baseline;
  g.lineJoin = 'round';          // round joins keep the outline from spiking on corners
  g.miterLimit = 2;
  if (shadow) {
    g.fillStyle = outline; g.strokeStyle = outline; g.lineWidth = stroke;
    if (stroke > 0) g.strokeText(text, shadow, shadow);
    g.fillText(text, shadow, shadow);
  }
  g.strokeStyle = outline;
  g.lineWidth = stroke;
  if (stroke > 0) g.strokeText(text, 0, 0);
  g.fillStyle = fill;
  g.fillText(text, 0, 0);
  g.restore();
}

/** Plain readable text (no outline) for small captions. */
export function drawBodyText(g, text, x, y, opts = {}) {
  const { size = 24, fill = '#1A1A1A', align = 'left', baseline = 'alphabetic', weight = 700, alpha = 1 } = opts;
  g.save();
  g.globalAlpha *= alpha;
  g.font = `${weight} ${size}px ${BODY_FONT}`;
  g.fillStyle = fill;
  g.textAlign = align;
  g.textBaseline = baseline;
  g.fillText(text, x, y);
  g.restore();
}

/** Split text into lines that fit maxWidth (uses the current font settings of `font`). */
export function wrapText(g, text, maxWidth, font) {
  g.save();
  if (font) g.font = font;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  g.restore();
  return lines;
}
