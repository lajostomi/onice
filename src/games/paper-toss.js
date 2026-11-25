// PAPER TOSS — drag to aim the crumpled paper into the bin, minding the fan.  (Wednesday · gesture: drag)
//
// Same structure as wipe-monitor.js. Dragging from the ball draws a dotted flight line: the longer the drag,
// the further the throw, and the wind bends it. The fan turns away at regular moments, and a bar above it
// shows when. Hit or miss is decided at the moment of release.

const BALL = { x: 512, y: 612 };
const BIN_BASE = 452;                  // y where the bin stands
const POWER = 2.2;                     // the ball flies this many times as far as you drag
const MIN_DRAG = 40;                   // shorter than this = not a throw, the ball stays
const FLIGHT = 0.32;                   // s in the air
const FINISH = 0.6;

export default {
  id: 'paper-toss',
  title: 'Paper Toss',
  verb: 'TOSS!',
  day: 3,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#5CCBFF',
  sprites: ['paper-toss/office_floor', 'paper-toss/paper_ball', 'paper-toss/bin_back', 'paper-toss/bin_front', 'paper-toss/fan', 'paper-toss/fan_back', 'paper-toss/fan_blades',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['paper_crumple', 'paper_whoosh', 'bin_swish', 'paper_miss', 'fan_hum', 'success_jingle'],
  successLines: ['Nothing but bin.', 'The office goes wild. Quietly.', 'Wasted talent. Literally.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: stronger wind, shorter calm, smaller bin, one ball fewer, a shorter aiming line ----
    const total = difficulty < 0.55 ? 3 : 2;
    const windMax = lerp(55, 175, difficulty);               // sideways drift in px at full strength
    const side = rng.pick([-1, 1]);                          // +1: the fan sits left and blows right
    const binScale = lerp(1.05, 0.85, difficulty);
    const radius = lerp(112, 82, difficulty);                // how close to the mouth counts (rim-ins)
    const lineShown = difficulty < 0.65 ? 1 : 0.62;          // late in the day you only see the start of the flight
    // The fan's routine: blow, turn away, calm, turn back. The first calm always comes early enough.
    const period = clamp(duration * 0.7, 1.7, 3);
    const turn = period * 0.12;
    const calm = period * lerp(0.36, 0.26, difficulty);
    const blow = period - calm - turn * 2;
    const firstTurn = duration * rng.range(0.16, 0.26);
    const bin = { x: 512 + rng.range(-150, 150), y: BIN_BASE };
    const mouth = { x: bin.x, y: BIN_BASE - 214 * binScale };
    const reach = BALL.y - mouth.y;

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, elapsed = 0, wind = side * windMax;
    let left = total, held = null, flight = null, wait = 0;
    let swished = false, spin = 0, blades = 0;
    const litter = [];
    const particles = fx.createParticles();
    const squash = fx.createSquash();
    const hum = sound.loop('fan_hum');

    /** What the fan is doing now: how much it faces the room (1 → 0 → −1) and how long until that changes. */
    function fan(time) {
      const at = ((time - firstTurn) % period + period) % period;
      if (time < firstTurn) return { facing: 1, mode: 'wind', left: (firstTurn - time) / blow };
      if (at < turn) return { facing: 1 - (at / turn) * 2, mode: 'turning', left: 1 - at / turn };
      if (at < turn + calm) return { facing: -1, mode: 'calm', left: 1 - (at - turn) / calm };
      if (at < turn * 2 + calm) return { facing: -1 + ((at - turn - calm) / turn) * 2, mode: 'turning', left: 1 - (at - turn - calm) / turn };
      return { facing: 1, mode: 'wind', left: 1 - (at - turn * 2 - calm) / blow };
    }
    const strengthOf = (f) => clamp((f.facing + 0.2) / 1.2, 0, 1);

    /** The drag vector: from where the finger went down to where it is now. */
    const aim = () => ({ x: held.now.x - held.from.x, y: held.now.y - held.from.y });
    const throwable = (v) => v.y < 0 && Math.hypot(v.x, v.y) >= MIN_DRAG;

    /** Where a throw lands: the drag, scaled up, plus the wind. */
    function landing(v) {
      const dy = clamp(v.y * POWER, -reach * 1.6, 0);
      const k = v.y ? dy / v.y : 0;
      return { x: BALL.x + v.x * k + wind, y: BALL.y + dy };
    }
    const scores = (land) => Math.abs(land.x - mouth.x) <= radius && Math.abs(land.y - mouth.y) <= radius * 1.5;

    function throwBall(v) {
      const land = landing(v);
      const inBin = scores(land);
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

    // The dotted flight line, and a ring where the ball will come down.
    function drawAim(g) {
      const v = aim();
      if (!throwable(v)) return;
      const to = landing(v), f = { from: BALL, to, drift: wind };
      const good = scores(to) && difficulty < 0.5;
      g.save(); g.fillStyle = good ? '#3DDC97' : '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 3;
      for (let i = 1; i <= 18 * lineShown; i++) {
        const q = arc(f, (i + (t * 6) % 1) / 19);
        g.globalAlpha = lineShown < 1 ? 1 - Math.max(0, i / (18 * lineShown) - 0.6) * 1.8 : 1;
        g.beginPath(); g.arc(q.x, q.y, 9 - i * 0.25, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      if (lineShown === 1) {
        g.globalAlpha = 1;
        for (const [colour, width] of [['#1A1A1A', 13], [good ? '#3DDC97' : '#FFFDF6', 6]]) {
          g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); g.ellipse(to.x, to.y, 34, 18, 0, 0, Math.PI * 2); g.stroke();
        }
      }
      g.restore();
    }

    // The bar above the fan: how long the wind (or the calm) still lasts.
    function drawFanCue(g, x, now) {
      const colour = now.mode === 'calm' ? '#3DDC97' : now.mode === 'turning' ? '#FFC93C' : '#FF4B3E';
      const label = now.mode === 'calm' ? 'CALM!' : now.mode === 'turning' ? 'TURNING…' : 'WINDY';
      const y = 266;
      g.fillStyle = 'rgba(26,26,26,0.82)'; g.beginPath(); g.roundRect(x - 98, y - 70, 196, 100, 22); g.fill();
      text.drawDisplayText(g, label, x, y - 38, { size: 44, fill: colour, scale: now.mode === 'calm' ? 1 + Math.sin(t * 18) * 0.07 : 1 });
      g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 75, y - 8, 150, 26, 13); g.fill(); g.stroke();
      g.fillStyle = colour; g.beginPath(); g.roundRect(x - 71, y - 4, Math.max(18, 142 * clamp(now.left, 0, 1)), 18, 9); g.fill();
    }

    return {
      // for tests / the dev tools
      get mouth() { return mouth; },
      get wind() { return wind; },
      get fanMode() { return fan(elapsed).mode; },
      get ballsLeft() { return left; },
      get ready() { return phase === 'play' && wait <= 0 && !flight; },
      /** The drag (from the ball) that would score right now. */
      idealDrag() { return { x: (mouth.x - wind - BALL.x) / POWER, y: (mouth.y - BALL.y) / POWER }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); squash.update(dt);
        const timeLeft = api.timeLeft();
        if (phase === 'play' && timeLeft > 0) elapsed = duration - timeLeft;
        const strength = strengthOf(fan(elapsed));
        wind = side * windMax * strength;
        blades += dt * 28;
        if (phase === 'play') hum.set({ speed: timeLeft > 0 ? strength * (0.35 + difficulty * 0.5) : 0 });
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
        // Wind streaks: they thin out and stop as the fan turns away.
        g.save(); g.strokeStyle = 'rgba(255,253,246,0.85)'; g.lineWidth = 6; g.lineCap = 'round';
        const strength = Math.abs(wind) / 175;
        for (let i = 0; i < Math.round(strength * 11); i++) {
          const span = 640, u = ((t * (220 + windMax * 3) + i * 173) % span) / span;
          const x = side > 0 ? 230 + u * 620 : 794 - u * 620, y = 270 + ((i * 97) % 250);
          g.globalAlpha = Math.sin(u * Math.PI) * 0.9;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - side * 30, y - 7, x - side * (30 + strength * 60), y); g.stroke();
        }
        g.restore();
        // The fan swivels: front and blades while it blows, the back of its head while it faces the wall.
        const fanX = side > 0 ? 128 : 896;
        const now = fan(elapsed);
        const swivel = Math.sign(now.facing || 1) * Math.max(0.28, Math.abs(now.facing)) * side;
        if (now.facing < 0) draw(g, 'paper-toss/fan_back', fanX, 580, { scaleX: swivel });
        else {
          draw(g, 'paper-toss/fan', fanX, 580, { scaleX: swivel });
          g.save(); g.translate(fanX, 390); g.scale(Math.abs(swivel), 1);      // squash first, then spin inside
          draw(g, 'paper-toss/fan_blades', 0, 0, { rot: blades });
          g.restore();
        }
        if (phase === 'play') drawFanCue(g, fanX, now);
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
          if (held) drawAim(g);
          const pull = held ? aim() : { x: 0, y: 0 };
          const bx = BALL.x + clamp(pull.x * 0.15, -30, 30), by = BALL.y + (held ? clamp(pull.y * 0.12, -24, 10) : Math.sin(t * 6) * 4);
          draw(g, 'paper-toss/paper_ball', bx, by, { scale: held ? 1.25 : 1.15 });
          if (!held && left === total && difficulty < 0.3) {       // early in the day: drag from the ball
            text.drawDisplayText(g, 'DRAG & LET GO', BALL.x, 505, { size: 42, scale: 1 + Math.sin(t * 8) * 0.05 });
          }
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
        held = { from: { x: p.x, y: p.y }, now: { x: p.x, y: p.y } };
        sound.play('paper_crumple');
      },
      pointerMove(p) { if (held && phase === 'play') held.now = { x: p.x, y: p.y }; },
      pointerUp(p) {
        if (!held || phase !== 'play') return;
        held.now = { x: p.x, y: p.y };
        const v = aim();
        held = null;
        if (throwable(v) && api.timeLeft() > 0) throwBall(v);
      },
      destroy() { hum.stop(); particles.clear(); },
    };
  },
};
