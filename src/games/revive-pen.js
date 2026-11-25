// REVIVE THE PEN — draw until the ink comes back.  (Friday · gesture: rub)
//
// Same structure as wipe-monitor.js. The pen ran dry halfway through writing WEEKEND. At first it writes
// nothing at all; keep drawing (anything, at any pace) and the blue sputters back. Then it finishes the word.

const PAPER = { x: 470, y: 400, left: 110, right: 830, top: 160, bottom: 645 };
const METER = { x: 918, y: 200, w: 52, h: 420 };
const PX_PER_S = 600;           // a relaxed drawing pace: the target never asks for more than the timer allows
const LIFT = 60;                // on touch the nib sits above the finger
const HINT = { x: 470, y: 510 };         // on the empty part of the paper: draw here
const DRY = 0.35;               // share of the drawing that leaves no mark at all
const BLUE = '#1E5ADC';

// The word, as pen strokes. Each letter is drawn in a 1 × 1 box.
const E = [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.75, 0.5]]];
const LETTERS = {
  W: [[[0, 0], [0.25, 1], [0.5, 0.35], [0.75, 1], [1, 0]]],
  E,
  K: [[[0, 0], [0, 1]], [[1, 0], [0, 0.58], [1, 1]]],
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  D: [[[0, 0], [0, 1], [0.55, 1], [0.92, 0.78], [1, 0.5], [0.92, 0.22], [0.55, 0], [0, 0]]],
};
const WORD = { x: 175, y: 235, w: 62, h: 118, step: 88 };
const place = (letter, i) => LETTERS[letter].map((line) => line.map(([u, v]) => [WORD.x + i * WORD.step + u * WORD.w, WORD.y + v * WORD.h]));
const strokes = [...'WEEKEND'].flatMap((letter, i) => place(letter, i));
// The ink gave out halfway down the K's lower leg (the 7th stroke: W, E, E, E, E, K, K).
const DRY_STROKE = 6;
const legs = strokes[DRY_STROKE];
const [knee, foot] = [legs[1], legs[2]];
const DRY_AT = [knee[0] + (foot[0] - knee[0]) * 0.5, knee[1] + (foot[1] - knee[1]) * 0.5];
const WRITTEN = strokes.slice(0, DRY_STROKE).concat([[legs[0], knee]]);
const REST = [[knee, foot], ...strokes.slice(DRY_STROKE + 1)];      // the faded leg is written again in full
const length = (line) => line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
const REST_LENGTH = REST.reduce((sum, line) => sum + length(line), 0);

const FINISH = 0.6;

function inkLine(g, line, width) {
  g.strokeStyle = BLUE; g.lineWidth = width; g.lineCap = 'round'; g.beginPath();
  line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
}

export default {
  id: 'revive-pen',
  title: 'Revive the Pen',
  verb: 'DRAW!',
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

    // ---- Difficulty: a longer line to draw ----
    const need = Math.min(lerp(1200, 2200, difficulty), duration * PX_PER_S);

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let ink = 0, pen = { x: DRY_AT[0], y: DRY_AT[1] }, last = null, speed = 0, moved = 9, used = false;
    let flourished = false;
    const layer = api.createCanvas(width, height);
    const lg = layer.getContext('2d');
    lg.lineCap = 'round';
    // What you managed to write before the ink ran out, ending in a few fading blips.
    lg.lineJoin = 'round';
    for (const line of WRITTEN) inkLine(lg, line, 11);
    lg.setLineDash([9, 17]); inkLine(lg, [knee, DRY_AT], 7); lg.setLineDash([]);
    const particles = fx.createParticles();
    const bow = fx.createSquash();
    const scratch = sound.loop('dry_scratch');

    const onPaper = (q) => ({ x: clamp(q.x, PAPER.left, PAPER.right), y: clamp(q.y, PAPER.top, PAPER.bottom) });

    function stroke(from, to) {
      const wet = clamp((ink - DRY) / (1 - DRY), 0, 1);
      if (wet <= 0) return;                                  // still bone dry: no mark at all
      // Small blue blips that grow into a solid wet line.
      lg.globalAlpha = 0.6 + wet * 0.4; lg.setLineDash([4 + wet * 60, 28 * (1 - wet)]);
      inkLine(lg, [[from.x, from.y], [to.x, to.y]], 3 + wet * 6);
      lg.setLineDash([]); lg.globalAlpha = 1;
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
        ink = Math.min(1, ink + dist / need);
        stroke(pen, next);
        moved = 0; used = true;
      }
      pen = next;
      if (ink >= 1) succeed();
    }

    // The pen finishes the word by itself. k 0 → 1; returns where the nib is.
    function finishWord(g, k) {
      let left = REST_LENGTH * k, tip = DRY_AT;
      g.save(); g.lineJoin = 'round';
      for (const line of REST) {
        if (left <= 0) break;
        const part = [line[0]];
        for (let i = 1; i < line.length && left > 0; i++) {
          const [a, b] = [line[i - 1], line[i]];
          const step = Math.hypot(b[0] - a[0], b[1] - a[1]), u = Math.min(1, left / step);
          part.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
          left -= step;
        }
        inkLine(g, part, 11);
        tip = part.at(-1);
      }
      // A proud underline once the word is whole.
      const under = clamp((endT - 0.4) / 0.14, 0, 1);
      if (under > 0) { tip = [WORD.x + 590 * under, WORD.y + WORD.h + 52 - under * 22]; inkLine(g, [[WORD.x, WORD.y + WORD.h + 52], tip], 14); }
      g.restore();
      return tip;
    }

    return {
      // for tests / the dev tools
      get ink() { return ink; },
      get need() { return need; },

      update(dt) {
        t += dt; moved += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); bow.update(dt);
        if (moved > 0.12) speed = 0;
        if (phase === 'play') scratch.set({ speed: api.timeLeft() > 0 ? speed / 1200 : 0 });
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
          const k = clamp((endT - 0.08) / 0.32, 0, 1);
          const [x, y] = k > 0 ? finishWord(g, k) : [pen.x, pen.y];
          const b = clamp((endT - 0.5) / 0.1, 0, 1);
          draw(g, 'revive-pen/ballpoint', x, y, { rot: 0.45 - Math.sin(b * Math.PI) * 1.1, scaleX: bow.sx, scaleY: bow.sy });
          if (endT >= 0.2) text.drawDisplayText(g, 'INK!', 290, 140, { size: 120, fill: '#2E86FF', rot: -0.08, scale: ease.outBack(clamp((endT - 0.2) / 0.2, 0, 1)), shadow: 7 });
        } else {
          const jitter = moved < 0.1 ? Math.sin(t * 70) * 0.06 : 0;
          draw(g, 'revive-pen/ballpoint', pen.x, pen.y, { rot: 0.45 + jitter });
          if (!used) text.drawDisplayText(g, 'DRAW ANYTHING!', HINT.x, HINT.y, { size: 68, rot: -0.04, scale: 1 + Math.sin(t * 10) * 0.04, shadow: 6 });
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
