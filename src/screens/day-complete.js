// Shown at 17:00 after the 15th game. Unlocks the next day (the runner already saved that).

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createParticles, createSquash, ease, shake, boil } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { sound } from '../engine/sound.js';
import { nav } from '../engine/nav.js';
import { DAY_NAMES, GAMES_PER_DAY, clockLabel } from '../engine/session.js';
import { startDay } from './runner.js';
import { createTitle } from './title.js';

export function createDayComplete(s) {
  const particles = createParticles();
  const squash = createSquash();
  let t = 0, stamped = false, sparkleTimer = 0;
  const buttons = createButtons([
    // The main action sits on the right; going back to the title is a quiet second choice.
    { label: 'TITLE', x: 190, y: 660, run: () => nav.go(createTitle()), quiet: true, size: 32, w: 200, h: 72 },
    { label: 'NEXT DAY', x: 480, y: 660, run: () => startDay(s.day + 1) },
  ]);

  return {
    background: '#3DDC97',
    enter() { sound.play('day_complete'); },
    onDown(p) { buttons.down(p); },
    onUp(p) { buttons.up(p); },
    update(dt) {
      t += dt; shake.update(dt); squash.update(dt); particles.update(dt); buttons.update(dt);
      if (!stamped && t > 0.6) { stamped = true; sound.play('stamp_thunk'); shake.add(14); squash.hit(1); particles.burst(505, 440, { kind: 'star', count: 14 }); }
      sparkleTimer -= dt;
      if (sparkleTimer < 0 && t > 0.8) { sparkleTimer = 0.35; particles.burst(Math.random() < 0.3 ? 100 + Math.random() * 150 : 760 + Math.random() * 190, 130 + Math.random() * 150, { kind: 'sparkle', count: 3, speed: 90, life: 0.8 }); }
    },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      shake.apply(g);
      const pop = ease.outBack(Math.min(1, t / 0.5));
      const wob = boil(t, 4);
      drawSprite(g, 'ui/day_banner', W / 2 + wob.dx, 105 + wob.dy, { scale: pop, rot: wob.rot });
      drawDisplayText(g, DAY_NAMES[s.day - 1].toUpperCase(), W / 2, 99, { size: 76, scale: pop, rot: -0.02 });
      drawDisplayText(g, 'DAY COMPLETE', W / 2, 205, { size: 62, fill: '#FFC93C', rot: 0.03, scale: pop, shadow: 6 });
      drawDisplayText(g, clockLabel(s.clock), W / 2, 270, { size: 36 });

      // Stats card (the DONE stamp lands on its right half, clear of the text)
      g.fillStyle = '#1A1A1A'; g.beginPath(); g.roundRect(78, 338, 550, 240, 24); g.fill();
      g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6;
      g.beginPath(); g.roundRect(70, 330, 550, 240, 24); g.fill(); g.stroke();
      drawBodyText(g, `Tasks done: ${s.stats.wins} / ${GAMES_PER_DAY}`, 105, 405, { size: 28 });
      drawBodyText(g, `Coffee left: ${s.coffees} / 3`, 105, 455, { size: 28 });
      drawBodyText(g, s.day < 5 ? `${DAY_NAMES[s.day]} unlocked.` : 'Weekend unlocked.', 105, 535, { size: 24, weight: 500 });
      if (stamped) drawSprite(g, 'ui/stamp_done', 505, 440, { scaleX: 1.05 * squash.sx, scaleY: 1.05 * squash.sy, rot: -0.15 });

      drawSprite(g, 'ui/worker_happy', 860, 735, { scale: 1.3 + Math.sin(t * 6) * 0.01, rot: Math.sin(t * 4) * 0.03 });
      buttons.draw(g);
      particles.draw(g);
      shake.restore(g);
    },
  };
}
