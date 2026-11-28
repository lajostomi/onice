// END THE CALL — hang up right after the host says "Great!".  (Thursday · gesture: timing)
//
// Same structure as wipe-monitor.js (and close to send-email.js). The host works through the goodbye;
// the moment "Great!" lands a short window opens. Late in the day there is a false "Grea…".

const CALL = { x: 512, y: 380 };
const HOST = { x: 300, y: 250, scale: 1.2 };
const BUBBLE = { x: 662, y: 250, w: 470, h: 130 };
const OTHERS = [['a', 300, 458], ['b', 512, 458], ['c', 724, 458]];
const BUTTON = { x: 512, y: 600, r: 105 };
const PERFECT = 0.15;
const FINISH = 0.6;

export default {
  id: 'end-call',
  title: 'End the Call',
  verb: 'HANG UP!',
  day: 4,
  gesture: 'timing',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#2B2D5E',
  sprites: ['end-call/call_window', 'end-call/caller_host', 'end-call/caller_a', 'end-call/caller_b', 'end-call/caller_c',
            'end-call/end_button', 'end-call/mug_cosy', 'ui/sticker_perfect', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['call_blah', 'call_great', 'hang_up_click', 'tile_blink', 'one_more_thing', 'success_jingle'],
  successLines: ['Freedom.', 'First one out. Champion.', 'That could have been an email.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: irregular pauses, a shorter window, and a fake-out ----
    const fakeOut = difficulty > 0.65;
    const greatAt = duration * (fakeOut ? rng.range(0.6, 0.7) : rng.range(0.45, 0.7));
    const windowLen = Math.min(lerp(0.9, 0.45, difficulty), duration - greatAt - 0.12);
    const jitter = () => rng.range(-0.08, 0.08) * difficulty;
    const script = [{ at: 0, say: 'Any other questions?' }];
    if (fakeOut) {
      script.push(
        { at: greatAt * (0.3 + jitter()), say: 'No?' },
        { at: greatAt * (0.52 + jitter()), say: 'Grea…' },
        { at: greatAt * 0.76, say: '…t question, Alex.' },
      );
    } else script.push({ at: greatAt * (0.55 + jitter() * 2), say: 'No?…' });
    script.push({ at: greatAt, say: 'GREAT!', great: true });

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, elapsed = 0;
    let line = -1, age = 0, openT = -1, reason = '', perfect = false, blinked = 0;
    const particles = fx.createParticles();
    const press = fx.createSquash(), talk = fx.createSquash();

    function lose(why, loud) {
      phase = 'fail'; endT = 0; reason = why;
      sound.play(loud ? 'one_more_thing' : 'hang_up_click');
      api.fail();
    }

    function hangUp() {
      if (phase !== 'play' || api.timeLeft() <= 0) return;
      press.hit(1);
      if (openT < 0) { lose('Leaving so soon?', true); return; }
      perfect = openT <= PERFECT;
      phase = 'win'; endT = 0;
      sound.play('hang_up_click'); fx.shake.add(8);
      api.win();
    }

    function bubble(g, say, great, pop) {
      g.save(); g.translate(BUBBLE.x, BUBBLE.y); g.scale(pop, pop);
      g.fillStyle = great ? '#3DDC97' : '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 7; g.lineJoin = 'round';
      const w = BUBBLE.w, h = BUBBLE.h, r = 44, l = -w / 2, top = -h / 2, tail = h / 2 - r;
      g.beginPath(); g.moveTo(l + r, top);                        // box and tail as one outline: no seam
      g.arcTo(-l, top, -l, -top, r); g.arcTo(-l, -top, l, -top, r); g.arcTo(l, -top, l, top, r);
      g.lineTo(l, tail); g.lineTo(l - 44, 8); g.lineTo(l, -tail);
      g.arcTo(l, top, -l, top, r); g.closePath(); g.fill(); g.stroke();
      g.restore();
      if (great) text.drawDisplayText(g, say, BUBBLE.x, BUBBLE.y, { size: 84, fill: '#FFC93C', scale: pop });
      else {
        g.save(); g.fillStyle = '#1A1A1A'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 38px ${text.BODY_FONT}`;
        g.translate(BUBBLE.x, BUBBLE.y); g.scale(pop, pop); g.fillText(say, 0, 0); g.restore();
      }
    }

    // A caller tile; `off` 0..1 collapses it like a screen switching off.
    function tile(g, name, x, y, scale, off, bob) {
      if (off >= 1) { g.fillStyle = '#11111A'; g.beginPath(); g.roundRect(x - 115 * scale, y - 85 * scale, 230 * scale, 170 * scale, 14); g.fill(); return; }
      draw(g, 'end-call/' + name, x, y + bob, { scaleX: scale * (1 + off * 0.1), scaleY: scale * Math.max(0.04, 1 - off) });
    }

    function drawCall(g, squashX, squashY) {
      g.save(); g.translate(CALL.x, CALL.y); g.scale(squashX, squashY); g.translate(-CALL.x, -CALL.y);
      draw(g, 'end-call/call_window', CALL.x, CALL.y);
      const off = (i) => (phase === 'win' ? clamp((endT - 0.03 - i * 0.055) / 0.07, 0, 1) : 0);
      tile(g, 'caller_host', HOST.x, HOST.y, HOST.scale * talk.sy, off(3), 0);
      OTHERS.forEach(([who, x, y], i) => tile(g, 'caller_' + who, x, y, 0.84, off(i), Math.sin(t * 2 + i * 2) * 3));
      if (line >= 0 && phase !== 'win') {
        const l = script[line];
        const say = phase === 'fail' && openT >= 0 ? script[line].say : l.say;
        bubble(g, say, !!l.great && phase === 'play', ease.outBack(clamp(age / 0.14, 0, 1)));
      }
      if (openT >= 0 && phase === 'play') {                      // the button glows while the window is open
        const grow = 10 + Math.sin(t * 30) * 6;
        g.save(); g.strokeStyle = '#3DDC97'; g.lineWidth = 12; g.beginPath(); g.arc(BUTTON.x, BUTTON.y, 72 + grow, 0, Math.PI * 2); g.stroke(); g.restore();
      }
      draw(g, 'end-call/end_button', BUTTON.x, BUTTON.y, { scaleX: press.sx, scaleY: press.sy });
      g.restore();
    }

    return {
      // for tests / the dev tools
      get isOpen() { return openT >= 0; },
      get said() { return line >= 0 ? script[line].say : ''; },
      get timing() { return { greatAt, windowLen }; },

      update(dt) {
        t += dt; age += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); press.update(dt); talk.update(dt);
        const left = api.timeLeft();
        if (phase === 'play' && left > 0) {
          elapsed = duration - left;
          while (line + 1 < script.length && elapsed >= script[line + 1].at) {
            line++; age = 0; talk.hit(0.35);
            if (script[line].great) sound.play('call_great');
            else sound.play('call_blah', { pitch: 0.9 + line * 0.08 });
          }
          if (elapsed >= greatAt) {
            openT = openT < 0 ? 0 : openT + dt;
            if (openT > windowLen) { age = 0; script[line] = { say: 'Actually, one more thing' }; lose('Trapped!', true); }
          }
        }
        if (phase === 'win') {
          while (blinked < 4 && endT >= 0.03 + blinked * 0.055) { sound.play('tile_blink', { pitch: 1.4 - blinked * 0.2 }); blinked++; }
        }
      },

      draw(g) {
        if (phase === 'win') {
          // The window collapses to a line, then a dot, like an old TV.
          const a = clamp((endT - 0.24) / 0.1, 0, 1), b = clamp((endT - 0.34) / 0.08, 0, 1);
          if (b < 1) drawCall(g, 1 - b, Math.max(0.012, 1 - ease.inQuad(a)));
          const k = ease.outBack(clamp((endT - 0.36) / 0.18, 0, 1));
          if (k > 0) {
            draw(g, 'end-call/mug_cosy', 512, 330, { scale: k * 1.25 });
            text.drawDisplayText(g, 'You left the meeting', 512, 500, { size: 66, fill: '#FFC93C', scale: k, rot: -0.04, shadow: 7 });
            if (perfect) draw(g, 'ui/sticker_perfect', 790, 270, { scale: k * 1.1, rot: -0.15 });
          }
        } else {
          drawCall(g, 1, 1);
          if (phase === 'fail') text.drawDisplayText(g, reason, 512, 94, { size: 82, fill: '#FF4B3E', rot: -0.05, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 7 });
        }
        particles.draw(g);
      },

      pointerDown(p) { if (Math.hypot(p.x - BUTTON.x, p.y - BUTTON.y) <= BUTTON.r) hangUp(); },
      keyDown() { hangUp(); },
      pointerMove() {}, pointerUp() {},
      destroy() { particles.clear(); },
    };
  },
};
