// Badge in: hold your magnet card over the front camera, or press the button.
// The camera picture is never shown; a card reader illustration reacts to how dark it gets.

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createParticles, createSquash, ease, clamp, lerp, shake } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { drawBackdrop } from '../engine/theme.js';
import { watchCamera, cameraSupported } from '../engine/camera.js';
import { sound } from '../engine/sound.js';
import { dev } from '../engine/dev.js';
import { nav } from '../engine/nav.js';
import { createDaySelect } from './day-select.js';

const READER = { x: 512, y: 400, scale: 1.3 };
const LIGHT_Y = READER.y - 70 * READER.scale;    // the lights sit in the reader's dark window
const LEAVE_AFTER = 1.1;                          // s of "Access granted" before moving on
const FALLBACK_AFTER = 1.8;                       // s of reading why the camera failed
const HINT_AFTER = 10;                            // s of watching before suggesting the button

export function createBadgeIn() {
  const particles = createParticles();
  const squash = createSquash();
  let t = 0, state = 'idle';       // idle → camera → granted   (or failed → granted)
  let since = 0, camera = null, reading = null, near = 0;

  const buttons = createButtons([
    { label: 'USE BADGE READER', x: 345, y: 668, w: 450, h: 92, size: 40, run: useReader },
    { label: 'BADGE IN MANUALLY', x: 775, y: 668, w: 330, h: 80, size: 28, quiet: true, run: manual },
  ]);
  const [readerButton, manualButton] = buttons.items;
  if (!cameraSupported()) { readerButton.hidden = true; manualButton.x = W / 2; }

  function go(next) { state = next; since = 0; }

  function useReader() {
    if (state !== 'idle') return;
    go('camera');
    readerButton.hidden = true; manualButton.x = W / 2;
    camera = watchCamera({
      onCovered: grant,
      onError: () => { go('failed'); sound.play('badge_beep_error'); },
    });
  }

  function manual() { if (state !== 'granted') grant(); }

  function grant() {
    camera?.stop();
    go('granted');
    near = 1;
    manualButton.hidden = true; readerButton.hidden = true;
    sound.play('badge_beep_ok'); shake.add(8); squash.hit(0.8);
    particles.burst(READER.x, LIGHT_Y, { kind: 'star', count: 16, speed: 520, life: 0.7 });
  }

  /** What the line under the reader says. */
  function message() {
    if (state === 'granted') return 'Welcome back.';
    if (state === 'failed') return 'No camera. Badging you in by hand…';
    if (state === 'idle') return cameraSupported() ? 'Your office magnet card works here.' : 'The camera needs a secure page. Use the button.';
    if (!reading || reading.phase === 'asking') return 'Waiting for the camera…';
    if (reading.phase === 'warming') return 'Hold on… keep the camera clear.';
    if (reading.phase === 'too-dim') return 'Too dark to read the card. Use the button.';
    if (reading.held > 0) return 'Reading…';
    return since > HINT_AFTER ? 'Not reading? The button below always works.' : 'Cover the lens completely.';
  }

  return {
    background: '#5CCBFF',
    onDown(p) { buttons.down(p); },
    onUp(p) { buttons.up(p); },
    onKey(key) { if (key === ' ' || key === 'Enter') manual(); },
    destroy() { camera?.stop(); particles.clear(); },

    update(dt) {
      t += dt; since += dt;
      shake.update(dt); squash.update(dt); particles.update(dt); buttons.update(dt);
      reading = state === 'camera' ? camera.read() : reading;
      // 0 = bright, 1 = covered: how close the card seems to be.
      let target = 0;
      if (state === 'camera' && reading?.phase === 'watching') {
        target = clamp((reading.baseline - reading.light) / Math.max(1, reading.baseline - reading.threshold), 0, 1);
      }
      if (state !== 'granted') near += (target - near) * Math.min(1, dt * 12);
      if (state === 'failed' && since >= FALLBACK_AFTER) grant();
      if (state === 'granted' && since >= LEAVE_AFTER) nav.go(createDaySelect());
    },

    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      drawBackdrop(g);
      shake.apply(g);
      const pop = ease.outBack(Math.min(1, t / 0.4));
      const done = state === 'granted';
      drawDisplayText(g, done ? 'ACCESS GRANTED' : 'BADGE IN', W / 2, 104, { size: done ? 96 : 110, fill: done ? '#3DDC97' : '#FFC93C', rot: -0.04, scale: pop, shadow: 8 });

      if (!done) {
        // Where to hold the card: a lens at the top edge, with an arrow to it.
        drawDisplayText(g, 'Hold your card over the camera ●', W / 2, 194, { size: 36 });
        if (state === 'camera') {
          const bob = Math.sin(t * 6) * 6;
          g.save(); g.strokeStyle = '#1A1A1A'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
          g.beginPath(); g.moveTo(830, 120 + bob); g.lineTo(830, 54 + bob); g.moveTo(808, 78 + bob); g.lineTo(830, 54 + bob); g.lineTo(852, 78 + bob); g.stroke(); g.restore();
          drawBodyText(g, 'lens: top or side edge', 830, 150, { align: 'center', size: 22 });
        }
      }

      drawSprite(g, 'ui/badge_reader', READER.x, READER.y, { scaleX: READER.scale * squash.sx, scaleY: READER.scale * squash.sy });
      // The light blinks faster as the card gets closer; green once accepted.
      const blink = done || near > 0.95 || Math.sin(t * (4 + near * 30)) > -0.3;
      if (blink) drawSprite(g, done ? 'ui/badge_reader_light_green' : 'ui/badge_reader_light_red', READER.x, LIGHT_Y, { scale: READER.scale * (1 + near * 0.35) });

      // Your card: waits beside the reader, slides in as the lens darkens.
      const k = ease.outCubic(near);
      const cardX = lerp(800, 668, k), cardY = lerp(430, 400, k) + (done ? 0 : Math.sin(t * 2.4) * 10 * (1 - k));
      drawSprite(g, 'ui/badge_card', cardX, cardY, { scale: 1.05, rot: lerp(0.18, -0.06, k) });

      drawDisplayText(g, message(), W / 2, 592, { size: 32 });
      buttons.draw(g);
      particles.draw(g);
      if (!done) drawBodyText(g, 'Only brightness is measured. Nothing is shown, saved or sent.', W / 2, 738, { align: 'center', size: 20, weight: 500 });

      // Dev mode: live numbers for tuning with a real card.
      if (dev.enabled && reading) {
        g.fillStyle = 'rgba(26,26,26,0.85)'; g.fillRect(40, 250, 250, 150);
        const rows = [['light', reading.light], ['baseline', reading.baseline], ['covered below', reading.threshold]];
        rows.forEach(([label, value], i) => drawBodyText(g, `${label}: ${value.toFixed(0)}`, 56, 282 + i * 30, { size: 22, fill: '#FFFDF6' }));
        drawBodyText(g, `${reading.phase}  held ${(reading.held * 100).toFixed(0)}%`, 56, 380, { size: 20, fill: '#3DDC97' });
      }
      shake.restore(g);
    },
  };
}
