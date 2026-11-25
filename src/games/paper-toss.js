// PAPER TOSS — flick the crumpled paper into the bin, allowing for the fan.  (Wednesday · gesture: flick)
//
// Same structure as wipe-monitor.js. The flick's DIRECTION aims, its SPEED sets the distance (very
// forgiving: square-root curve), and the wind pushes the ball sideways. Hit or miss is decided at the
// moment of release, so a ball in the air can't be cut off by the timer.

const BALL = { x: 512, y: 612 };
const BIN_BASE = 452;                  // y where the bin stands
const IDEAL_SPEED = 1300;              // px/s: a flick this fast flies exactly as far as the bin
const MIN_SPEED = 380;                 // slower than this = not a throw, the ball stays
const SPEED_WINDOW = 0.1, MAX_STEP = 0.05;
const FLIGHT = 0.32;                   // s in the air
const FINISH = 0.6;

export default {
  id: 'paper-toss',
  title: 'Paper Toss',
  verb: 'TOSS!',
  day: 3,
  gesture: 'flick',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#5CCBFF',
  sprites: ['paper-toss/office_floor', 'paper-toss/paper_ball', 'paper-toss/bin_back', 'paper-toss/bin_front', 'paper-toss/fan', 'paper-toss/fan_blades',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['paper_crumple', 'paper_whoosh', 'bin_swish', 'paper_miss', 'fan_hum', 'success_jingle'],
  successLines: ['Nothing but bin.', 'The office goes wild. Quietly.', 'Wasted talent. Literally.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: stronger (later: sweeping) wind, smaller bin, one ball fewer ----
    const total = difficulty < 0.55 ? 3 : 2;
    const windMax = lerp(45, 170, difficulty);               // sideways drift in px at full strength
    const side = rng.pick([-1, 1]);                          // +1: the fan sits left and blows right
    const sweeping = difficulty > 0.65;
    const binScale = lerp(1.05, 0.85, difficulty);
    const radius = lerp(112, 82, difficulty);                // how close to the mouth counts (rim-ins)
    const bin = { x: 512 + rng.range(-150, 150), y: BIN_BASE };
    const mouth = { x: bin.x, y: BIN_BASE - 214 * binScale };
    const reach = BALL.y - mouth.y;
    const phaseShift = rng.range(0, 6);

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, wind = side * windMax;
    let left = total, held = false, samples = [], flight = null, wait = 0;
    let swished = false, spin = 0, blades = 0;
    const litter = [];
    const particles = fx.createParticles();
    const squash = fx.createSquash();
    const hum = sound.loop('fan_hum');

    function velocity() {
      let time = 0, dx = 0, dy = 0;
      for (let i = samples.length - 1; i > 0 && time < SPEED_WINDOW; i--) {
        time += Math.min(MAX_STEP, Math.max(0.001, (samples[i].time - samples[i - 1].time) / 1000));
        dx += samples[i].x - samples[i - 1].x; dy += samples[i].y - samples[i - 1].y;
      }
      return time ? { x: dx / time, y: dy / time } : { x: 0, y: 0 };
    }

    /** Where a throw lands: aim from the flick's angle, distance from its speed, plus the wind. */
    function landing(v, drift) {
      const speed = Math.hypot(v.x, v.y);
      const travel = clamp(reach * Math.sqrt(speed / IDEAL_SPEED), 0, reach * 1.6);
      const slope = v.x / Math.max(1, -v.y);
      return { x: BALL.x + slope * travel + drift, y: BALL.y - travel };
    }

    function throwBall(v) {
      const land = landing(v, wind);
      const inBin = Math.abs(land.x - mouth.x) <= radius && Math.abs(land.y - mouth.y) <= radius * 1.5;
      left--;
      flight = { age: 0, to: inBin ? mouth : land, from: { x: BALL.x, y: BALL.y }, drift: wind, inBin, spin: rng.range(8, 14) * Math.sign(v.x || 1) };
      sound.play('paper_whoosh');
      if (inBin) { phase = 'win'; endT = 0; hum.stop(); api.win(); }
      else if (left === 0) { phase = 'fail'; endT = 0; hum.stop(); api.fail(); }
      else wait = 0.2;
    }

    /** Ball position along its flight: a high arc that the wind bends more and more. */
    function arc(f, u) {
      return {
        x: lerp(f.from.x, f.to.x - f.drift, u) + f.drift * u * u,
        y: lerp(f.from.y, f.to.y, u) - Math.sin(u * Math.PI) * 190,
        scale: lerp(1.15, 0.62, u),
      };
    }

    return {
      // for tests / the dev tools
      get mouth() { return mouth; },
      get wind() { return wind; },
      get ballsLeft() { return left; },
      get ready() { return phase === 'play' && wait <= 0; },
      /** The velocity (px/s) of a flick that would score right now. */
      idealFlick() { const dx = mouth.x - wind - BALL.x, k = IDEAL_SPEED / Math.hypot(dx, reach); return { x: dx * k, y: -reach * k }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); squash.update(dt);
        const strength = sweeping ? 0.7 + 0.3 * Math.sin(t * 3 + phaseShift) : 1;
        wind = side * windMax * strength;
        blades += dt * (14 + 16 * strength);
        if (phase === 'play') hum.set({ speed: api.timeLeft() > 0 ? strength * (0.35 + difficulty * 0.5) : 0 });
        if (wait > 0 && flight === null) wait -= dt;
        if (flight) {
          flight.age += dt; spin += flight.spin * dt;
          if (!flight.inBin && flight.age >= FLIGHT) {
            const end = arc(flight, 1);
            litter.push({ x: end.x, y: Math.max(end.y, BIN_BASE - 20), rot: spin });
            sound.play('paper_miss');
            particles.burst(end.x, Math.max(end.y, BIN_BASE - 20), { kind: 'puff', count: 3, speed: 90, gravity: -40, life: 0.4, size: 0.5 });
            flight = null;
          } else if (flight.inBin && !swished && flight.age >= FLIGHT) {
            swished = true; sound.play('bin_swish'); squash.hit(0.6); fx.shake.add(10);
            particles.burst(mouth.x, mouth.y, { kind: 'star', count: 16, speed: 560, life: 0.5 });
            particles.burst(mouth.x, mouth.y, { kind: 'sparkle', count: 10, speed: 380, life: 0.5 });
          }
        }
      },

      draw(g) {
        draw(g, 'paper-toss/office_floor', 0, 0);
        // Wind streaks: their speed and number show how hard it blows.
        g.save(); g.strokeStyle = 'rgba(255,253,246,0.85)'; g.lineWidth = 6; g.lineCap = 'round';
        const strength = Math.abs(wind) / 170;
        for (let i = 0; i < 3 + Math.round(strength * 7); i++) {
          const span = 640, u = ((t * (220 + Math.abs(wind) * 3) + i * 173) % span) / span;
          const x = side > 0 ? 230 + u * 620 : 794 - u * 620, y = 270 + ((i * 97) % 250);
          g.globalAlpha = Math.sin(u * Math.PI) * 0.9;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - side * 30, y - 7, x - side * (30 + strength * 60), y); g.stroke();
        }
        g.restore();
        const fanX = side > 0 ? 128 : 896;
        draw(g, 'paper-toss/fan', fanX, 580, { flipX: side < 0 });
        draw(g, 'paper-toss/fan_blades', fanX, 390, { rot: blades });
        for (const l of litter) draw(g, 'paper-toss/paper_ball', l.x, l.y, { scale: 0.55, rot: l.rot });

        // The bin: back, then a ball dropping into it, then the front.
        g.save(); g.translate(bin.x, bin.y); g.scale(squash.sx, squash.sy); g.translate(-bin.x, -bin.y);
        draw(g, 'paper-toss/bin_back', bin.x, bin.y, { scale: binScale });
        if (flight?.inBin && flight.age >= FLIGHT && flight.age < FLIGHT + 0.12) draw(g, 'paper-toss/paper_ball', mouth.x, mouth.y + (flight.age - FLIGHT) * 500, { scale: 0.6, rot: spin });
        draw(g, 'paper-toss/bin_front', bin.x, bin.y, { scale: binScale });
        g.restore();
        if (flight && flight.age < FLIGHT) {
          const q = arc(flight, flight.age / FLIGHT);
          draw(g, 'paper-toss/paper_ball', q.x, q.y, { scale: q.scale, rot: spin });
        }

        // The next ball, and the spares.
        if (phase === 'play' && left > 0 && !flight) {
          const p = held && samples.length ? samples[samples.length - 1] : null;
          const bx = p ? clamp(p.x, BALL.x - 120, BALL.x + 120) : BALL.x, by = p ? clamp(p.y, BALL.y - 110, BALL.y + 30) : BALL.y + Math.sin(t * 6) * 4;
          // Early in the day: while you drag, a dotted arc previews a well-judged throw in that direction.
          if (p && difficulty < 0.3 && p.y < samples[0].y - 15) {
            const dir = { x: p.x - samples[0].x, y: p.y - samples[0].y }, len = Math.hypot(dir.x, dir.y);
            const v = { x: (dir.x / len) * IDEAL_SPEED, y: (dir.y / len) * IDEAL_SPEED };
            const slope = v.x / Math.max(1, -v.y), to = { x: BALL.x + slope * reach + wind, y: mouth.y };
            const f = { from: BALL, to, drift: wind };
            g.fillStyle = 'rgba(255,253,246,0.85)';
            for (let i = 2; i <= 14; i++) { const q = arc(f, i / 18); g.beginPath(); g.arc(q.x, q.y, 6, 0, Math.PI * 2); g.fill(); }
          }
          draw(g, 'paper-toss/paper_ball', bx, by, { scale: held ? 1.25 : 1.15 });
        }
        for (let i = 0; i < left - (phase === 'play' && !flight ? 1 : 0); i++) draw(g, 'paper-toss/paper_ball', 700 + i * 70, 645, { scale: 0.55, rot: i * 2 });

        if (phase === 'win' && endT >= 0.34) {
          text.drawDisplayText(g, 'NOTHING BUT BIN', 512, 560, { size: 86, fill: '#FFC93C', rot: -0.06, scale: ease.outBack(clamp((endT - 0.34) / 0.2, 0, 1)), shadow: 7 });
        }
        if (phase === 'fail' && endT >= 0.3) {
          text.drawDisplayText(g, 'MISSED!', 512, 560, { size: 100, fill: '#FF4B3E', rot: -0.08, scale: ease.outBack(clamp((endT - 0.3) / 0.18, 0, 1)), shadow: 7 });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || wait > 0 || flight || Math.hypot(p.x - BALL.x, p.y - BALL.y) > 150) return;
        held = true; samples = [{ x: p.x, y: p.y, time: p.time }];
        sound.play('paper_crumple');
      },
      pointerMove(p) { if (held && phase === 'play') samples.push({ x: p.x, y: p.y, time: p.time }); },
      pointerUp(p) {
        if (!held || phase !== 'play') return;
        const lastSample = samples[samples.length - 1];
        if (p.x !== lastSample.x || p.y !== lastSample.y) samples.push({ x: p.x, y: p.y, time: p.time });
        // A finger that stopped before lifting isn't throwing any more.
        const still = p.time - samples[samples.length - 1].time > 120;
        const v = velocity();
        held = false; samples = [];
        if (!still && v.y < 0 && Math.hypot(v.x, v.y) >= MIN_SPEED) throwBall(v);
      },
      destroy() { hum.stop(); particles.clear(); },
    };
  },
};
