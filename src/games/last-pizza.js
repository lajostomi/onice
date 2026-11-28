// LAST PIZZA SLICE — hold to sneak your hand to the slice; let go when someone looks.  (Thursday · gesture: hold)
//
// Same structure as wipe-monitor.js. All the looks are planned when the game starts, so there is always
// enough unwatched time to win. A "?" bubble warns shortly before every real look.

const SLICE = { x: 512, y: 424 };
const HAND = { from: 590, to: 468 };   // y of the fingertips at the start and when they reach the slice
const REACH = 0.35;                    // share of the timer you must spend holding
const WARN = 0.25;                     // s of "?" before a look
const GRACE = 0.15;                    // s of holding under someone's eyes before you're caught
const HEADS = [[512], [292, 732], [226, 512, 798]];
const HEAD_Y = 322;
const FINISH = 0.6;

export default {
  id: 'last-pizza',
  title: 'Last Pizza Slice',
  verb: 'GRAB!',
  day: 4,
  gesture: 'hold',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#B5562B',
  sprites: ['last-pizza/breakroom', 'last-pizza/pizza_box', 'last-pizza/slice', 'last-pizza/hand_sneaky', 'last-pizza/head_away',
            'last-pizza/head_look', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['sneak_creep', 'uh_oh', 'caught_gasp', 'cheese_stretch', 'chomp', 'success_jingle'],
  successLines: ['Finders, keepers.', 'Stealth lunch.', 'Nobody saw. Everybody knows.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, duration, width, height } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more coworkers, longer and more looks, and a fake-out late in the day ----
    const count = difficulty < 0.35 ? 1 : difficulty < 0.7 ? 2 : 3;
    const heads = HEADS[count - 1].map((x) => ({ x }));
    const lookLen = Math.min(lerp(0.4, 0.62, difficulty), duration * 0.17);
    const lookCount = duration < 2.8 || difficulty < 0.35 ? 1 : 2;
    const reachTime = duration * REACH;
    const starts = lookCount === 1 ? [rng.range(0.27, 0.38)] : [rng.range(0.24, 0.3), rng.range(0.62, 0.68)];
    const looks = starts.map((s) => ({ from: s * duration, to: s * duration + lookLen, who: rng.int(count), warned: false }));
    // A twitch: the head stirs but never turns, halfway through the longest quiet stretch.
    const twitch = difficulty >= 0.7
      ? { from: (looks[0].to + (looks[1] ? looks[1].from - WARN : duration)) / 2 - 0.1, who: rng.int(count) } : null;

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, elapsed = 0;
    let finger = false, key = false, progress = 0, seen = 0;
    let snapped = false, chomped = false, caughtBy = 0;
    const particles = fx.createParticles();
    const jolt = fx.createSquash();
    const creep = sound.loop('sneak_creep');

    const holding = () => finger || key;
    const lookNow = () => looks.find((l) => elapsed >= l.from && elapsed < l.to);
    const handY = () => lerp(HAND.from, HAND.to, progress);

    function lose(who) {
      phase = 'fail'; endT = 0; caughtBy = who;
      creep.stop(); sound.play('caught_gasp'); jolt.hit(1);
      api.fail();
    }

    function succeed() {
      phase = 'win'; endT = 0;
      creep.stop(); sound.play('cheese_stretch');
      api.win();
    }

    function drawHead(g, i) {
      const head = heads[i];
      const look = lookNow();
      const staring = (phase === 'win' && endT >= 0.3) || (phase === 'fail') || (phase === 'play' && look && look.who === i);
      const twitching = phase === 'play' && twitch && twitch.who === i && elapsed >= twitch.from && elapsed < twitch.from + 0.2;
      const warning = phase === 'play' && looks.some((l) => l.who === i && elapsed >= l.from - WARN && elapsed < l.from);
      const wob = twitching ? Math.sin(t * 55) * 0.08 : Math.sin(t * 2.4 + i * 2) * 0.02;
      const hit = staring && (phase === 'fail' ? i === caughtBy : true);
      draw(g, staring ? 'last-pizza/head_look' : 'last-pizza/head_away', head.x, HEAD_Y,
        { rot: wob, scaleX: hit ? jolt.sx : 1, scaleY: hit ? jolt.sy : 1 });
      if (warning) {
        g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6;
        g.beginPath(); g.arc(head.x + 90, 118, 40, 0, Math.PI * 2); g.fill(); g.stroke();
        text.drawDisplayText(g, '?', head.x + 90, 120, { size: 62, fill: '#FFC93C' });
      }
    }

    function cheese(g, x0, y0, x1, y1, thick) {
      g.save(); g.lineCap = 'round';
      for (const [colour, w] of [['#1A1A1A', thick + 8], ['#FFC93C', thick]]) {
        g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0);
        g.quadraticCurveTo((x0 + x1) / 2 + 24, (y0 + y1) / 2, x1, y1); g.stroke();
      }
      g.restore();
    }

    return {
      // for tests / the dev tools
      get progress() { return progress; },
      get looks() { return looks.map((l) => ({ from: l.from, to: l.to })); },
      get elapsed() { return elapsed; },
      get reachTime() { return reachTime; },
      get warn() { return WARN; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); jolt.update(dt);
        const left = api.timeLeft();
        if (phase === 'play' && left > 0) {
          elapsed = duration - left;
          for (const l of looks) if (!l.warned && elapsed >= l.from - WARN) { l.warned = true; sound.play('uh_oh'); }
          const look = lookNow();
          if (holding()) {
            progress = Math.min(1, progress + dt / reachTime);
            if (look) { seen += dt; if (seen > GRACE) lose(look.who); }
            else { seen = 0; if (progress >= 1) succeed(); }
          } else seen = 0;
        }
        if (phase === 'play') creep.set({ speed: holding() && left > 0 ? 0.6 : 0 });
        if (phase === 'win') {
          if (!snapped && endT >= 0.26) { snapped = true; particles.burst(512, 480, { kind: 'star', count: 10, speed: 400, life: 0.45 }); fx.shake.add(7); }
          if (!chomped && endT >= 0.32) { chomped = true; sound.play('chomp'); }
        }
      },

      draw(g) {
        draw(g, 'last-pizza/breakroom', 0, 0);
        for (let i = 0; i < count; i++) drawHead(g, i);
        draw(g, 'last-pizza/pizza_box', SLICE.x, SLICE.y);

        if (phase === 'win') {
          const k = ease.outCubic(clamp(endT / 0.32, 0, 1));
          const x = lerp(SLICE.x, 610, k), y = lerp(SLICE.y, 556, k);
          if (!snapped) cheese(g, SLICE.x, SLICE.y - 20, x, y - 40, lerp(30, 6, endT / 0.26));
          draw(g, 'last-pizza/hand_sneaky', x + 24, y + 30, { rot: -0.2 * k });
          draw(g, 'last-pizza/slice', x, y, { rot: -0.3 * k, scale: 1 + 0.25 * ease.outBack(k) });
          if (chomped) {
            // A bite out of the slice.
            g.fillStyle = '#C68B59'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5;
            for (const [bx, by, r] of [[x + 74, y - 62, 26], [x + 38, y - 84, 22], [x + 92, y - 22, 20]]) { g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
            text.drawDisplayText(g, 'CHOMP!', 790, 540, { size: 92, fill: '#FFC93C', rot: 0.1, scale: ease.outBack(clamp((endT - 0.32) / 0.18, 0, 1)), shadow: 7 });
          }
        } else {
          draw(g, 'last-pizza/slice', SLICE.x, SLICE.y);
          const shake = phase === 'play' && holding() ? Math.sin(t * 40) * 3 : 0;
          draw(g, 'last-pizza/hand_sneaky', SLICE.x + shake, handY() + (phase === 'fail' ? ease.outBack(clamp(endT / 0.3, 0, 1)) * 60 : 0));
        }

        if (phase === 'play' && lookNow()) {                    // red edges while someone is watching
          g.save(); g.strokeStyle = 'rgba(255,75,62,0.75)'; g.lineWidth = 26; g.strokeRect(0, 0, width, height); g.restore();
        }
        if (phase === 'fail') text.drawDisplayText(g, 'CAUGHT!', 512, 446, { size: 130, fill: '#FF4B3E', rot: -0.07, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 8 });

        // Early in the day: hold anywhere (the hint sits away from the hand).
        if (phase === 'play' && !holding() && progress === 0 && difficulty < 0.3) {
          const pulse = 1 + Math.sin(t * 7) * 0.12;
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 8; g.beginPath(); g.arc(846, 636, 52 * pulse, 0, Math.PI * 2); g.stroke(); g.restore();
          text.drawDisplayText(g, 'HOLD', 846, 636, { size: 36, scale: pulse });
        }
        particles.draw(g);
      },

      pointerDown() { finger = true; },
      pointerMove() {},
      pointerUp() { finger = false; },
      keyDown() { key = true; },
      keyUp() { key = false; },
      destroy() { creep.stop(); particles.clear(); },
    };
  },
};
