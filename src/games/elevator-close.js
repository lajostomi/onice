// ELEVATOR CLOSE — jab the close button before the coworker gets in.  (Thursday · gesture: tap)
//
// Same structure as wipe-monitor.js. Every tap closes the doors one "notch"; stop tapping and they slide
// back. The coworker jogging closer is the timer. Late in the day an OPEN button sits beside CLOSE.

const DOOR = { left: 202, right: 722, mid: 462, top: 110, h: 560 };
const BUTTON_X = 874;
const HIT = 92;                    // tap radius (the art is 80)
const ARRIVE = 0.85;               // share of the timer after which the coworker is there
const TAPS_PER_SECOND = 4;         // never ask for more than this
const IDLE = 0.3;                  // s without a tap before the doors start sliding back
const LEAK = 1.5;                  // notches lost per idle second
const FINISH = 0.6;

export default {
  id: 'elevator-close',
  title: 'Elevator Close',
  verb: 'CLOSE!',
  day: 4,
  gesture: 'tap',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#1FA37A',
  sprites: ['elevator-close/lift_inside', 'elevator-close/door_panel', 'elevator-close/button_close', 'elevator-close/button_open',
            'elevator-close/coworker_jog', 'elevator-close/coworker_squash', 'ui/worker_idle', 'ui/worker_happy', 'ui/worker_sad',
            'ui/fx_sparkle', 'ui/fx_star', 'ui/fx_puff'],
  sounds: ['button_jab', 'doors_shut', 'elevator_ding', 'hold_the_door', 'success_jingle'],
  successLines: ['Alone at last.', 'You saw nothing. They saw nothing.', 'Small talk: dodged.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more taps (capped by the time there is), then an OPEN button that swaps places ----
    const arriveAt = duration * ARRIVE;
    const need = clamp(Math.round(lerp(5, 9, difficulty)), 3, Math.floor(arriveAt * TAPS_PER_SECOND));
    const withOpen = difficulty >= 0.65;
    const startSwapped = withOpen && rng.chance(0.5);
    const swapAt = withOpen ? arriveAt * rng.range(0.38, 0.55) : Infinity;
    const slots = withOpen ? [330, 520] : [425, 425];

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, elapsed = 0;
    let notches = 0, shown = 0, idle = 0, taps = 0, swapped = startSwapped, swapK = startSwapped ? 1 : 0;
    let dinged = false;
    const particles = fx.createParticles();
    const close = fx.createSquash(), open = fx.createSquash(), me = fx.createSquash();

    const closeY = () => lerp(slots[0], slots[1], swapK);
    const openY = () => lerp(slots[1], slots[0], swapK);

    function lose() {
      phase = 'fail'; endT = 0;
      sound.play('hold_the_door'); me.hit(1);
      api.fail();
    }

    function jab() {
      if (phase !== 'play') return;
      close.hit(1); taps++; idle = 0;
      notches = Math.min(need, notches + 1);
      sound.play('button_jab', { pitch: 1 + (notches / need) * 0.9 });
      if (notches >= need - 1e-6) {
        phase = 'win'; endT = 0;
        sound.play('doors_shut'); fx.shake.add(12); me.hit(0.8);
        api.win();
      }
    }

    function oops() {
      open.hit(1); idle = 0;
      notches = Math.max(0, notches - 2);
      sound.play('button_jab', { pitch: 0.55 });
    }

    function drawCoworker(g) {
      const near = clamp(elapsed / arriveAt, 0, 1);
      if (phase === 'fail') {
        const k = ease.outBack(clamp(endT / 0.22, 0, 1));
        draw(g, 'elevator-close/coworker_jog', DOOR.mid, 690, { scale: 1.15 + 0.25 * k });
        return;
      }
      const scale = lerp(0.34, 1.12, near);
      const bounce = Math.abs(Math.sin(t * 12)) * 16 * scale;
      draw(g, 'elevator-close/coworker_jog', DOOR.mid + Math.sin(t * 6) * 14, lerp(450, 680, near) - bounce, { scale, rot: Math.sin(t * 12) * 0.05 });
    }

    function drawDoors(g, closed) {
      const slide = (1 - closed) * 236;
      draw(g, 'elevator-close/door_panel', DOOR.left - slide, DOOR.top);
      draw(g, 'elevator-close/door_panel', DOOR.right + slide, DOOR.top, { flipX: true });
    }

    return {
      // for tests / the dev tools
      get need() { return need; },
      get notches() { return notches; },
      get arriveAt() { return arriveAt; },
      get buttons() { return { close: { x: BUTTON_X, y: closeY() }, open: withOpen ? { x: BUTTON_X, y: openY() } : null }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); close.update(dt); open.update(dt); me.update(dt);
        const left = api.timeLeft();
        if (phase === 'play' && left > 0) {
          elapsed = duration - left;
          idle += dt;
          if (idle > IDLE) notches = Math.max(0, notches - LEAK * dt);
          if (elapsed >= swapAt && swapped === startSwapped) { swapped = !startSwapped; sound.play('button_jab', { pitch: 1.8, vol: 0.4 }); }
          if (elapsed >= arriveAt) lose();
        }
        swapK = clamp(swapK + (swapped ? 1 : -1) * dt / 0.18, 0, 1);
        const target = phase === 'win' ? 1 : phase === 'fail' ? 0.12 : notches / need;
        shown += (target - shown) * Math.min(1, dt * (phase === 'win' ? 40 : 22));
        if (phase === 'win' && !dinged && endT >= 0.2) {
          dinged = true; sound.play('elevator_ding'); fx.shake.add(5);
          particles.burst(DOOR.mid, 140, { kind: 'star', count: 10, speed: 380, life: 0.5 });
          for (const y of [180, 640]) particles.burst(DOOR.mid, y, { kind: 'puff', count: 2, speed: 160, life: 0.4, gravity: 0, size: 0.6 });
        }
      },

      draw(g) {
        draw(g, 'elevator-close/lift_inside', 0, 0);
        // Out in the corridor: a bright floor so the coworker reads clearly.
        g.save(); g.beginPath(); g.rect(DOOR.left, DOOR.top, DOOR.right - DOOR.left, DOOR.h); g.clip();
        g.fillStyle = '#F4DFA6'; g.fillRect(DOOR.left, DOOR.top, DOOR.right - DOOR.left, DOOR.h);
        g.fillStyle = '#C9A266'; g.fillRect(DOOR.left, 450, DOOR.right - DOOR.left, 220);
        drawCoworker(g);
        drawDoors(g, shown);
        g.restore();

        // Floor indicator: goes up a floor when you get away.
        const gone = phase === 'win' && endT >= 0.24;
        text.drawDisplayText(g, gone ? '▲ 4' : '▲ 3', DOOR.mid, 55, { size: 40, fill: gone ? '#3DDC97' : '#FF4B3E', scale: gone ? ease.outBack(clamp((endT - 0.24) / 0.18, 0, 1)) : 1 });

        draw(g, 'elevator-close/button_close', BUTTON_X, closeY(), { scaleX: close.sx, scaleY: close.sy });
        if (withOpen) {
          draw(g, 'elevator-close/button_open', BUTTON_X + Math.sin(swapK * Math.PI) * 60, openY(), { scaleX: open.sx, scaleY: open.sy });
          text.drawDisplayText(g, 'OPEN', BUTTON_X + Math.sin(swapK * Math.PI) * 60, openY() + 94, { size: 30 });
        }

        // You, in the corner of the lift.
        const face = phase === 'win' ? 'ui/worker_happy' : phase === 'fail' ? 'ui/worker_sad' : 'ui/worker_idle';
        const slump = phase === 'win' ? ease.outCubic(clamp((endT - 0.25) / 0.25, 0, 1)) : 0;
        draw(g, face, 104, 690, { scaleX: 0.62 * me.sx, scaleY: 0.62 * me.sy * (1 - slump * 0.08), rot: slump * -0.06 });

        if (phase === 'win') {
          const k = ease.outBack(clamp((endT - 0.2) / 0.18, 0, 1));
          if (k > 0) {
            draw(g, 'elevator-close/coworker_squash', DOOR.mid, 560, { scaleX: 0.9 * k * (1 + (1 - k) * 0.3), scaleY: 0.9 * k });
            text.drawDisplayText(g, 'DING!', 300, 190, { size: 100, fill: '#FFC93C', rot: -0.12, scale: k, shadow: 7 });
          }
        }
        if (phase === 'fail') text.drawDisplayText(g, 'HOLD THE DOOR!', DOOR.mid, 190, { size: 76, fill: '#FFC93C', rot: -0.06, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 7 });

        // Early in the day: a pulsing ring says "keep hitting this".
        if (phase === 'play' && taps < 2 && difficulty < 0.3) {
          const pulse = 1 + Math.abs(Math.sin(t * 11)) * 0.18;
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 8; g.beginPath(); g.arc(BUTTON_X, closeY(), 92 * pulse, 0, Math.PI * 2); g.stroke(); g.restore();
          text.drawDisplayText(g, 'TAP TAP!', BUTTON_X - 10, closeY() - 140, { size: 38, rot: -0.1, scale: pulse });
        }
        text.drawDisplayText(g, 'CLOSE', BUTTON_X, closeY() + 94, { size: 30, fill: '#FFC93C' });   // over the ring
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        const dClose = Math.hypot(p.x - BUTTON_X, p.y - closeY());
        const dOpen = withOpen ? Math.hypot(p.x - BUTTON_X, p.y - openY()) : Infinity;
        if (dClose <= HIT && dClose <= dOpen) jab();
        else if (dOpen <= HIT) oops();
      },
      keyDown() { jab(); },
      pointerMove() {}, pointerUp() {},
      destroy() { particles.clear(); },
    };
  },
};
