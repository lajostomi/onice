// Title screen. BADGE IN → (first time: the microphone question) → badge reader → day select.

import { LOGICAL_W, LOGICAL_H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createSquash, boil, settings, shake } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { sound } from '../engine/sound.js';
import { dev } from '../engine/dev.js';
import { createBadgeIn } from './badge-in.js';
import { createDaySelect } from './day-select.js';
import { createMicAsk } from './mic-ask.js';
import { mic } from '../engine/mic.js';
import { nav } from '../engine/nav.js';

export function createTitle() {
  let t = 0;
  const squash = createSquash();
  const start = () => {
    sound.play('ui_start');
    // Dev mode can jump straight past the badge reader.
    const next = () => nav.go(dev.enabled && dev.skipBadge ? createDaySelect() : createBadgeIn());
    // First start: ask about the microphone now, so no prompt ever interrupts a game.
    if (mic.shouldAsk()) nav.go(createMicAsk(next));
    else next();
  };
  // Settings, kept in the browser. SOUND steps through loud → quiet → off.
  const soundLabel = () => (sound.muted ? 'SOUND: OFF' : sound.volume > 0.5 ? 'SOUND: LOUD' : 'SOUND: QUIET');
  const shakeLabel = () => (settings.reduceShake ? 'SHAKE: LESS' : 'SHAKE: FULL');
  const setting = { quiet: true, size: 28, w: 220, h: 66, y: 690 };
  const buttons = createButtons([
    { label: 'BADGE IN', x: 380, y: 548, run: start },
    { ...setting, label: soundLabel(), x: 260, run() {
      if (sound.muted) { sound.setMuted(false); sound.setVolume(0.8); } else if (sound.volume > 0.5) sound.setVolume(0.35); else sound.setMuted(true);
      this.label = soundLabel(); sound.play('success_jingle', { vol: 0.7 });
    } },
    { ...setting, label: shakeLabel(), x: 500, run() { settings.setReduceShake(!settings.reduceShake); this.label = shakeLabel(); shake.add(18); } },
  ]);
  return {
    background: '#FFC93C',
    onDown(p) { if (!buttons.down(p)) { squash.hit(0.6); } },
    onUp(p) { buttons.up(p); },
    onKey(key) { if (key === ' ' || key === 'Enter') start(); },
    update(dt) { t += dt; squash.update(dt); buttons.update(dt); shake.update(dt); },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      shake.apply(g);
      const bob = Math.sin(t * 2) * 6, logo = boil(t, 1), me = boil(t, 2);
      drawSprite(g, 'ui/title_logo', LOGICAL_W / 2 + logo.dx, 230 + bob + logo.dy, { scaleX: squash.sx, scaleY: squash.sy, rot: Math.sin(t * 1.3) * 0.02 + logo.rot });
      drawSprite(g, 'ui/worker_idle', 820 + me.dx, 740, { scaleX: squash.sx, scaleY: squash.sy, rot: me.rot });
      buttons.draw(g);
      drawBodyText(g, 'Tap BADGE IN (or press Space)', 380, 628, { align: 'center', size: 22 });
      if (dev.enabled) drawBodyText(g, 'dev mode on — see the DEV panel, top left', 380, 432, { align: 'center', size: 18, weight: 500 });
      shake.restore(g);
    },
  };
}
