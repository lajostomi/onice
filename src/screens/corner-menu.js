// The corner button, on every screen, and the panel it opens: sound, screen shake, pause and quit.
// While the panel is open the screen underneath is frozen (no updates, no input, game sounds silent).
//
// A screen can say:  pausable: true   it has something to pause (the button shows ‖, the panel says PAUSED)
//                    isHome: true     it IS the title, so there is no "quit to title"
//                    onPause() / onResume()   optional, called around the freeze

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { settings } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { sound } from '../engine/sound.js';
import { nav } from '../engine/nav.js';
import { createTitle } from './title.js';

export const CORNER = { x: 948, y: 64, size: 68 };

const soundLabel = () => (sound.muted ? 'SOUND: OFF' : sound.volume > 0.5 ? 'SOUND: LOUD' : 'SOUND: QUIET');
const shakeLabel = () => (settings.reduceShake ? 'SHAKE: LESS' : 'SHAKE: FULL');
const onButton = (p) => Math.abs(p.x - CORNER.x) <= CORNER.size / 2 + 6 && Math.abs(p.y - CORNER.y) <= CORNER.size / 2 + 6;

/** `current()` returns the screen underneath. */
export function createCornerMenu(current) {
  let buttons = null;            // set while the panel is open
  let pressed = false, sure = false;
  const heldKeys = new Set();    // keys let go while the panel was open
  let holding = false, heldUp = null;   // a finger the screen is still waiting to see lifted

  const open = () => {
    if (buttons) return;
    const screen = current();
    sure = false;
    screen.onPause?.();
    sound.setPaused(true);
    sound.play('ui_tap', { ui: true });
    const row = { quiet: true, x: W / 2, w: 380, h: 72, size: 32 };
    buttons = createButtons([
      { label: screen.pausable ? 'RESUME' : 'CLOSE', x: W / 2, y: 280, w: 380, h: 96, run: close },
      { ...row, y: 390, label: soundLabel(), run() {
        if (sound.muted) { sound.setMuted(false); sound.setVolume(0.8); } else if (sound.volume > 0.5) sound.setVolume(0.35); else sound.setMuted(true);
        this.label = soundLabel(); sound.play('success_jingle', { vol: 0.7, ui: true });
      } },
      { ...row, y: 478, label: shakeLabel(), run() { settings.setReduceShake(!settings.reduceShake); this.label = shakeLabel(); } },
      { ...row, y: 590, label: 'QUIT TO TITLE', hidden: !!screen.isHome, run() {
        // Quitting in the middle of a day throws the day away, so that takes a second tap.
        if (screen.pausable && !sure) { sure = true; this.label = 'TAP AGAIN TO QUIT'; return; }
        close(false);
        nav.go(createTitle());
      } },
    ], { ui: true });
  };

  /** `resume` false: the screen is about to be replaced, so it isn't woken up. */
  function close(resume = true) {
    if (!buttons) return;
    buttons = null;
    sound.setPaused(false);
    if (resume !== false) {
      current().onResume?.();
      for (const key of heldKeys) current().onKeyUp?.(key);
      if (heldUp) current().onUp?.(heldUp);
    }
    heldKeys.clear(); heldUp = null;
  }

  return {
    get isOpen() { return !!buttons; },
    open, close,
    /** These return true when the menu used the input, so the screen underneath must not see it. */
    down(p) {
      if (buttons) { buttons.down(p); return true; }
      pressed = onButton(p);
      holding = !pressed;
      return pressed;
    },
    move() { return !!buttons || pressed; },
    up(p) {
      // Paused while the screen was being touched (P, or the iPad turned): it hears about the lift on resume.
      if (holding) { holding = false; if (!buttons) return false; heldUp = p; return true; }
      if (buttons) { buttons.up(p); return true; }
      if (!pressed) return false;
      pressed = false;
      if (onButton(p)) open();
      return true;
    },
    key(key) {
      if (key === 'Escape' || key.toLowerCase() === 'p') { if (buttons) close(); else open(); return true; }
      if (!buttons) return false;
      if (key === ' ' || key === 'Enter') close();
      return true;
    },
    keyUp(key) { if (!buttons) return false; heldKeys.add(key); return true; },
    update(dt) { buttons?.update(dt); },
    draw(g) {
      if (!buttons) {
        drawSprite(g, current().pausable ? 'ui/btn_pause' : 'ui/btn_menu', CORNER.x, CORNER.y, { scale: pressed ? 0.9 : 1 });
        return;
      }
      const screen = current();
      g.fillStyle = 'rgba(26,26,26,0.7)'; g.fillRect(0, 0, W, H);
      const height = screen.isHome ? 450 : 560;
      g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(W / 2 - 270, 100, 540, height, 32); g.fill(); g.stroke();
      drawDisplayText(g, screen.pausable ? 'PAUSED' : 'SETTINGS', W / 2, 172, { size: 80, fill: '#FFC93C', rot: -0.03 });
      buttons.draw(g);
      if (sure) drawBodyText(g, 'This day starts over next time.', W / 2, 648, { align: 'center', size: 22, weight: 500 });
    },
  };
}
