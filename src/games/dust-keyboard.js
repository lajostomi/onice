// DUST THE KEYBOARD — blow the crumbs away.  (Friday · gesture: mic, with rub and Space as fallbacks)
//
// Same structure as wipe-monitor.js. All three ways work at once, so the microphone is never required.
// Every crumb has a little "grip"; wind, rubbing and key presses wear it down until the crumb flies off.

const BOARD = { x: 512, y: 440 };
const AREA = { left: 120, right: 904, top: 290, bottom: 590 };
const GOAL = 0.9;                  // share of crumbs to remove
const STICKY = 1.7;                // grip of a sticky crumb (normal ones: 0.35 … 1)
const BRUSH = 105;                 // px radius cleared by a rubbing finger
const RUB_PX = 45;                 // px of rubbing that wears away 1.0 grip
const FINISH = 0.6;
const RAINBOW = ['#FF4B3E', '#FF8A1E', '#FFC93C', '#3DDC97', '#2E86FF', '#7B5CFF', '#FF77C8'];

export default {
  id: 'dust-keyboard',
  title: 'Dust the Keyboard',
  verb: 'BLOW!',
  day: 5,
  gesture: 'mic',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#5B2A86',
  sprites: ['dust-keyboard/keyboard', 'dust-keyboard/crumb_a', 'dust-keyboard/crumb_b', 'dust-keyboard/crumb_c', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['wind_gust', 'crumb_scatter', 'keys_clatter', 'success_jingle'],
  successLines: ['Crumb-free zone.', 'Your keyboard can breathe.', 'Lunch evidence: destroyed.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more crumbs, sticky ones late in the day ----
    const count = Math.round(lerp(40, 70, difficulty));
    const presses = Math.min(Math.round(lerp(5, 8, difficulty)), Math.floor(duration * 3.2));   // Space presses to clear all
    const blowTime = duration * 0.3;                                                          // s of full blowing to clear all
    const crumbs = Array.from({ length: count }, (_, i) => {
      const sticky = difficulty > 0.6 && i < count * 0.16;
      return {
        x: rng.range(AREA.left, AREA.right), y: rng.range(AREA.top, AREA.bottom),
        grip: sticky ? STICKY : rng.range(0.35, 1), sticky,
        art: 'dust-keyboard/crumb_' + ['a', 'b', 'c'][rng.int(3)], rot: rng.range(0, 6.28), size: rng.range(0.7, 1.15),
        gone: false, vx: 0, vy: 0, spin: 0, age: 0,
      };
    });

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let lastLevel = 0;
    let removed = 0, blow = 0, gust = 0, last = null, scatterWait = 0, clattered = false, touched = false;
    const particles = fx.createParticles();
    const thump = fx.createSquash();
    const ear = api.mic.listen();                       // stays "not live" without microphone permission
    const wind = sound.loop('wind_gust');

    function fling(c, fromX = AREA.left - 200) {
      c.gone = true; removed++;
      const side = c.x >= fromX ? 1 : -1;
      c.vx = side * (500 + Math.random() * 600); c.vy = -300 - Math.random() * 500; c.spin = side * (6 + Math.random() * 10);
      if (scatterWait <= 0) { scatterWait = 0.07; sound.play('crumb_scatter', { pitch: 0.8 + Math.random() * 0.5 }); }
    }

    function wear(c, amount, fromX) {
      c.grip -= amount;
      if (c.grip <= 0) fling(c, fromX);
    }

    function check() {
      if (phase !== 'play' || removed < Math.ceil(count * GOAL)) return;
      phase = 'win'; endT = 0;
      for (const c of crumbs) if (!c.gone) fling(c);
      wind.stop(); ear.stop(); api.win();
    }

    function press() {
      if (phase !== 'play' || api.timeLeft() <= 0) return;
      thump.hit(0.7); gust = 1; touched = true;
      for (const c of crumbs) if (!c.gone) wear(c, STICKY / presses + 1e-6);
      check();
    }

    function rub(from, to) {
      const dist = Math.min(160, Math.hypot(to.x - from.x, to.y - from.y));
      if (dist < 1) return;
      touched = true; gust = Math.max(gust, Math.min(1, dist / 40));
      for (const c of crumbs) {
        if (c.gone) continue;
        // Distance to the whole stroke segment, so a fast swipe doesn't skip crumbs.
        const dx = to.x - from.x, dy = to.y - from.y;
        const u = clamp(((c.x - from.x) * dx + (c.y - from.y) * dy) / (dx * dx + dy * dy), 0, 1);
        if (Math.hypot(c.x - from.x - dx * u, c.y - from.y - dy * u) <= BRUSH) wear(c, dist / RUB_PX, from.x);
      }
      check();
    }

    // The keys light up in a wave when the board is clean.
    function rainbow(g) {
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 10; col++) {
          const k = clamp((endT - 0.08 - (col + row * 0.6) * 0.028) / 0.12, 0, 1);
          if (k <= 0) continue;
          const x = BOARD.x - 440 + 36 + [0, 14, 28, 42][row] + col * 76, y = BOARD.y - 200 + 36 + row * 68;
          g.save(); g.globalAlpha = 0.85 * k; g.fillStyle = RAINBOW[(col + row) % RAINBOW.length];
          g.beginPath(); g.roundRect(x + 4, y + 4 - Math.sin(k * Math.PI) * 14, 58, 50, 10); g.fill(); g.restore();
        }
      }
    }

    function drawGuide(g) {
      if (ear.live) {
        text.drawDisplayText(g, 'BLOW!', 330, 160, { size: 70, fill: '#FFC93C', rot: -0.05, scale: 1 + blow * 0.2, shadow: 6 });
        g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 7;
        g.beginPath(); g.roundRect(470, 138, 360, 46, 23); g.fill(); g.stroke();
        if (blow > 0.03) { g.fillStyle = '#5CCBFF'; g.beginPath(); g.roundRect(476, 144, Math.max(34, 348 * blow), 34, 17); g.fill(); }
        text.drawDisplayText(g, '(or rub)', 920, 162, { size: 30 });
      } else {
        text.drawDisplayText(g, 'RUB or SPACE!', 512, 160, { size: 70, fill: '#FFC93C', rot: -0.04, scale: 1 + Math.sin(t * 9) * 0.04, shadow: 6 });
      }
    }

    return {
      // for tests / the dev tools
      get cleared() { return removed / count; },
      get micLive() { return ear.live; },
      /** For the Blow Lab: what the microphone hears right now. */
      get micReadout() { return { live: ear.live, level: lastLevel, min: ear.min, ...ear.raw() }; },
      get left() { return crumbs.filter((c) => !c.gone).map((c) => ({ x: c.x, y: c.y })); },

      update(dt) {
        t += dt; scatterWait -= dt; if (phase !== 'play') endT += dt;
        particles.update(dt); thump.update(dt);
        gust = Math.max(0, gust - dt * 5);
        blow = 0;
        if (phase === 'play' && api.timeLeft() > 0) {
          const level = ear.level(); lastLevel = level;
          if (level > ear.min) {                                    // the cut-off is a mic setting (Blow Lab)
            blow = level; touched = true;
            // Crumbs shiver and the ones with the least grip leave first. The square root makes a
            // half-strength blow already do ~70 % of the work, so it never feels like nothing happens.
            for (const c of crumbs) if (!c.gone) { c.x = clamp(c.x + (Math.random() - 0.3) * level * 5, AREA.left, AREA.right); wear(c, (STICKY / blowTime) * Math.sqrt(level) * dt); }
            check();
          }
        }
        // No wind sound while the mic is doing the work: the speakers would blow into the microphone.
        if (phase === 'play') wind.set({ speed: blow > 0 ? 0 : gust });
        for (const c of crumbs) {
          if (!c.gone) continue;
          c.age += dt; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt;
        }
        if (phase === 'win' && !clattered && endT >= 0.12) {
          clattered = true; sound.play('keys_clatter'); fx.shake.add(6);
          particles.burst(BOARD.x, BOARD.y - 80, { kind: 'star', count: 16, speed: 620, life: 0.5 });
        }
      },

      draw(g) {
        const bob = phase === 'win' ? Math.sin(endT * 22) * 6 * Math.max(0, 1 - endT / 0.5) : 0;
        draw(g, 'dust-keyboard/keyboard', BOARD.x, BOARD.y + bob, { scaleX: thump.sx, scaleY: thump.sy });
        if (phase === 'win') rainbow(g);
        for (const c of crumbs) {
          if (c.gone && c.age > 0.8) continue;
          draw(g, c.art, c.x, c.y, { rot: c.rot, scale: c.size * (c.sticky ? 1.25 : 1) });
          if (c.sticky && !c.gone) { g.fillStyle = 'rgba(255,119,200,0.75)'; g.beginPath(); g.arc(c.x + 8, c.y + 8, 7, 0, Math.PI * 2); g.fill(); }
        }
        if (blow > 0 || gust > 0.3) {                              // wind streaks
          const power = Math.max(blow, gust * 0.7);
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = Math.min(1, power);
          for (let i = 0; i < 7; i++) {
            const x = ((t * 1400 + i * 190) % 1200) - 150, y = 280 + i * 48;
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 70, y - 18, x + 150, y - 6); g.stroke();
          }
          g.restore();
        }
        if (phase === 'play') drawGuide(g);
        if (phase === 'win') text.drawDisplayText(g, 'SPOTLESS!', 512, 160, { size: 110, fill: '#FFC93C', rot: -0.05, scale: ease.outBack(clamp((endT - 0.15) / 0.2, 0, 1)), shadow: 7 });
        if (phase === 'play' && !touched && difficulty < 0.3 && !ear.live) {
          const x = 512 + Math.sin(t * 6) * 220;
          g.save(); g.fillStyle = 'rgba(255,253,246,0.8)'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6; g.beginPath(); g.arc(x, 440, 40, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
        }
        particles.draw(g);
      },

      pointerDown(p) { last = { x: p.x, y: p.y }; },
      pointerMove(p) {
        if (!last) return;
        if (phase === 'play' && api.timeLeft() > 0) rub(last, p);
        last = { x: p.x, y: p.y };
      },
      pointerUp() { last = null; },
      keyDown() { press(); },
      destroy() { wind.stop(); ear.stop(); particles.clear(); },
    };
  },
};
