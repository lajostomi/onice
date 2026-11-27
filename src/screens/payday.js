// PAYDAY — the week's reward, between Friday 17:00 and the weekend screen.
// Tap the bulging pay envelope until it bursts, then the money rains and piles up.
// It is not a microgame: no timer, no way to fail, and the same pay for everyone.

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createParticles, createSquash, ease, clamp, lerp, shake } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { drawBackdrop } from '../engine/theme.js';
import { sound } from '../engine/sound.js';
import { dev } from '../engine/dev.js';
import { nav } from '../engine/nav.js';
import { createWeekend } from './weekend.js';

const TAPS = 8;                          // taps it takes to burst
const ENVELOPE = { x: 512, y: 460 };
const BURST_NOTES = 70, BURST_COINS = 60;
const RAIN = { from: 0.5, to: 2.4, every: 0.035 };    // s after the burst: a second shower from above
const SLIP_AT = 2.2;                     // s after the burst: the payslip slides up
const MAX_MONEY = 260;                   // keeps an iPad comfortable
const COLUMN = 32;                       // width of one slice of the pile
// The tears that spread across the envelope, one more for every few taps.
const CRACKS = [
  [[-190, -40], [-130, -8], [-150, 26], [-92, 52]],
  [[188, 70], [128, 48], [140, 8], [86, -18]],
  [[-30, -108], [-4, -62], [-46, -34], [-12, 6]],
  [[40, 140], [62, 96], [24, 74], [58, 36]],
];

