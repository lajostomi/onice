// Text: one chunky display font (Lilita One, OFL) for big words, a readable sans for small text.

export const DISPLAY_FONT = '"Lilita One", "Arial Black", Impact, sans-serif';
export const BODY_FONT = '"Trebuchet MS", "Helvetica Neue", Arial, system-ui, sans-serif';

/** Load the bundled font. Resolves even on failure (the fallback font is used then). */
export async function loadFonts() {
  try {
    const face = new FontFace('Lilita One', 'url(./assets/fonts/LilitaOne-Regular.ttf)');
    document.fonts.add(await face.load());
  } catch (err) {
    console.warn('[text] display font failed to load, using fallback', err);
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
    g.fillStyle = outline; g.strokeStyle = outline; g.lineWidth = outlineWidth;
    g.strokeText(text, shadow, shadow); g.fillText(text, shadow, shadow);
  }
  g.strokeStyle = outline;
  g.lineWidth = outlineWidth;
  g.strokeText(text, 0, 0);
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
