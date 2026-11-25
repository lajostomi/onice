// REVIVE THE PEN — scribble hard until the ink comes back.  (Friday · gesture: rub)
//
// Same structure as wipe-monitor.js. Only fast strokes really fill the ink meter. The scratches stay on
// the paper (on an off-screen canvas): slow ones are dry grey, fast ones sputter blue, more as the ink wakes up.
// The words above the paper say what to do: "SCRIBBLE FAST!" until it works, "FASTER!" when too slow.

const PAPER = { x: 470, y: 400, left: 110, right: 830, top: 160, bottom: 645 };
const METER = { x: 918, y: 200, w: 52, h: 420 };
const FAST_PX_PER_S = 1400;     // used to keep the target reachable on short timers
const SLOW_WORTH = 0.2;         // slow movement counts this much
const LEAK = 0.1;               // meter lost per idle second
const LIFT = 60;                // on touch the nib sits above the finger
const CRAWL = 0.25;             // s of slow movement before "FASTER!"
const HINT = { x: 470, y: 112 };
const FINISH = 0.6;

export default {
  id: 'revive-pen',
  title: 'Revive the Pen',
  verb: 'SCRIBBLE!',
  day: 5,
  gesture: 'rub',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#E0A100',
  sprites: ['revive-pen/scrap_paper', 'revive-pen/ballpoint', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['dry_scratch', 'ink_return', 'signature_flourish', 'success_jingle'],
  successLines: ['It lives!', 'Never give up on a pen.', 'Ink-redible.'],

  create(api) {
    const { sprites, sound, fx, difficulty, text, duration, width, height } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more scribbling, and it has to be faster ----
    const need = Math.min(lerp(2200, 3800, difficulty), duration * FAST_PX_PER_S * 0.7);
    const fast = lerp(450, 750, difficulty);

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let ink = 0, pen = { x: 590, y: 520 }, last = null, speed = 0, moved = 9;
    let stirred = 9, crawl = 0, woke = false;      // time since any movement, time spent too slow, first fast stroke
    let flourished = false;
    const layer = api.createCanvas(width, height);
    const lg = layer.getContext('2d');
    lg.lineCap = 'round';
    // A few dry scratches that are already there.
    lg.strokeStyle = 'rgba(120,120,120,0.55)'; lg.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      lg.beginPath(); lg.moveTo(200 + i * 130, 250 + (i % 2) * 190);
      lg.bezierCurveTo(260 + i * 130, 210 + (i % 2) * 190, 190 + i * 130, 330 + (i % 2) * 150, 290 + i * 120, 290 + (i % 2) * 190); lg.stroke();
    }
    const particles = fx.createParticles();
    const bow = fx.createSquash();
    const scratch = sound.loop('dry_scratch');

    const onPaper = (q) => ({ x: clamp(q.x, PAPER.left, PAPER.right), y: clamp(q.y, PAPER.top, PAPER.bottom) });

    function stroke(from, to, dist, isFast) {
      // Every stroke scratches grey; fast ones also leave blue, from small blips to a solid wet line.
      lg.strokeStyle = 'rgba(110,110,110,0.6)'; lg.lineWidth = isFast ? 3.5 : 2;
      lg.setLineDash([14, 9]); lg.beginPath(); lg.moveTo(from.x, from.y); lg.lineTo(to.x, to.y); lg.stroke(); lg.setLineDash([]);
      if (isFast) {
        lg.strokeStyle = `rgba(30,90,220,${0.7 + ink * 0.3})`; lg.lineWidth = 4 + ink * 4;
        lg.setLineDash([9 + ink * 60, 24 * (1 - ink)]); lg.beginPath(); lg.moveTo(from.x, from.y); lg.lineTo(to.x, to.y); lg.stroke(); lg.setLineDash([]);
      }
    }

    function succeed() {
      phase = 'win'; endT = 0; ink = 1;
      scratch.stop(); sound.play('ink_return'); bow.hit(1); fx.shake.add(8);
      particles.burst(pen.x, pen.y, { kind: 'sparkle', count: 12, speed: 420, life: 0.5 });
      api.win();
    }

    function move(p) {
      const next = onPaper({ x: p.x, y: p.y - (p.type === 'touch' ? LIFT : 0) });
      const dist = Math.hypot(next.x - pen.x, next.y - pen.y);
      const seconds = clamp((p.time - last) / 1000, 0.004, 0.1);
      last = p.time;
      speed = speed * 0.5 + (dist / seconds) * 0.5;
      if (dist > 0.5) {
        const isFast = speed >= fast;
        ink = Math.min(1, ink + (dist * (isFast ? 1 : SLOW_WORTH)) / need);
        stroke(pen, next, dist, isFast);
        if (isFast) { moved = 0; woke = true; }
        stirred = 0;
      }
      pen = next;
      if (ink >= 1) succeed();
    }

    // The final flourish: a big looping signature that draws itself.
    function flourish(g, k) {
      const points = [];
      for (let i = 0; i <= 90 * k; i++) {
        const u = i / 90;
        points.push([170 + u * 590, 450 + Math.sin(u * Math.PI * 6) * 105 * (1 - u * 0.5) - u * 80 + Math.cos(u * Math.PI * 6) * 30]);
      }
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [colour, w] of [['#1A1A1A', 22], ['#2E86FF', 14], ['#9FCBFF', 4]]) {
        g.strokeStyle = colour; g.lineWidth = w; g.beginPath();
        points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      }
      g.restore();
      return points.at(-1);
    }

    return {
      // for tests / the dev tools
      get ink() { return ink; },
      get need() { return need; },
      get fast() { return fast; },
      get hint() { return phase !== 'play' ? '' : crawl >= CRAWL ? 'FASTER!' : woke ? '' : 'SCRIBBLE FAST!'; },

      update(dt) {
        t += dt; moved += dt; stirred += dt; if (phase !== 'play') endT += dt;
        crawl = phase === 'play' && stirred < 0.15 && speed < fast ? crawl + dt : 0;
        particles.update(dt); bow.update(dt);
        if (phase === 'play' && api.timeLeft() > 0 && moved > 0.15) { ink = Math.max(0, ink - LEAK * dt); speed *= Math.max(0, 1 - dt * 8); }
        if (phase === 'play') scratch.set({ speed: moved < 0.12 && api.timeLeft() > 0 ? speed / 2200 : 0 });
        if (phase === 'win' && !flourished && endT >= 0.12) { flourished = true; sound.play('signature_flourish'); }
      },

      draw(g) {
        draw(g, 'revive-pen/scrap_paper', PAPER.x, PAPER.y);
        g.drawImage(layer, 0, 0);

        // Ink meter, well away from the scribbling hand.
        g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 7;
        g.beginPath(); g.roundRect(METER.x, METER.y, METER.w, METER.h, 26); g.fill(); g.stroke();
        const h = Math.max(0, (METER.h - 12) * ink);
        if (h > 4) { g.fillStyle = '#2E86FF'; g.beginPath(); g.roundRect(METER.x + 6, METER.y + METER.h - 6 - h, METER.w - 12, h, Math.min(20, h / 2)); g.fill(); }
        text.drawDisplayText(g, 'INK', METER.x + METER.w / 2, METER.y - 30, { size: 36 });

        if (phase === 'win') {
          const k = ease.outCubic(clamp((endT - 0.08) / 0.36, 0, 1));
          const [x, y] = k > 0 ? flourish(g, k) : [pen.x, pen.y];
          const b = clamp((endT - 0.44) / 0.16, 0, 1);
          draw(g, 'revive-pen/ballpoint', x, y, { rot: 0.45 - Math.sin(b * Math.PI) * 1.1, scaleX: bow.sx, scaleY: bow.sy });
          if (endT >= 0.2) text.drawDisplayText(g, 'INK!', 290, 150, { size: 120, fill: '#2E86FF', rot: -0.08, scale: ease.outBack(clamp((endT - 0.2) / 0.2, 0, 1)), shadow: 7 });
        } else {
          const jitter = moved < 0.1 ? Math.sin(t * 70) * 0.06 : 0;
          draw(g, 'revive-pen/ballpoint', pen.x, pen.y, { rot: 0.45 + jitter });
          if (!woke) {                                              // show the gesture until the first fast stroke
            g.save(); g.strokeStyle = '#2E86FF'; g.lineWidth = 8; g.lineCap = 'round'; g.setLineDash([4, 20]); g.lineDashOffset = -t * 90;
            g.beginPath(); g.moveTo(220, 380);
            for (let i = 1; i <= 6; i++) g.lineTo(220 + i * 65, i % 2 ? 300 : 440);
            g.stroke(); g.restore();
          }
          if (this.hint) {
            const slow = this.hint === 'FASTER!';
            text.drawDisplayText(g, this.hint, HINT.x + (slow ? Math.sin(t * 45) * 7 : 0), HINT.y,
              { size: slow ? 92 : 68, fill: slow ? '#FF4B3E' : '#FFFDF6', rot: -0.04, scale: 1 + Math.sin(t * 10) * 0.04, shadow: 6 });
          }
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        pen = onPaper({ x: p.x, y: p.y - (p.type === 'touch' ? LIFT : 0) }); last = p.time; speed = 0;
      },
      pointerMove(p) { if (last !== null && phase === 'play' && api.timeLeft() > 0) move(p); },
      pointerUp() { last = null; },
      destroy() { scratch.stop(); particles.clear(); },
    };
  },
};
