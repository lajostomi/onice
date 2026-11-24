// Dev screen (?dev=style): shows every shared sprite with its name, plays every shared sound,
// and demos the fx + text helpers. Drag (or mouse-wheel) to scroll. Tap a sprite to see it large.

import { LOGICAL_W, LOGICAL_H } from '../engine/input.js';
import { SPRITE_SPECS } from '../data/sprite-specs.js';
import { drawSprite, spriteInfo } from '../engine/sprites.js';
import { sound } from '../engine/sound.js';
import { shake, createParticles, createSquash, ease, settings } from '../engine/fx.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';

const MARGIN = 40, COLS = 4, GAP = 16;
const CELL_W = (LOGICAL_W - MARGIN * 2 - GAP * (COLS - 1)) / COLS;   // 224
const INK = '#1A1A1A';

export function createStyleSheet() {
  const particles = createParticles();
  const squash = createSquash();
  let scroll = 0;
  let overlay = null;               // sprite name shown large
  let slamT = 1;                    // 0..1 progress of the text slam demo
  let beat = null;                  // running interstitial_beat loop
  let tempo = 1;
  let gesture = null;               // { startY, startScroll, moved, downX, downY }

  // ---- Build the layout once (content coordinates; y grows downward) ----
  const buttons = [];
  const labels = [];
  let y = 40;
  labels.push({ text: 'STYLE SHEET', y: 70, big: true });
  labels.push({ text: 'drag or wheel to scroll · tap a sprite to enlarge · every button is live', y: 112 });
  y = 150;

  function addButtons(list, color) {
    list.forEach((b, i) => {
      const col = i % COLS, row = Math.floor(i / COLS);
      buttons.push({ ...b, color: b.color || color, x: MARGIN + col * (CELL_W + GAP), y: y + row * 66, w: CELL_W, h: 52, flash: 0 });
    });
    y += Math.ceil(list.length / COLS) * 66;
  }

  labels.push({ text: 'SOUNDS', y: y + 14, section: true }); y += 36;
  const soundButtons = sound.names().map((n) => ({ label: n, run: () => sound.play(n) }));
  const extras = [
    { label: 'beat loop on/off', run: () => { if (beat) { beat.stop(); beat = null; } else beat = sound.loop('interstitial_beat', { tempo }); } },
    { label: 'beat tempo −', run: () => { tempo = Math.max(0.5, tempo - 0.25); beat?.set({ tempo }); } },
    { label: 'beat tempo +', run: () => { tempo = Math.min(3, tempo + 0.25); beat?.set({ tempo }); } },
    { label: () => (sound.muted ? 'MUTED (tap to unmute)' : 'mute off'), run: () => sound.toggleMute() },
    { label: 'volume −', run: () => { sound.setVolume(sound.volume - 0.1); sound.play('ui_tap'); } },
    { label: 'volume +', run: () => { sound.setVolume(sound.volume + 0.1); sound.play('ui_tap'); } },
  ];
  addButtons(soundButtons, '#FFC93C');
  addButtons(extras, '#7B5CFF');

  y += 14;
  labels.push({ text: 'FX & TEXT', y: y + 14, section: true }); y += 36;
  const fxTop = y;
  const burst = (kind, count) => (b) => { particles.burst(b.x + b.w / 2, b.y + b.h / 2, { kind, count }); sound.play('fx_sparkle'); };
  addButtons([
    { label: 'shake (big)', run: () => shake.add(22) },
    { label: 'shake (small)', run: () => shake.add(8) },
    { label: 'sparkle burst', run: burst('sparkle', 16) },
    { label: 'star burst', run: burst('star', 12) },
    { label: 'puff burst', run: (b) => particles.burst(b.x + b.w / 2, b.y + b.h / 2, { kind: 'puff', count: 6, speed: 120, gravity: -60, life: 1 }) },
    { label: 'squash & stretch', run: () => squash.hit(1) },
    { label: 'text slam', run: () => { slamT = 0; shake.add(16); sound.play('instruction_sting'); } },
    { label: () => (settings.reduceShake ? 'reduce shake: ON' : 'reduce shake: off'), run: () => settings.setReduceShake(!settings.reduceShake) },
  ], '#3DDC97');
  const demoY = y + 20;
  y += 220;

  labels.push({ text: 'SHARED SPRITES  (assets/sprites/ui)', y: y + 14, section: true }); y += 36;
  const cells = [];
  const names = Object.keys(SPRITE_SPECS);
  const CELL_H = 200;
  names.forEach((name, i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    cells.push({ name, x: MARGIN + col * (CELL_W + GAP), y: y + row * (CELL_H + GAP), w: CELL_W, h: CELL_H });
  });
  y += Math.ceil(names.length / COLS) * (CELL_H + GAP) + 40;
  const contentH = y;
  const maxScroll = Math.max(0, contentH - LOGICAL_H);

  function labelOf(b) { return typeof b.label === 'function' ? b.label() : b.label; }

  function press(x, yy) {
    const cy = yy + scroll;
    for (const b of buttons) {
      if (x >= b.x && x <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
        b.flash = 1; sound.play('ui_tap'); b.run(b); return;
      }
    }
    for (const c of cells) {
      if (x >= c.x && x <= c.x + c.w && cy >= c.y && cy <= c.y + c.h) { overlay = c.name; return; }
    }
  }

  return {
    background: '#BFB6A3',

    onDown(p) { gesture = { startY: p.y, startScroll: scroll, moved: false, downX: p.x, downY: p.y }; },
    onMove(p) {
      if (!gesture) return;
      if (Math.abs(p.y - gesture.startY) > 10) gesture.moved = true;
      if (gesture.moved && !overlay) scroll = Math.min(maxScroll, Math.max(0, gesture.startScroll - (p.y - gesture.startY)));
    },
    onUp(p) {
      if (gesture && !gesture.moved) { if (overlay) overlay = null; else press(p.x, p.y); }
      gesture = null;
    },
    onWheel(dy) { scroll = Math.min(maxScroll, Math.max(0, scroll + dy)); },

    update(dt) {
      shake.update(dt); particles.update(dt); squash.update(dt);
      if (slamT < 1) slamT = Math.min(1, slamT + dt / 0.4);
      for (const b of buttons) b.flash = Math.max(0, b.flash - dt * 5);
    },

    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      shake.apply(g);
      g.save();
      g.translate(0, -scroll);

      for (const l of labels) {
        if (l.big) drawDisplayText(g, l.text, LOGICAL_W / 2, l.y, { size: 64, fill: '#FFC93C', rot: -0.03 });
        else if (l.section) drawDisplayText(g, l.text, MARGIN, l.y, { size: 34, align: 'left' });
        else drawBodyText(g, l.text, LOGICAL_W / 2, l.y, { align: 'center', size: 20, fill: INK });
      }

      // Buttons
      for (const b of buttons) {
        const sy = 1 - b.flash * 0.1;
        g.save();
        g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(1 + b.flash * 0.04, sy);
        g.fillStyle = INK; g.beginPath(); g.roundRect(-b.w / 2 + 4, -b.h / 2 + 5, b.w, b.h, 14); g.fill();
        g.fillStyle = b.color; g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 14); g.fill(); g.stroke();
        g.restore();
        drawBodyText(g, labelOf(b), b.x + b.w / 2, b.y + b.h / 2 + 2, { align: 'center', baseline: 'middle', size: 17, fill: b.color === '#7B5CFF' ? '#FFFDF6' : INK });
      }

      // FX demo area
      g.fillStyle = '#FFFDF6'; g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.roundRect(MARGIN, demoY, LOGICAL_W - MARGIN * 2, 170, 20); g.fill(); g.stroke();
      const slam = slamT < 1 ? 1 + (1 - ease.outBack(slamT)) * 2.2 : 1;
      drawDisplayText(g, 'WIPE!', 270, demoY + 85, { size: 110, fill: '#FF4B3E', rot: -0.07, scale: slam, shadow: 6 });
      drawDisplayText(g, 'Crystal clear.', 600, demoY + 60, { size: 40, fill: '#FFFDF6', rot: 0.04 });
      drawBodyText(g, 'Readable body font for small text', 450, demoY + 128, { size: 22 });
      drawSprite(g, 'ui/coffee_full', 900, demoY + 88, { scaleX: 2.2 * squash.sx, scaleY: 2.2 * squash.sy });

      // Sprite cells
      for (const c of cells) {
        g.fillStyle = '#A9A9A9'; g.strokeStyle = INK; g.lineWidth = 3;
        g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 12); g.fill(); g.stroke();
        const info = spriteInfo(c.name);
        if (info) {
          const fit = Math.min((c.w - 24) / info.w, (c.h - 64) / info.h, 1.5);
          // Place by anchor so we also see that anchors behave: draw at the cell's thumbnail centre.
          const cx = c.x + c.w / 2, cy = c.y + 12 + (c.h - 64) / 2;
          let ox = 0, oy = 0;
          if (info.anchor === 'top-left') { ox = -info.w * fit / 2; oy = -info.h * fit / 2; }
          if (info.anchor === 'bottom-center') { oy = info.h * fit / 2; }
          drawSprite(g, c.name, cx + ox, cy + oy, { scale: fit });
        }
        drawBodyText(g, c.name.replace('ui/', ''), c.x + c.w / 2, c.y + c.h - 34, { align: 'center', size: 16 });
        drawBodyText(g, `${SPRITE_SPECS[c.name].w}×${SPRITE_SPECS[c.name].h} · ${SPRITE_SPECS[c.name].anchor} · ${info?.source ?? '?'}`,
          c.x + c.w / 2, c.y + c.h - 14, { align: 'center', size: 13, weight: 500, fill: '#333' });
      }

      particles.draw(g);
      g.restore();

      // Large preview overlay (not scrolled)
      if (overlay) {
        const info = spriteInfo(overlay);
        g.fillStyle = 'rgba(26,26,26,0.82)'; g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        const fit = Math.min(860 / info.w, 620 / info.h);
        g.fillStyle = '#A9A9A9';
        g.fillRect(LOGICAL_W / 2 - info.w * fit / 2, 60, info.w * fit, info.h * fit);
        let ay = 60; let ax = LOGICAL_W / 2 - info.w * fit / 2;
        if (info.anchor === 'center') { ax += info.w * fit / 2; ay += info.h * fit / 2; }
        else if (info.anchor === 'bottom-center') { ax += info.w * fit / 2; ay += info.h * fit; }
        drawSprite(g, overlay, ax, ay, { scale: fit });
        // Anchor marker: a red cross where the code positions/rotates the sprite.
        g.strokeStyle = '#FF4B3E'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(ax - 14, ay); g.lineTo(ax + 14, ay); g.moveTo(ax, ay - 14); g.lineTo(ax, ay + 14); g.stroke();
        drawBodyText(g, `${overlay}  ·  ${info.w}×${info.h}  ·  anchor ${info.anchor} (red cross)  ·  tap to close`, LOGICAL_W / 2, LOGICAL_H - 30, { align: 'center', fill: '#FFFDF6', size: 20 });
      }
      shake.restore(g);
    },
  };
}
