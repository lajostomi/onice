// TEMPORARY screen for step 1: proves scaling, input and the loop work.
// A circle bounces around and chases the pointer; every tap is counted.
// Replaced by the style-sheet screen in step 2.

import { LOGICAL_W, LOGICAL_H } from '../engine/input.js';

const COLOURS = ['#2E86FF', '#FFC93C', '#3DDC97', '#FF4B3E', '#7B5CFF', '#FF77C8'];

export function createTestScreen(input) {
  let taps = 0;
  let colourIndex = 0;
  const ball = { x: 300, y: 300, vx: 260, vy: 190, r: 48, squash: 0 };

  return {
    // The letterbox bars are painted with this colour.
    get background() { return COLOURS[colourIndex]; },

    onDown(p) {
      taps++;
      colourIndex = (colourIndex + 1) % COLOURS.length;
      ball.squash = 1;                     // little squash & stretch on every tap
      ball.x = p.x; ball.y = p.y;
    },

    update(dt) {
      // Drift gently toward the pointer while it's pressed, otherwise just bounce.
      if (input.pointer.down) {
        ball.vx += (input.pointer.x - ball.x) * 6 * dt;
        ball.vy += (input.pointer.y - ball.y) * 6 * dt;
        ball.vx *= 0.96; ball.vy *= 0.96;
      }
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.x < ball.r || ball.x > LOGICAL_W - ball.r) { ball.vx *= -1; ball.x = Math.min(Math.max(ball.x, ball.r), LOGICAL_W - ball.r); }
      if (ball.y < ball.r || ball.y > LOGICAL_H - ball.r) { ball.vy *= -1; ball.y = Math.min(Math.max(ball.y, ball.r), LOGICAL_H - ball.r); }
      ball.squash = Math.max(0, ball.squash - dt * 3);
    },

    draw(g) {
      g.fillStyle = this.background;
      g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Safe-zone guide: important UI stays inside this 40 px margin.
      g.setLineDash([12, 10]);
      g.strokeStyle = 'rgba(26,26,26,0.35)';
      g.lineWidth = 3;
      g.strokeRect(40, 40, LOGICAL_W - 80, LOGICAL_H - 80);
      g.setLineDash([]);

      // The ball, with thick outline in the project's doodle style.
      const s = ball.squash;
      g.save();
      g.translate(ball.x, ball.y);
      g.scale(1 + 0.35 * s, 1 - 0.3 * s);
      g.fillStyle = '#FFFDF6';
      g.strokeStyle = '#1A1A1A';
      g.lineWidth = 6;
      g.beginPath(); g.arc(0, 0, ball.r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#1A1A1A';
      g.beginPath(); g.arc(-14, -8, 7, 0, Math.PI * 2); g.arc(14, -8, 7, 0, Math.PI * 2); g.fill();
      g.restore();

      // Tap counter + info (placeholder font until step 2).
      g.fillStyle = '#1A1A1A';
      g.textAlign = 'center';
      g.font = '900 120px "Trebuchet MS", system-ui, sans-serif';
      g.fillText(String(taps), LOGICAL_W / 2, LOGICAL_H / 2 + 40);
      g.font = '700 28px "Trebuchet MS", system-ui, sans-serif';
      g.fillText('TAPS — tap or drag anywhere (skeleton test screen)', LOGICAL_W / 2, LOGICAL_H / 2 + 90);

      // Pointer position readout, handy to check coordinate conversion.
      const p = input.pointer;
      g.textAlign = 'left';
      g.font = '600 22px monospace';
      g.fillText(`pointer ${Math.round(p.x)}, ${Math.round(p.y)}  ${p.down ? 'DOWN' : 'up'}`, 60, 80);
    },
  };
}
