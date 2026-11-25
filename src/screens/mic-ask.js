// "Use the microphone?" Shown once when the game starts, before the first day.
// (The badge-in screen in step 9 can hand over to this one.)

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createButtons } from '../engine/ui.js';
import { ease } from '../engine/fx.js';
import { mic } from '../engine/mic.js';

export function createMicAsk(next) {
  let t = 0, waiting = false, done = false;
  const finish = () => { if (!done) { done = true; next(); } };
  async function allow() {
    if (waiting || done) return;
    waiting = true;
    await mic.request();
    finish();
  }
  // Always works, even if the browser's prompt is left unanswered.
  function skip() { if (!done) { mic.decline(); finish(); } }
  const buttons = createButtons([
    { label: 'ALLOW', x: 330, y: 590, run: allow },
    { label: 'NO THANKS', x: 694, y: 590, run: skip, size: 40 },
  ]);

  function drawMic(g, x, y) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 3) * 0.06);
    g.strokeStyle = '#1A1A1A'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 72, 0.1, Math.PI - 0.1); g.moveTo(0, 72); g.lineTo(0, 112); g.moveTo(-42, 112); g.lineTo(42, 112); g.stroke();
    g.fillStyle = '#FF4B3E'; g.beginPath(); g.roundRect(-45, -85, 90, 130, 45); g.fill(); g.stroke();
    g.lineWidth = 5;
    for (const dy of [-50, -22, 6]) { g.beginPath(); g.moveTo(-24, dy); g.lineTo(24, dy); g.stroke(); }
    g.restore();
  }

  return {
    background: '#5CCBFF',
    onDown(p) { buttons.down(p); },
    onUp(p) { buttons.up(p); },
    onKey(key) { if (key === 'Enter') allow(); else if (key === 'Escape') skip(); },
    update(dt) { t += dt; buttons.update(dt); },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      const pop = ease.outBack(Math.min(1, t / 0.4));
      drawDisplayText(g, 'USE THE MIC?', W / 2, 120, { size: 100, fill: '#FFC93C', rot: -0.04, scale: pop, shadow: 8 });
      drawMic(g, W / 2, 300);
      drawBodyText(g, 'On Friday you can blow crumbs off a keyboard.', W / 2, 464, { align: 'center', size: 28 });
      drawBodyText(g, 'Only loudness is measured. Nothing is recorded or sent.', W / 2, 502, { align: 'center', size: 22, weight: 500 });
      buttons.draw(g);
      drawBodyText(g, waiting ? 'Waiting for your browser…' : 'You can play everything without it.', W / 2, 690, { align: 'center', size: 20, weight: 500 });
    },
  };
}
