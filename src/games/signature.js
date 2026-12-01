// SIGNATURE LINE — trace the squiggle without leaving the box.  (Tuesday · gesture: trace)
//
// Same structure as wipe-monitor.js. The squiggle is a list of points; `at` is how far along it you are.
// You move forward only when the pen is near the next points, so crossing loops can't be skipped.
// Lifting is fine: put the pen back near the pulsing dot and carry on.

const PAPER = { x: 512, y: 370 };
const BOX = { x: 512, y: 458, w: 590, h: 220 };
const SAMPLES = 220;
const LOOK_AHEAD = 14;           // points
const WIN_AT = 0.96;             // share of the squiggle that counts as "reached the flag"
const SPEED_BUDGET = 420;        // px of squiggle per second of timer: longer squiggles get fewer loops
const FINISH = 0.6;

export default {
  id: 'signature',
  title: 'Signature Line',
  verb: 'SIGN!',
  day: 2,
  gesture: 'trace',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#FF8A1E',
  sprites: ['signature/contract', 'signature/fountain_pen', 'signature/ink_blot', 'signature/folder', 'signature/stamp_approved',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['pen_scratch', 'signature_flourish', 'ink_blot', 'stamp_thunk', 'success_jingle'],
  successLines: ['Legally binding. Probably.', 'What a signature.', 'Autograph hunters take note.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, width, height } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more loops, a narrower path, a slightly tighter box ----
    const tolerance = lerp(60, 36, difficulty);
    const shrink = lerp(0, 24, difficulty);
    const box = { l: BOX.x - BOX.w / 2 + shrink, r: BOX.x + BOX.w / 2 - shrink, t: BOX.y - BOX.h / 2 + shrink / 2, b: BOX.y + BOX.h / 2 - shrink / 2 };
    const tall = rng.range(40, 52), curl = rng.range(30, 44), phaseShift = rng.range(0, 1);

    function squiggle(loops) {
      const pts = [];
      let length = 0;
      for (let i = 0; i <= SAMPLES; i++) {
        const u = i / SAMPLES, a = u * loops * Math.PI * 2;
        const x = lerp(box.l + 78, box.r - 78, u) - Math.sin(a) * curl * Math.min(1, u * 6, (1 - u) * 6);
        const y = BOX.y - (1 - Math.cos(a)) * tall + tall + Math.sin(u * 7 + phaseShift * 6) * 10 * Math.min(1, u * 5);
        if (i) length += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y);
        pts.push({ x, y });
      }
      return { pts, length };
    }
    let loops = Math.round(lerp(2, 4, difficulty));
    let line = squiggle(loops);
    while (loops > 1 && line.length > api.duration * SPEED_BUDGET) line = squiggle(--loops);   // keep it winnable
    const pts = line.pts;

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let down = false, drawing = false, last = null, at = 0;
    let moved = 0, strokeSpeed = 0, blot = null, stamped = false, flourished = false;
    const strokes = [];
    const nib = { x: pts[0].x - 112, y: pts[0].y + 64 };
    const particles = fx.createParticles();
    const scratch = sound.loop('pen_scratch');

    // The ink goes exactly where the finger is (changed 2026-12-01: a lift above the finger looked misaligned in user testing).
    const penPoint = (p) => ({ x: p.x, y: p.y });
    const inside = (q) => q.x >= box.l && q.x <= box.r && q.y >= box.t && q.y <= box.b;
    const near = (q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y) <= tolerance;

    function advance(q) {
      let best = at;
      for (let i = at + 1; i <= Math.min(SAMPLES, at + LOOK_AHEAD); i++) if (near(q, i)) best = i;
      at = best;
    }

    function stroke(a, b) {
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(1, Math.ceil(dist / 6));
      for (let s = 1; s <= steps && phase === 'play'; s++) {
        const q = { x: lerp(a.x, b.x, s / steps), y: lerp(a.y, b.y, s / steps) };
        if (!inside(q)) {                                          // out of the box: blot
          phase = 'fail'; endT = 0; blot = q; scratch.stop();
          sound.play('ink_blot'); api.fail();
          return;
        }
        strokes[strokes.length - 1].push(q);
        advance(q);
        if (at >= SAMPLES * WIN_AT) { phase = 'win'; endT = 0; scratch.stop(); api.win(); }
      }
    }

    function trace(g, list, colour, widthPx) {
      g.strokeStyle = colour; g.lineWidth = widthPx; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const s of list) {
        if (!s.length) continue;
        g.beginPath(); g.moveTo(s[0].x, s[0].y);
        for (const q of s) g.lineTo(q.x + 0.01, q.y);
        g.stroke();
      }
    }

    function drawDocument(g) {
      draw(g, 'signature/contract', PAPER.x, PAPER.y);
      g.save();
      g.fillStyle = '#FFF3D6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5; g.setLineDash([16, 12]);
      g.beginPath(); g.roundRect(box.l, box.t, box.r - box.l, box.b - box.t, 18); g.fill(); g.stroke();
      g.setLineDash([]);
      // The faint dotted guide
      g.strokeStyle = 'rgba(26,26,26,0.38)'; g.lineWidth = 7; g.lineCap = 'round'; g.setLineDash([1, 17]);
      g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
      g.setLineDash([]);
      if (phase !== 'win') {
        // Flag at the end
        const end = pts[SAMPLES];
        g.strokeStyle = '#1A1A1A'; g.lineWidth = 6; g.beginPath(); g.moveTo(end.x, end.y); g.lineTo(end.x, end.y - 62); g.stroke();
        g.fillStyle = '#FF4B3E'; g.lineWidth = 5; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(end.x, end.y - 62); g.lineTo(end.x + 44, end.y - 48); g.lineTo(end.x, end.y - 32); g.closePath(); g.fill(); g.stroke();
        // Green dot: where to start, or to carry on from
        const dot = pts[at], pulse = down ? 1 : 1 + Math.sin(t * 9) * 0.22;
        g.fillStyle = '#3DDC97'; g.beginPath(); g.arc(dot.x, dot.y, 17 * pulse, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      trace(g, strokes, '#1B2A5E', 11);
      if (phase === 'win') {                                       // glossy ink + a flourish underneath
        trace(g, strokes, 'rgba(150,175,255,0.9)', 3);
        const k = ease.outCubic(clamp(endT / 0.2, 0, 1));
        const y = box.b - 34;
        g.strokeStyle = '#1B2A5E'; g.lineWidth = 10;
        g.beginPath(); g.moveTo(box.l + 60, y);
        for (let i = 1; i <= 40 * k; i++) {
          const u = i / 40;
          g.lineTo(lerp(box.l + 60, box.r - 60, u), y + Math.sin(u * Math.PI * 3) * 13 * u - u * 14);
        }
        g.stroke();
      }
      g.restore();
    }

    return {
      // for tests / the dev tools
      get path() { return pts; },
      get at() { return at; },
      get tolerance() { return tolerance; },
      get box() { return box; },
      get loops() { return loops; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt);
        if (phase === 'play') {
          strokeSpeed += (moved / Math.max(dt, 0.001) - strokeSpeed) * Math.min(1, dt * 14);
          moved = 0;
          scratch.set({ speed: drawing && api.timeLeft() > 0 ? strokeSpeed / 700 : 0 });
        } else if (phase === 'win') {
          if (!flourished) { flourished = true; sound.play('signature_flourish'); }
          if (!stamped && endT >= 0.24) {
            stamped = true; sound.play('stamp_thunk'); fx.shake.add(8);
            particles.burst(660, 330, { kind: 'star', count: 12, speed: 420, life: 0.4 });
          }
        }
      },

      draw(g) {
        const slide = phase === 'win' ? ease.inBack(clamp((endT - 0.38) / 0.22, 0, 1)) : 0;
        g.save(); g.translate(0, slide * 520);                     // the contract drops into the folder
        drawDocument(g);
        if (phase === 'win' && endT >= 0.16) {
          const k = ease.inQuad(clamp((endT - 0.16) / 0.08, 0, 1));
          draw(g, 'signature/stamp_approved', 660, 300, { scale: lerp(2.8, 1.15, k), rot: -0.2, alpha: 0.4 + 0.6 * k });
        }
        g.restore();
        if (phase === 'win' && endT >= 0.3) {
          const rise = ease.outBack(clamp((endT - 0.3) / 0.2, 0, 1));
          draw(g, 'signature/folder', 512, height + 300 - rise * 290);
        }
        if (blot) {
          draw(g, 'signature/ink_blot', blot.x, blot.y, { scale: ease.outBack(clamp(endT / 0.2, 0, 1)) });
          text.drawDisplayText(g, 'BLOT!', clamp(blot.x, 200, width - 200), blot.y - 100, { size: 80, fill: '#FF4B3E', rot: -0.1 });
        }
        if (phase !== 'win') draw(g, 'signature/fountain_pen', nib.x, nib.y, { rot: -2.45, scale: 0.85 });   // body hangs down-right, below the line
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        down = true;
        const q = penPoint(p);
        nib.x = q.x; nib.y = q.y; last = q;
        drawing = inside(q) && near(q, at);                        // ink starts only at the dot
        if (drawing) strokes.push([q]);
      },
      pointerMove(p) {
        if (phase !== 'play') return;
        const q = penPoint(p);
        nib.x = q.x; nib.y = q.y;
        if (!down) return;
        if (!drawing && inside(q) && near(q, at)) { drawing = true; strokes.push([q]); }
        else if (drawing) { moved += Math.hypot(q.x - last.x, q.y - last.y); stroke(last, q); }
        last = q;
      },
      pointerUp() { down = false; drawing = false; },
      destroy() { scratch.stop(); particles.clear(); },
    };
  },
};
