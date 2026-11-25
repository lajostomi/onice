// BOX & ARROW — draw a line from IDEA to PROFIT without running through any other box.  (Wednesday · gesture: trace)
//
// Same structure as wipe-monitor.js. The line starts in IDEA; the moment it reaches PROFIT it wins.
// Entering another box fails; lifting early just wipes the line.

const BOARD = { x: 512, y: 370 };
const IDEA = { w: 200, h: 130 }, PROFIT = { w: 220, h: 140 }, OTHER = { w: 190, h: 120 };
const FORGIVE = 10;             // obstacles are hit this much inside their edge
const FINISH = 0.6;
const LABELS = ['MEETING', 'PIVOT', '???', 'MORE DATA', 'LEGAL', 'REBRAND'];

export default {
  id: 'box-arrow',
  title: 'Box & Arrow',
  verb: 'CONNECT!',
  day: 3,
  gesture: 'trace',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#9B4DFF',
  sprites: ['box-arrow/whiteboard', 'box-arrow/box_idea', 'box-arrow/box_profit', 'box-arrow/box_other', 'box-arrow/arrow_head', 'box-arrow/coin',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['chalk_draw', 'arrow_snap', 'coin_shower', 'board_oops', 'success_jingle'],
  successLines: ['Step 2: solved.', 'Investors are weeping.', 'That’s a business model.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, width, height } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: 0 → 3 boxes in the way; PROFIT drifts late in the day ----
    const count = Math.min(3, Math.floor(difficulty * 3.99));
    const idea = { x: 222, y: rng.range(260, 480), ...IDEA };
    const profit = { x: 800, y: rng.range(280, 460), ...PROFIT };
    const drift = difficulty > 0.75 ? 70 : 0, baseY = profit.y;
    const slots = { 0: [], 1: [512], 2: [425, 600], 3: [425, 600, 512] }[count];
    // Boxes stay between y 250 and 500, so there is always a way over the top or underneath.
    // Three heights, 125 px apart, mean boxes never overlap each other.
    const ys = count === 3 ? rng.shuffle([250, 375, 500]) : rng.shuffle([260, 490]);
    const labels = rng.shuffle(LABELS);
    const others = slots.map((x, i) => ({ x, y: count === 1 ? lerp(idea.y, profit.y, 0.5) : ys[i], label: labels[i], ...OTHER }));

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let drawing = false, line = [], moved = 0, strokeSpeed = 0, hit = null, coinsPlayed = false;
    const coins = [];
    const particles = fx.createParticles();
    const chalk = sound.loop('chalk_draw');

    const within = (p, b, grow = 0) => Math.abs(p.x - b.x) <= b.w / 2 + grow && Math.abs(p.y - b.y) <= b.h / 2 + grow;

    function addPoint(q) {
      line.push(q);
      const blocker = others.find((b) => within(q, b, -FORGIVE));
      if (blocker) {
        phase = 'fail'; endT = 0; drawing = false; hit = blocker;
        chalk.stop(); sound.play('board_oops'); api.fail();
      } else if (within(q, profit, 6)) {
        phase = 'win'; endT = 0; drawing = false;
        chalk.stop(); sound.play('arrow_snap'); fx.shake.add(7);
        for (let i = 0; i < 16; i++) coins.push({ x: rng.range(620, 960), y: rng.range(-260, -20), v: rng.range(500, 900), spin: rng.range(0, 6) });
        api.win();
      }
    }

    /** The line after the finish "irons out" the wobbles: each point averaged with its neighbours. */
    function smoothed(k) {
      const n = 8;
      return line.map((q, i) => {
        let x = 0, y = 0, m = 0;
        for (let j = Math.max(0, i - n); j <= Math.min(line.length - 1, i + n); j++) { x += line[j].x; y += line[j].y; m++; }
        const end = Math.min(1, Math.min(i, line.length - 1 - i) / n);     // the ends stay put
        return { x: lerp(q.x, x / m, k * end), y: lerp(q.y, y / m, k * end) };
      });
    }

    function path(g, pts, colour, w) {
      if (pts.length < 2) return;
      g.strokeStyle = colour; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
    }

    return {
      // for tests / the dev tools
      get boxes() { return { idea, profit: { ...profit }, others }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt);
        if (phase === 'play') {
          profit.y = baseY + Math.sin(t * 2 * api.speed) * drift;
          strokeSpeed += (moved / Math.max(dt, 0.001) - strokeSpeed) * Math.min(1, dt * 14);
          moved = 0;
          chalk.set({ speed: drawing && api.timeLeft() > 0 ? strokeSpeed / 900 : 0 });
        }
        if (phase === 'win') {
          for (const c of coins) c.y += c.v * dt;
          if (!coinsPlayed && endT >= 0.14) { coinsPlayed = true; sound.play('coin_shower'); particles.burst(profit.x, profit.y, { kind: 'star', count: 14, speed: 460, life: 0.5 }); }
        }
      },

      draw(g) {
        draw(g, 'box-arrow/whiteboard', BOARD.x, BOARD.y);
        if (phase === 'play' && difficulty < 0.3 && !line.length) {     // a marching arc shows the idea
          g.save(); g.strokeStyle = 'rgba(46,134,255,0.7)'; g.lineWidth = 7; g.setLineDash([16, 14]); g.lineDashOffset = -t * 60;
          g.beginPath(); g.moveTo(idea.x + 110, idea.y); g.quadraticCurveTo(512, Math.min(idea.y, profit.y) - 150, profit.x - 120, profit.y); g.stroke(); g.restore();
        }
        for (const b of others) {
          const shake = hit === b ? Math.sin(endT * 70) * 12 * Math.max(0, 1 - endT * 2) : 0;
          draw(g, 'box-arrow/box_other', b.x + shake, b.y);
          text.drawDisplayText(g, b.label, b.x + shake, b.y, { size: b.label.length > 7 ? 30 : 38 });
        }
        const pulse = phase === 'play' && !drawing ? 1 + Math.sin(t * 8) * 0.04 : 1;
        draw(g, 'box-arrow/box_idea', idea.x, idea.y, { scale: pulse });
        const pop = phase === 'win' ? 1 + Math.sin(clamp(endT / 0.3, 0, 1) * Math.PI) * 0.22 : 1;
        draw(g, 'box-arrow/box_profit', profit.x, profit.y, { scale: pop });

        const shown = phase === 'win' ? smoothed(ease.outCubic(clamp(endT / 0.16, 0, 1))) : line;
        path(g, shown, '#2B3A67', phase === 'win' ? 16 : 12);
        if (phase === 'win' && shown.length > 6) {
          const a = shown[Math.max(0, shown.length - 12)], z = shown[shown.length - 1];
          const edge = { x: profit.x - profit.w / 2 - 18, y: clamp(z.y, profit.y - 50, profit.y + 50) };
          const tip = z.x < profit.x - profit.w / 2 + 30 ? edge : z;
          draw(g, 'box-arrow/arrow_head', tip.x, tip.y, { rot: Math.atan2(z.y - a.y, z.x - a.x), scale: ease.outBack(clamp(endT / 0.2, 0, 1)) });
          // A profit graph rockets up out of the box.
          const k = ease.outCubic(clamp((endT - 0.1) / 0.35, 0, 1));
          const graph = [[-100, -80], [-62, -112], [-32, -96], [4, -152], [34, -132], [92, -246]].map(([x, y]) => ({ x: profit.x + x, y: profit.y + y }));
          const upto = k * (graph.length - 1), i = Math.floor(upto);
          const partial = graph.slice(0, i + 1);
          if (i < graph.length - 1) partial.push({ x: lerp(graph[i].x, graph[i + 1].x, upto - i), y: lerp(graph[i].y, graph[i + 1].y, upto - i) });
          path(g, partial, '#1A1A1A', 20); path(g, partial, '#3DDC97', 11);
          for (const c of coins) draw(g, 'box-arrow/coin', c.x, c.y, { scaleX: Math.max(0.2, Math.abs(Math.cos(endT * 12 + c.spin))) });
        }
        if (phase === 'fail') {
          g.fillStyle = `rgba(255,75,62,${0.2 * Math.max(0, 1 - endT * 2)})`; g.fillRect(0, 0, width, height);
          text.drawDisplayText(g, `STUCK IN ${hit.label}!`, 512, 150, { size: 74, fill: '#FF4B3E', rot: -0.06, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 6 });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || !within(p, idea, 24)) return;
        drawing = true; line = [{ x: p.x, y: p.y }];
      },
      pointerMove(p) {
        if (!drawing || phase !== 'play') return;
        const from = line[line.length - 1];
        const dist = Math.hypot(p.x - from.x, p.y - from.y);
        if (dist < 3) return;
        moved += dist;
        const steps = Math.ceil(dist / 8);
        for (let s = 1; s <= steps && phase === 'play'; s++) addPoint({ x: lerp(from.x, p.x, s / steps), y: lerp(from.y, p.y, s / steps) });
      },
      pointerUp() { if (drawing && phase === 'play') { drawing = false; line = []; } },
      destroy() { chalk.stop(); particles.clear(); },
    };
  },
};