export function createPayday(s) {
  const particles = createParticles();
  const squash = createSquash();
  const money = [];                      // notes and coins
  const pile = new Array(Math.ceil(W / COLUMN)).fill(0);   // how high the money is stacked in each slice
  let t = 0, taps = 0, burstT = -1, rainClock = 0, lastToss = 0, fanfare = false;
  const buttons = createButtons([{ label: 'WEEKEND', x: 790, y: 668, run: () => nav.go(createWeekend(s)), size: 42 }]);
  buttons.items[0].hidden = true;

  const rand = (a, b) => a + Math.random() * (b - a);

  function addMoney(x, y, vx, vy, coin) {
    if (money.length >= MAX_MONEY) return;
    money.push({
      coin, x, y, vx, vy, rot: rand(0, 6.28), vr: rand(-7, 7), size: coin ? rand(0.75, 1.05) : rand(0.7, 0.95),
      sway: rand(0, 6.28), depth: rand(0, 60), resting: false, bounced: false,
    });
  }

  /** Where a falling piece comes to rest: on the floor, or on whatever has piled up there. */
  function floorAt(m) {
    const col = clamp(Math.floor(m.x / COLUMN), 0, pile.length - 1);
    return { col, y: H - 18 - pile[col] - m.depth * 0.5 };
  }

  function burst() {
    burstT = 0;
    sound.play('pay_burst'); shake.add(24);
    for (let i = 0; i < BURST_NOTES + BURST_COINS; i++) {
      const coin = i >= BURST_NOTES;
      addMoney(ENVELOPE.x + rand(-140, 140), ENVELOPE.y + rand(-80, 60), rand(-620, 620), rand(-1150, -150), coin);
    }
    particles.burst(ENVELOPE.x, ENVELOPE.y, { kind: 'star', count: 24, speed: 760, life: 0.9 });
    particles.burst(ENVELOPE.x, ENVELOPE.y, { kind: 'puff', count: 8, speed: 300, life: 0.6, gravity: 0, size: 1.2 });
  }

  function pump() {
    taps++;
    squash.hit(0.5 + taps * 0.08);
    shake.add(3 + taps * 1.4);
    if (taps >= TAPS) { burst(); return; }
    sound.play('pay_tap', { pitch: 1 + taps * 0.09 });
    particles.burst(ENVELOPE.x + rand(-150, 150), ENVELOPE.y + rand(-90, 40), { kind: 'sparkle', count: 2 + taps, speed: 260, life: 0.45, size: 0.7 });
    // Near the end, coins start squeezing out.
    for (let i = 0; i < taps - 4; i++) addMoney(ENVELOPE.x + rand(-150, 150), ENVELOPE.y - 100, rand(-260, 260), rand(-620, -320), true);
  }

  /** After the burst a tap throws the money near the finger back into the air. */
  function toss(p) {
    let hit = 0;
    for (const m of money) {
      const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy);
      if (d > 150) continue;
      const push = 1 - d / 200;
      if (m.resting) { const { col } = floorAt(m); pile[col] = Math.max(0, pile[col] - (m.coin ? 2 : 3)); }
      m.resting = false; m.bounced = false;
      m.vx = (dx / (d || 1)) * 380 * push + rand(-120, 120);
      m.vy = -rand(500, 900) * push - 150; m.vr = rand(-9, 9);
      hit++;
    }
    particles.burst(p.x, p.y, { kind: 'sparkle', count: 5, speed: 240, life: 0.4, size: 0.7 });
    if (hit && t - lastToss > 0.15) { lastToss = t; sound.play('coin_shower', { vol: 0.5, pitch: rand(0.9, 1.2) }); }
  }

  function updateMoney(dt) {
    for (const m of money) {
      if (m.resting) continue;
      m.vy += (m.coin ? 1900 : 1300) * dt;
      if (!m.coin) {                     // notes flutter: air slows them and they swing from side to side
        m.vy = Math.min(m.vy, 300);
        m.vx *= 1 - dt * 1.6;
        m.sway += dt * 7;
        m.x += Math.sin(m.sway) * 90 * dt;
      }
      m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vr * dt;
      if (m.x < 30 || m.x > W - 30) { m.x = clamp(m.x, 30, W - 30); m.vx *= -0.6; }
      const floor = floorAt(m);
      if (m.vy > 0 && m.y >= floor.y) {
        m.y = floor.y;
        if (m.coin && !m.bounced) { m.bounced = true; m.vy *= -0.3; m.vx *= 0.5; continue; }
        m.resting = true;
        pile[floor.col] = Math.min(150, pile[floor.col] + (m.coin ? 5 : 9));
        if (!m.coin) m.rot = Math.sin(m.sway) * 0.5;        // notes land more or less flat
      }
    }
  }

  function drawEnvelope(g) {
    const pop = ease.outBack(clamp((t - 0.25) / 0.45, 0, 1));
    if (pop <= 0) return;
    const swell = 1 + taps * 0.035;
    const tremble = taps >= 3 ? Math.sin(t * 46) * (taps - 2) * 0.006 : Math.sin(t * 3) * 0.012;
    g.save();
    g.translate(ENVELOPE.x, ENVELOPE.y); g.rotate(tremble); g.scale(pop * swell * squash.sx, pop * swell * squash.sy);
    drawSprite(g, 'ui/pay_envelope', 0, 0);
    // Tears: a dark rip with a glint of money inside.
    g.lineCap = 'round'; g.lineJoin = 'round';
    CRACKS.slice(0, Math.floor(taps / 2)).forEach((line) => {
      for (const [colour, width] of [['#1A1A1A', 16], ['#3DDC97', 6]]) {
        g.strokeStyle = colour; g.lineWidth = width; g.beginPath();
        line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      }
    });
    g.restore();
  }

  function drawPayslip(g) {
    const k = clamp((burstT - SLIP_AT) / 0.45, 0, 1);
    if (k <= 0) return;
    const y = lerp(H + 40, 70, ease.outBack(k, 1.1));
    g.save(); g.translate(W / 2, y); g.rotate(-0.015);
    g.fillStyle = '#1A1A1A'; g.beginPath(); g.roundRect(-262, 10, 540, 390, 18); g.fill();
    g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6;
    g.beginPath(); g.roundRect(-270, 0, 540, 390, 18); g.fill(); g.stroke();
    drawDisplayText(g, 'PAYSLIP', 0, 52, { size: 58, fill: '#FFC93C' });
    // The same slip every time: the pay never depends on how the week went.
    const rows = [['Salary', '1 month'], ['Same as last month', 'yes'], ['Coffee', 'already drunk'], ['Pizza taken', 'not deducted']];
    rows.forEach(([label, value], i) => {
      const rowY = 140 + i * 48;
      drawBodyText(g, label, -225, rowY, { size: 28, weight: 500 });
      drawBodyText(g, value, 225, rowY, { size: 28, align: 'right' });
    });
    g.beginPath(); g.moveTo(-225, 308); g.lineTo(225, 308); g.stroke();
    drawBodyText(g, 'TAKE-HOME', -225, 355, { size: 34 });
    drawDisplayText(g, 'WORTH IT', 225, 342, { size: 46, fill: '#3DDC97', align: 'right' });
    g.restore();
  }

  const screen = {
    background: '#7B5CFF',
    enter() { sound.play('instruction_sting'); shake.add(16); },
    destroy() { particles.clear(); if (dev.enabled) window.__payday = null; },

    onDown(p) {
      if (buttons.down(p)) return;
      if (burstT >= 0) { if (burstT > 0.3) toss(p); }
      else if (t > 0.5) pump();          // anywhere counts, so nobody can miss
    },
    onUp(p) { buttons.up(p); },
    onKey(key) {
      if (key !== ' ' && key !== 'Enter') return;
      if (!buttons.items[0].hidden) buttons.items[0].run();
      else if (burstT < 0 && t > 0.5) pump();
    },

    update(dt) {
      t += dt;
      shake.update(dt); squash.update(dt); particles.update(dt); buttons.update(dt);
      updateMoney(dt);
      if (burstT < 0) return;
      burstT += dt;
      if (burstT > RAIN.from && burstT < RAIN.to) {
        rainClock -= dt;
        while (rainClock < 0) { rainClock += RAIN.every; addMoney(rand(60, W - 60), -60, rand(-80, 80), rand(0, 200), Math.random() < 0.4); }
      }
      if (!fanfare && burstT > 0.45) { fanfare = true; sound.play('day_complete'); }
      buttons.items[0].hidden = burstT < SLIP_AT + 0.5;
    },

    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      drawBackdrop(g);
      shake.apply(g);

      if (burstT < 0) {
        drawEnvelope(g);
        if (t > 0.9) drawDisplayText(g, 'TAP!', 840, 650, { size: 64, scale: 1 + Math.sin(t * 9) * 0.08, rot: 0.08 });
      } else {
        // What's left of the envelope drops away.
        const drop = ease.inQuad(clamp((burstT - 0.15) / 0.8, 0, 1));
        if (drop < 1) drawSprite(g, 'ui/pay_envelope_torn', ENVELOPE.x, ENVELOPE.y + 40 + drop * 480, { rot: drop * 0.4, scale: 1.1 });
      }

      for (const m of money) drawSprite(g, m.coin ? 'ui/pay_coin' : 'ui/pay_note', m.x, m.y, {
        rot: m.rot, scaleX: m.size, scaleY: m.size * (m.resting || m.coin ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(m.sway))),
      });
      // The headline stays in front of the money, until the payslip takes its place.
      const slam = ease.outBack(clamp(t / 0.35, 0, 1));
      const headY = burstT < 0 ? 150 : lerp(150, 250, ease.outCubic(clamp(burstT / 0.3, 0, 1)));
      if (burstT < SLIP_AT) {
        drawDisplayText(g, 'PAYDAY!', W / 2, headY, { size: 150 * (burstT < 0 ? 1 : 1.15), fill: '#FFC93C', rot: -0.05, scale: slam + (1 - slam) * 3, alpha: clamp(t / 0.15, 0, 1), shadow: 9 });
      }
      particles.draw(g);
      if (burstT >= 0) drawPayslip(g);
      buttons.draw(g);
      if (burstT >= 0 && burstT < 0.18) { g.fillStyle = `rgba(255,255,255,${0.8 * (1 - burstT / 0.18)})`; g.fillRect(0, 0, W, H); }
      shake.restore(g);
    },
  };

  // Live state for automated tests (dev mode only).
  if (dev.enabled) {
    window.__payday = {
      get taps() { return taps; }, get burst() { return burstT; }, get count() { return money.length; },
      get resting() { return money.filter((m) => m.resting).length; }, get button() { return !buttons.items[0].hidden; },
    };
  }

  return screen;
}
