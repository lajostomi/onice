// Placeholder title screen for step 2. The real one (with a Start button) arrives in step 3.

import { LOGICAL_W, LOGICAL_H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createSquash } from '../engine/fx.js';
import { sound } from '../engine/sound.js';

export function createTitle() {
  let t = 0;
  const squash = createSquash();
  return {
    background: '#FFC93C',
    onDown() { squash.hit(1); sound.play('ui_tap'); },
    update(dt) { t += dt; squash.update(dt); },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      const bob = Math.sin(t * 2) * 6;
      drawSprite(g, 'ui/title_logo', LOGICAL_W / 2, 230 + bob, { scaleX: squash.sx, scaleY: squash.sy, rot: Math.sin(t * 1.3) * 0.02 });
      drawSprite(g, 'ui/worker_idle', 820, 740, { scaleX: squash.sx, scaleY: squash.sy });
      drawDisplayText(g, 'work in progress', 380, 470, { size: 48, rot: -0.04 });
      drawBodyText(g, 'Open  /?dev=style  to see every sprite and sound', 380, 530, { align: 'center', size: 22 });
    },
  };
}
