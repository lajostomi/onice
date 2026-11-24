// Friday 17:00: the week is over. (Placeholder ending; a proper one comes later.)

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createParticles, ease, shake } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { sound } from '../engine/sound.js';
import { nav } from '../engine/nav.js';
import { createTitle } from './title.js';

export function createWeekend(s) {
  const particles = createParticles();
  let t = 0, confetti = 0;
  const buttons = createButtons([{ label: 'TITLE', x: W / 2, y: 690, run: () => nav.go(createTitle()), size: 40 }]);
  return {
    background: '#FFC93C',
    enter() { sound.play('weekend'); },
    onDown(p) { buttons.down(p); },
    onUp(p) { buttons.up(p); },
    update(dt) {
      t += dt; shake.update(dt); particles.update(dt); buttons.update(dt);
      confetti -= dt;
      if (confetti < 0) { confetti = 0.12; particles.burst(Math.random() * W, -20, { kind: Math.random() < 0.5 ? 'star' : 'sparkle', count: 2, speed: 60, gravity: 260, life: 2.2 }); }
    },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      const pop = ease.outBack(Math.min(1, t / 0.6));
      drawDisplayText(g, 'WEEKEND!', W / 2, 130, { size: 150, fill: '#FF77C8', rot: -0.05, scale: pop, shadow: 8 });
      drawBodyText(g, `You survived the week. Tasks done on Friday: ${s.stats.wins}/15`, W / 2, 230, { align: 'center', size: 28 });
      drawSprite(g, 'ui/worker_weekend', W / 2, 640, { scale: 1.15, rot: Math.sin(t * 5) * 0.04 });
      particles.draw(g);
      buttons.draw(g);
    },
  };
}
