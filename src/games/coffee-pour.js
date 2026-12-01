// COFFEE POUR — hold to pour, let go at the line.  (Monday · gesture: hold)
//
// Same structure as wipe-monitor.js. `level` runs from 0 (empty) to 1 (the brim). You can hold anywhere,
// so your finger never has to cover the mug.

const SPOUT = { x: 512, y: 345 };                      // bottom of the machine's nozzle
const MACHINE_SCALE = 0.62;
const MUG_SCALE = 1.4;
const MUG = { x: 512 + 15 * MUG_SCALE, y: 678 };       // sprite anchor; the handle makes the body sit 15 px left
// The inside of the glass in screen coordinates (matches the mug sprites).
const mugPoint = (sx, sy) => ({ x: MUG.x + (sx - 110) * MUG_SCALE, y: MUG.y + (sy - 220) * MUG_SCALE });
const BRIM = mugPoint(95, 28).y, FLOOR = mugPoint(95, 204).y;
const INNER = { left: mugPoint(26, 0).x, right: mugPoint(164, 0).x };
const levelY = (level) => FLOOR - (FLOOR - BRIM) * level;

const TOO_SHORT = 0.04;         // a touch that barely poured anything is ignored (accidental tap)
const FINISH = 0.6;

export default {
  id: 'coffee-pour',
  title: 'Coffee Pour',
  verb: 'POUR!',
  day: 1,
  gesture: 'hold',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#FF4B3E',
  sprites: ['coffee-pour/machine', 'coffee-pour/mug_back', 'coffee-pour/mug_front', 'coffee-pour/steam', 'coffee-pour/spill',
            'ui/sticker_perfect', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['pour_loop', 'pour_stop', 'spill_splash', 'success_jingle'],
  successLines: ['Barista-grade.', 'Fuel acquired.', 'That’s the good stuff.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: less forgiving, faster pour, a wobbly flow late in the day ----
    // One line to aim for; releasing a little above or below it still counts.
    // Tightened 2026-12-01 (was 0.1 → 0.065): in user testing releasing almost anywhere near the line counted.
    const tolerance = lerp(0.055, 0.04, difficulty);      // share of the mug, either side of the line
    const center = rng.range(0.62, 0.78);
    const band = { lo: center - tolerance, hi: center + tolerance };   // the accepted levels (not drawn)
    // Seconds to fill the whole mug. Capped so the line is always reached within ~65 % of the timer.
    const fillTime = Math.min(lerp(2.4, 1.6, difficulty), (api.duration * 0.65) / center);
    const wobble = 0.22 * clamp((difficulty - 0.7) / 0.3, 0, 1);
    const perfectRange = Math.max(0.014, tolerance * 0.35);

    // ---- State ----
    let phase = 'play', endT = 0, t = 0, pourT = 0;
    let level = 0, pouring = false, perfect = false, spilled = false;
    let loop = null;
    let tail = 0;                           // the last bit of stream falling after release (1 → 0)
    const drops = [];                       // coffee droplets (drawn in code: liquid)
    const particles = fx.createParticles();
    const squash = fx.createSquash();
    let burstDone = false, stickerHit = false;

    function splash(x, y, n, power) {
      for (let i = 0; i < n; i++) {
        drops.push({ x, y, vx: rng.range(-1, 1) * power, vy: -rng.range(0.3, 1) * power, r: rng.range(4, 9), age: 0 });
      }
    }

    function stopPour() {
      if (!pouring) return;
      pouring = false; tail = 1;
      loop?.stop(); loop = null;
    }

    function succeed() {
      phase = 'win'; endT = 0;
      perfect = Math.abs(level - center) <= perfectRange;
      stopPour();
      sound.play('pour_stop');
      squash.hit(0.4);
      api.win();
    }

    function failWith(reason) {
      phase = 'fail'; endT = 0; spilled = reason === 'spill';
      stopPour();
      if (spilled) {
        sound.play('spill_splash');
        splash(INNER.left, BRIM, 14, 420); splash(INNER.right, BRIM, 14, 420);
      } else sound.play('pour_stop', { pitch: 0.7 });
      api.fail();
    }

    // ---- Drawing helpers ----
    function drawLine(g) {
      const y = levelY(center);
      const inside = level >= band.lo && level <= band.hi;
      const glow = inside && difficulty < 0.5 && phase === 'play';        // early in the day it says "now!"
      g.save();
      g.lineCap = 'butt';
      // A dark edge under a mint line keeps it visible on the empty glass and on the coffee.
      const thick = glow ? 12 + 3 * Math.sin(t * 30) : 7;
      for (const [colour, width] of [['#1A1A1A', thick + 8], [glow ? '#FFFDF6' : '#3DDC97', thick]]) {
        g.strokeStyle = colour; g.lineWidth = width;
        g.beginPath(); g.moveTo(INNER.left - 4, y); g.lineTo(INNER.right + 4, y); g.stroke();
      }
      // An arrow beside the mug points at the line, well away from any finger.
      const ax = INNER.left - 44 + Math.sin(t * 8) * 6;
      g.fillStyle = '#3DDC97'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ax + 28, y); g.lineTo(ax - 12, y - 26); g.lineTo(ax - 12, y + 26); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }

    function drawCoffee(g) {
      if (level <= 0) return;
      const y = levelY(Math.min(level, 1));
      g.save();
      g.beginPath();                                            // the inside of the glass (slightly tapered)
      g.moveTo(mugPoint(26, 22).x, mugPoint(26, 22).y);
      g.lineTo(mugPoint(164, 22).x, mugPoint(164, 22).y);
      g.lineTo(mugPoint(158, 190).x, mugPoint(158, 190).y);
      g.quadraticCurveTo(mugPoint(156, 206).x, mugPoint(156, 206).y, mugPoint(134, 206).x, mugPoint(134, 206).y);
      g.lineTo(mugPoint(56, 206).x, mugPoint(56, 206).y);
      g.quadraticCurveTo(mugPoint(34, 206).x, mugPoint(34, 206).y, mugPoint(32, 190).x, mugPoint(32, 190).y);
      g.closePath(); g.clip();
      const wave = pouring ? 6 : 2 * Math.max(0, 1 - endT * 2);
      g.beginPath(); g.moveTo(INNER.left, y);
      for (let x = INNER.left; x <= INNER.right; x += 12) g.lineTo(x, y + Math.sin(x * 0.09 + t * 18) * wave);
      g.lineTo(INNER.right, FLOOR + 20); g.lineTo(INNER.left, FLOOR + 20); g.closePath();
      g.fillStyle = '#6B3E26'; g.fill();
      g.strokeStyle = '#D9A36A'; g.lineWidth = 9;               // crema on top
      g.beginPath(); g.moveTo(INNER.left, y + 3);
      for (let x = INNER.left; x <= INNER.right; x += 12) g.lineTo(x, y + 3 + Math.sin(x * 0.09 + t * 18) * wave);
      g.stroke();
      g.restore();
    }

    function drawStream(g) {
      if (!pouring && tail <= 0) return;
      const surface = levelY(Math.min(level, 1));
      // While falling away after release, the top of the stream drops toward the surface.
      const top = pouring ? SPOUT.y - 4 : lerp(surface, SPOUT.y, tail);
      g.save(); g.lineCap = 'round';
      for (const [colour, width] of [['#1A1A1A', 26], ['#6B3E26', 17], ['#C98F5C', 4]]) {
        g.strokeStyle = colour; g.lineWidth = width;
        g.beginPath(); g.moveTo(SPOUT.x, top);
        const mid = (top + surface) / 2;
        g.quadraticCurveTo(SPOUT.x + Math.sin(t * 31) * 4, mid, SPOUT.x + Math.sin(t * 23) * 3, Math.max(top, surface));
        g.stroke();
      }
      g.restore();
    }

    // ---- Instance ----
    return {
      // for tests / the dev tools
      get level() { return level; },
      get band() { return { ...band, center }; },       // accepted levels around the line
      get fillTime() { return fillTime; },
      get perfect() { return perfect; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        squash.update(dt); particles.update(dt);
        tail = Math.max(0, tail - dt / 0.12);
        if (pouring && phase === 'play') {
          if (api.timeLeft() <= 0) { stopPour(); return; }       // time's up: the runner records the fail
          pourT += dt;
          const flow = 1 + wobble * Math.sin(pourT * 11);
          level += (dt / fillTime) * flow;
          loop?.set({ level });
          if (level >= 1) { level = 1; failWith('spill'); }
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.age += dt; d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
          if (d.age > 0.9) drops.splice(i, 1);
        }
        if (phase === 'win') {
          if (!burstDone && endT >= 0.12) {
            burstDone = true;
            particles.burst(SPOUT.x, BRIM - 20, { kind: 'sparkle', count: 8, speed: 400, life: 0.5, size: 0.8 });   // above the rim, level stays visible
            sound.play('fx_sparkle');
          }
          if (perfect && !stickerHit && endT >= 0.22) {
            stickerHit = true;
            sound.play('stamp_thunk', { vol: 0.6, pitch: 1.4 });
            for (const [x, y] of [[815, 395], [790, 530]]) particles.burst(x, y, { kind: 'star', count: 5, speed: 300, life: 0.45 });   // around the sticker, not over it
          }
        }
      },

      draw(g) {
        draw(g, 'coffee-pour/machine', SPOUT.x, SPOUT.y + (pouring ? Math.sin(t * 60) * 1.5 : 0), { scale: MACHINE_SCALE });

        // Soft shadow under the mug, then the puddle if it overflowed.
        g.fillStyle = 'rgba(26,26,26,0.22)'; g.beginPath(); g.ellipse(SPOUT.x, MUG.y - 4, 140, 18, 0, 0, Math.PI * 2); g.fill();
        if (spilled) {
          const k = ease.outBack(clamp(endT / 0.3, 0, 1));
          draw(g, 'coffee-pour/spill', SPOUT.x, MUG.y - 24, { scaleX: 1.5 * k, scaleY: 0.9 * k });
        }

        // The mug wiggles happily on a win and shudders on a miss.
        const wiggle = phase === 'win' ? Math.sin(endT * 26) * 0.09 * Math.max(0, 1 - endT / 0.55)
          : phase === 'fail' && !spilled ? Math.sin(endT * 60) * 0.03 * Math.max(0, 1 - endT * 2) : 0;
        g.save();
        g.translate(SPOUT.x, MUG.y); g.rotate(wiggle); g.scale(squash.sx, squash.sy); g.translate(-SPOUT.x, -MUG.y);
        draw(g, 'coffee-pour/mug_back', MUG.x, MUG.y, { scale: MUG_SCALE });
        drawCoffee(g);
        drawStream(g);
        drawLine(g);
        draw(g, 'coffee-pour/mug_front', MUG.x, MUG.y, { scale: MUG_SCALE });
        g.restore();

        // Overflow running down both sides.
        if (spilled) {
          const run = clamp(endT / 0.35, 0, 1) * (MUG.y - BRIM - 12);
          g.save(); g.lineCap = 'round';
          for (const x of [INNER.left - 2, INNER.right + 2]) {
            for (const [colour, width] of [['#1A1A1A', 24], ['#6B3E26', 15]]) {
              g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); g.moveTo(x, BRIM); g.lineTo(x, BRIM + run); g.stroke();
            }
          }
          g.restore();
        }
        for (const d of drops) {
          g.fillStyle = '#6B3E26'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 3;
          g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill(); g.stroke();
        }

        if (phase === 'win') {                                   // steam curls rise from the full mug
          for (let i = 0; i < 3; i++) {
            const k = clamp((endT - 0.08 - i * 0.07) / 0.5, 0, 1);
            if (k <= 0) continue;
            draw(g, 'coffee-pour/steam', SPOUT.x + (i - 1) * 62 + Math.sin(endT * 9 + i) * 8, BRIM + 6 - k * 50,
              { scale: 0.5 + 0.5 * ease.outBack(k), alpha: Math.min(1, k * 3) });
          }
          if (perfect && endT >= 0.14) {
            const k = clamp((endT - 0.14) / 0.16, 0, 1);
            draw(g, 'ui/sticker_perfect', 740, 450, { scale: lerp(2.6, 1.15, ease.inQuad(k)), rot: -0.2, alpha: Math.min(1, k * 2) });
          }
        }

        // Early in the day: show that you hold anywhere (the hint sits away from the mug).
        if (phase === 'play' && !pouring && level === 0 && difficulty < 0.3) {
          const pulse = 1 + Math.sin(t * 7) * 0.12;
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 8; g.beginPath(); g.arc(840, 560, 54 * pulse, 0, Math.PI * 2); g.stroke(); g.restore();
          text.drawDisplayText(g, 'HOLD', 840, 560, { size: 34, scale: pulse });
        }
        particles.draw(g);
      },

      pointerDown() {
        if (phase !== 'play' || pouring) return;
        pouring = true; pourT = 0;
        loop = sound.loop('pour_loop', { level });
      },
      pointerMove() {},
      pointerUp() {
        if (phase !== 'play' || !pouring) return;
        if (level < TOO_SHORT) { stopPour(); return; }           // just a tap: try again
        if (level >= band.lo && level <= band.hi) succeed();
        else failWith(level < band.lo ? 'early' : 'late');
      },
      destroy() { loop?.stop(); loop = null; particles.clear(); },
    };
  },
};
