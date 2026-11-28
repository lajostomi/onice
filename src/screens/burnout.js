// Out of coffee. Sad trombone, smoking worker, retry the day.

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createParticles, ease, shake, boil } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { sound } from '../engine/sound.js';
import { nav } from '../engine/nav.js';
import { DAY_NAMES, clockLabel, GAMES_PER_DAY } from '../engine/session.js';
import { startDay } from './runner.js';
import { createTitle } from './title.js';

export function createBurnout(s) {
  const particles = createParticles();
  let t = 0, smoke = 0;
  const buttons = createButtons([
    // Same order as the day complete screen: quiet Title on the left, the main action on the right.
    { label: 'TITLE', x: 337, y: 612, run: () => nav.go(createTitle()), quiet: 'light', size: 32, w: 200, h: 72 },
    { label: 'RETRY DAY', x: 627, y: 612, run: () => startDay(s.day) },
  ]);

  return {
    background: '#7A5C4D',
    enter() { sound.play('burnout'); shake.add(10); },
    onDown(p) { buttons.down(p); },
    onUp(p) { buttons.up(p); },
    update(dt) {
      t += dt; shake.update(dt); particles.update(dt); buttons.update(dt);
      smoke -= dt;
      if (smoke < 0) { smoke = 0.25; particles.burst(W / 2 + 10, 205, { kind: 'puff', count: 1, speed: 40, gravity: -90, life: 1.1, size: 0.5 }); }
    },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      shake.apply(g);
      const pop = ease.outBack(Math.min(1, t / 0.5));
      const wob = boil(t, 5, 1.6);
      drawSprite(g, 'ui/worker_burnt', W / 2 + wob.dx, 565 + wob.dy, { scale: 1.2, rot: Math.sin(t * 2) * 0.02 + wob.rot });
      particles.draw(g);
      // The title goes over the smoke; the small print sits at the bottom, well clear of it.
      drawDisplayText(g, 'BURNOUT', W / 2, 90, { size: 120, fill: '#FF4B3E', rot: -0.04, scale: pop, shadow: 8 });
      drawDisplayText(g, 'Out of coffee. It happens.', W / 2, 686, { size: 36, rot: 0.02 });
      drawBodyText(g, `${DAY_NAMES[s.day - 1]}, ${clockLabel(s.clock)} — task ${Math.min(s.gameIndex, GAMES_PER_DAY)} of ${GAMES_PER_DAY}`, W / 2, 728, { align: 'center', size: 26, fill: '#FFFDF6' });
      buttons.draw(g);
      shake.restore(g);
    },
  };
}
