// PAPER TOSS — flick the crumpled paper toward the bin.  (Wednesday · gesture: flick)
//
// Same structure as wipe-monitor.js. Only the DIRECTION of the flick matters: the paper always flies the right
// distance, so any speed works, with a finger or a mouse. Hit or miss is decided at the moment of release.

const BALL = { x: 512, y: 612 };
const BIN_BASE = 452;                  // y where the bin stands
const MIN_SWIPE = 40;                  // shorter than this = not a throw, the ball stays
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
  sprites: ['paper-toss/office_floor', 'paper-toss/paper_ball', 'paper-toss/bin_back', 'paper-toss/bin_front', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['paper_crumple', 'paper_whoosh', 'bin_swish', 'paper_miss', 'success_jingle'],
  successLines: ['Nothing but bin.', 'The office goes wild. Quietly.', 'Wasted talent. Literally.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: a smaller bin that forgives less and stands a bit further to the side ----
    const total = 3;
    const binScale = lerp(1.1, 0.9, difficulty);
    const radius = lerp(78, 52, difficulty);                 // how far beside the middle of the mouth still counts
    // Never straight ahead, so the flick has to be aimed.
    const offset = rng.range(140, 170) + difficulty * 50;
    const bin = { x: BALL.x + rng.pick([-1, 1]) * offset, y: BIN_BASE };
    const mouth = { x: bin.x, y: BIN_BASE - 214 * binScale };
    const reach = BALL.y - mouth.y;

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let left = total, held = null, flight = null, wait = 0;
    let swished = false, spin = 0;
    const litter = [];
    const particles = fx.createParticles();
    const squash = fx.createSquash();

    /** The swipe: from where the finger went down to where it is now. */
    const swipe = () => ({ x: held.now.x - held.from.x, y: held.now.y - held.from.y });
    const throwable = (v) => v.y < 0 && Math.hypot(v.x, v.y) >= MIN_SWIPE;

    /** Where a throw lands: straight along the swipe, as far away as the bin. */
    function landing(v) {
      const slope = clamp(v.x / -v.y, -1.4, 1.4);             // a nearly sideways swipe stays on screen
      return { x: BALL.x + slope * reach, y: mouth.y };
    }

    function throwBall(v) {
      const land = landing(v);
      const inBin = Math.abs(land.x - mouth.x) <= radius;
      left--;
      flight = { age: 0, to: inBin ? mouth : land, from: { x: BALL.x, y: BALL.y }, inBin, spin: rng.range(8, 14) * Math.sign(v.x || 1) };
      sound.play('paper_whoosh');
      if (inBin) { phase = 'win'; endT = 0; api.win(); }
      else if (left === 0) { phase = 'fail'; endT = 0; api.fail(); }
      else wait = 0.15;
    }

    /** Ball position along its flight: a high arc. */
    function arc(f, u) {
      return {
        x: lerp(f.from.x, f.to.x, u),
        y: lerp(f.from.y, f.to.y, u) - Math.sin(u * Math.PI) * 190,
        scale: lerp(1.15, 0.62, u),
      };
    }

    return {
      // for tests / the dev tools
      get mouth() { return mouth; },
      get ballsLeft() { return left; },
      get ready() { return phase === 'play' && wait <= 0 && !flight; },
      /** A swipe (from the ball) that would score. */
      idealSwipe() { return { x: ((mouth.x - BALL.x) / reach) * 150, y: -150 }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); squash.update(dt);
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
          // The ball follows the finger a little, so you feel which way you're about to throw.
          const pull = held ? swipe() : { x: 0, y: 0 };
          const bx = BALL.x + clamp(pull.x * 0.4, -90, 90), by = BALL.y + (held ? clamp(pull.y * 0.35, -80, 20) : Math.sin(t * 6) * 4);
          draw(g, 'paper-toss/paper_ball', bx, by, { scale: held ? 1.25 : 1.15 });
          if (!held && left === total && difficulty < 0.3) {       // early in the day: flick from the ball
            text.drawDisplayText(g, 'FLICK IT!', BALL.x, 505, { size: 46, scale: 1 + Math.sin(t * 8) * 0.05 });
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
        const v = swipe();
        held = null;
        if (throwable(v) && api.timeLeft() > 0) throwBall(v);
      },
      destroy() { particles.clear(); },
    };
  },
};
