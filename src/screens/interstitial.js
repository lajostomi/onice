// Drawing for the between-games "office desk" scene: clock, coffees, worker and speech bubble.
// The runner owns the logic and passes the numbers in; this file only draws.

import { LOGICAL_W as W } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, DISPLAY_FONT, wrapText } from '../engine/text.js';
import { ease, boil } from '../engine/fx.js';
import { clockLabel, MAX_COFFEE } from '../engine/session.js';

const INK = '#1A1A1A';

/** A wall clock showing `minutes` since midnight. Sprite hands point up and pivot at their bottom-centre. */
export function drawClock(g, cx, cy, minutes, scale = 1) {
  drawSprite(g, 'ui/clock_face', cx, cy, { scale });
  const minuteAngle = ((minutes % 60) / 60) * Math.PI * 2;
  const hourAngle = (((minutes / 60) % 12) / 12) * Math.PI * 2;
  drawSprite(g, 'ui/clock_hand_hour', cx, cy, { rot: hourAngle, scale });
  drawSprite(g, 'ui/clock_hand_minute', cx, cy, { rot: minuteAngle, scale });
  g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 7 * scale, 0, Math.PI * 2); g.fill();   // centre cap
}

/** Row of coffee cups. `popIndex`/`popT` make one cup pop (just lost or just refilled). */
export function drawCoffees(g, cx, cy, full, { scale = 1, spacing = 84, popIndex = -1, popT = 1, showFullAsLost = false } = {}) {
  for (let i = 0; i < MAX_COFFEE; i++) {
    const x = cx + (i - (MAX_COFFEE - 1) / 2) * spacing * scale;
    let isFull = i < full;
    let s = scale;
    if (i === popIndex) {
      // The changing cup shows its OLD state until 30% through, then the new one with a pop.
      if (popT < 0.3) isFull = showFullAsLost;
      s = scale * (1 + Math.sin(Math.min(1, popT) * Math.PI) * 0.5);
    }
    drawSprite(g, isFull ? 'ui/coffee_full' : 'ui/coffee_empty', x, cy, { scale: s });
  }
}

function bubble(g, x, y, w, h, tailToX) {
  // The box and its tail are ONE outline, so there is no seam where they join.
  const trace = (ox, oy) => {
    const r = 28, l = x + ox, t = y + oy;
    g.beginPath(); g.moveTo(l + r, t);
    g.arcTo(l + w, t, l + w, t + h, r); g.arcTo(l + w, t + h, l, t + h, r); g.arcTo(l, t + h, l, t, r);
    g.lineTo(l, t + h * 0.8); g.lineTo(tailToX + ox, t + h * 0.75); g.lineTo(l, t + h * 0.55);   // tail at the worker
    g.arcTo(l, t, l + w, t, r); g.closePath();
  };
  g.save();
  g.fillStyle = INK; trace(8, 10); g.fill();
  g.fillStyle = '#FFFDF6'; g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
  trace(0, 0); g.fill(); g.stroke();
  g.restore();
}

/**
 * o = { t, minutes, coffees, popIndex, popT, showFullAsLost, mood: 'idle'|'happy'|'sad', beat (0..1 bounce phase),
 *       header, headerColor, message, dayName, sign: { text } | null, swing, speed }
 */
export function drawOffice(g, o) {
  drawSprite(g, 'ui/office_bg', 0, 0);

  if (o.dayName) drawDisplayText(g, o.dayName.toUpperCase(), 160, 46, { size: 40, rot: -0.04, fill: '#FFC93C' });

  drawClock(g, W / 2, 140, o.minutes, 1.15);
  drawDisplayText(g, clockLabel(o.minutes), W / 2, 262, { size: 40 });
  drawCoffees(g, W / 2, 320, o.coffees, { scale: 1.0, popIndex: o.popIndex, popT: o.popT, showFullAsLost: o.showFullAsLost });

  // Worker bounces on the beat, squashing at the bottom of each bounce.
  const bounce = Math.abs(Math.sin(o.beat * Math.PI));
  const mood = o.mood === 'happy' ? 'ui/worker_happy' : o.mood === 'sad' ? 'ui/worker_sad' : 'ui/worker_idle';
  const sad = o.mood === 'sad';
  const wob = boil(o.t, 3);
  drawSprite(g, mood, 250 + wob.dx, 740 - (sad ? 0 : bounce * 26), {
    scaleX: 1.45 * (1 + (sad ? 0 : (1 - bounce) * 0.03)), scaleY: 1.45 * (1 - (sad ? 0.03 : (1 - bounce) * 0.03)),
    rot: (sad ? 0 : Math.sin(o.beat * Math.PI * 2) * 0.03) + wob.rot,
  });

  const pop = ease.outBack(Math.min(1, o.t / 0.25));
  if (o.sign) {
    drawSprite(g, 'ui/lunch_sign', 730, 450, { scale: 1.25 * pop, rot: Math.sin(o.t * 5) * 0.06 * Math.max(0, 1 - o.t / 1.5) });
    drawDisplayText(g, o.sign.text, 730, 620, { size: 60, rot: -0.04, fill: '#3DDC97', scale: pop });
    return;
  }

  if (o.message) {
    bubble(g, 470, 380, 500, 210, 380);
    const font = `46px ${DISPLAY_FONT}`;
    const lines = wrapText(g, o.message, 440, font);
    const lh = 54, top = 380 + 105 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, i) => drawDisplayText(g, ln, 720, top + i * lh, { size: 46, fill: INK, outline: 'rgba(0,0,0,0)', outlineWidth: 1, scale: 0.9 + 0.1 * pop }));
  }
  if (o.header) {
    drawDisplayText(g, o.header, 800, 335, { size: 84, fill: o.headerColor || '#3DDC97', rot: -0.06, scale: pop, shadow: 5 });
  }
}
