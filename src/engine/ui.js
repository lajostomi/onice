// Shared canvas buttons (uses the ui/button_start sprite, label drawn in the display font).
// Usage: const buttons = createButtons([{ label: 'START', x: 512, y: 600, run: () => … }]);
//        in the screen: onDown → buttons.down(p), onUp → buttons.up(p), update → buttons.update(dt), draw → buttons.draw(g)

import { drawSprite } from './sprites.js';
import { drawDisplayText } from './text.js';
import { sound } from './sound.js';

export function createButtons(list) {
  const items = list.map((b) => ({ w: 320, h: 100, pressed: false, pop: 0, t: Math.random() * 6, ...b }));
  const inside = (b, p) => Math.abs(p.x - b.x) <= b.w / 2 && Math.abs(p.y - b.y) <= b.h / 2;
  return {
    items,
    update(dt) { for (const b of items) { b.t += dt; b.pop = Math.max(0, b.pop - dt * 4); } },
    down(p) {
      let hit = false;
      for (const b of items) if (!b.hidden && inside(b, p)) { b.pressed = true; hit = true; }
      return hit;
    },
    up(p) {
      for (const b of items) {
        if (b.pressed && !b.hidden && inside(b, p)) { b.pop = 1; sound.play('ui_tap'); b.run?.(); }
        b.pressed = false;
      }
    },
    draw(g) {
      for (const b of items) {
        if (b.hidden) continue;
        const idle = 1 + Math.sin(b.t * 3) * 0.015;                      // gentle breathing
        const press = b.pressed ? 0.93 : 1;
        const s = idle * press * (1 + b.pop * 0.08);        // pop = little bounce after a click
        drawSprite(g, 'ui/button_start', b.x, b.y, { scaleX: s * (b.w / 320), scaleY: s * (b.h / 100) });
        drawDisplayText(g, b.label, b.x - 2, b.y - 4, { size: b.size ?? 46, scale: s, rot: -0.02 });
      }
    },
  };
}
