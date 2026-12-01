// Pick a workday. Every day is open (decided 2026-12-01: visitors at the installation pick freely).
// A DONE stamp marks the days this player finished.

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText, wrapText, BODY_FONT } from '../engine/text.js';
import { createParticles, createSquash, ease, shake } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { drawBackdrop } from '../engine/theme.js';
import { sound } from '../engine/sound.js';
import { DAY_NAMES, isDayDone, isWeekDone } from '../engine/session.js';
import { startDay } from './runner.js';
import { nav } from '../engine/nav.js';
import { createTitle } from './title.js';

const THEMES = ['Warm-up', 'Precision', 'Drag and puzzle', 'Sneaky and social', 'Hardware chaos'];
const COLOURS = ['#2E86FF', '#FF77C8', '#3DDC97', '#FF4B3E', '#7B5CFF'];
const CARD = { w: 168, h: 330, y: 380, gap: 18 };
const cardX = (i) => W / 2 + (i - 2) * (CARD.w + CARD.gap);

export function createDaySelect() {
  const particles = createParticles();
  const cards = DAY_NAMES.map((name, i) => ({ name, day: i + 1, x: cardX(i), squash: createSquash(), shakeT: 0 }));
  let t = 0, pressed = null, note = isWeekDone() ? 'The week is done. Replay any day.' : 'Pick any day.';
  // BACK goes to the main menu (story mode / day picker) without clocking the player out.
  const back = () => nav.go(createTitle());
  const buttons = createButtons([{ label: 'BACK', x: W / 2, y: 690, run: back, quiet: true, size: 32, w: 200, h: 72 }]);

  const cardAt = (p) => cards.find((c) => Math.abs(p.x - c.x) <= CARD.w / 2 && Math.abs(p.y - CARD.y) <= CARD.h / 2);

  function choose(card) {
    card.squash.hit(0.7);
    sound.play('ui_start');
    startDay(card.day);
  }

  function drawCard(g, card, i) {
    const k = ease.outBack(Math.min(1, Math.max(0, (t - i * 0.06) / 0.35)));
    if (k <= 0) return;
    g.save();
    g.translate(card.x + Math.sin(card.shakeT * 60) * 12 * card.shakeT, CARD.y + (pressed === card ? 6 : 0));
    g.scale(k * card.squash.sx, k * card.squash.sy);
    g.rotate(!isDayDone(card.day) ? Math.sin(t * 3 + i) * 0.025 : 0);   // days still to play wiggle
    const x = -CARD.w / 2, y = -CARD.h / 2;
    g.fillStyle = '#1A1A1A'; g.beginPath(); g.roundRect(x + 8, y + 10, CARD.w, CARD.h, 22); g.fill();
    g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6;
    g.beginPath(); g.roundRect(x, y, CARD.w, CARD.h, 22); g.fill(); g.stroke();
    g.fillStyle = COLOURS[i];
    g.beginPath(); g.roundRect(x, y, CARD.w, 96, [22, 22, 0, 0]); g.fill(); g.stroke();
    drawDisplayText(g, card.name.slice(0, 3).toUpperCase(), 0, y + 50, { size: 58 });

    const font = `700 28px ${BODY_FONT}`;
    g.font = font;
    wrapText(g, THEMES[i], CARD.w - 24, font).forEach((line, n) =>
      drawBodyText(g, line, 0, y + 140 + n * 30, { align: 'center', size: 28 }));

    if (isDayDone(card.day)) drawSprite(g, 'ui/stamp_done', 0, 76, { scale: 0.58, rot: -0.2 });
    else drawDisplayText(g, 'PLAY', 0, 80, { size: 52, fill: '#3DDC97', scale: 1 + Math.sin(t * 6) * 0.05 });
    g.restore();
  }

  return {
    background: '#FFC93C',
    music: true,
    enter() { sound.play('ui_start'); },
    onDown(p) { if (!buttons.down(p)) pressed = cardAt(p) ?? null; },
    onUp(p) {
      buttons.up(p);
      if (pressed && cardAt(p) === pressed) choose(pressed);
      pressed = null;
    },
    // Number keys pick a day; Space or Enter plays Monday.
    onKey(key) {
      if (key === ' ' || key === 'Enter') choose(cards[0]);
      else if (cards[Number(key) - 1]) choose(cards[Number(key) - 1]);
    },
    update(dt) {
      t += dt; shake.update(dt); particles.update(dt); buttons.update(dt);
      for (const c of cards) { c.squash.update(dt); c.shakeT = Math.max(0, c.shakeT - dt); }
    },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      drawBackdrop(g);
      shake.apply(g);
      drawDisplayText(g, 'DAY PICKER', W / 2, 112, { size: 100, fill: '#FF77C8', rot: -0.04, scale: ease.outBack(Math.min(1, t / 0.4)), shadow: 8 });
      cards.forEach((c, i) => drawCard(g, c, i));
      drawDisplayText(g, note, W / 2, 604, { size: 34 });
      buttons.draw(g);
      particles.draw(g);
      shake.restore(g);
    },
  };
}
