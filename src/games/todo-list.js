// TICK THE TO-DO LIST — tap every checkbox.  (Monday · gesture: tap)
//
// Same structure as wipe-monitor.js: one definition object, create(api) returns the instance,
// everything comes from `api`.
//
// Feedback is placed where the finger isn't: the check draws itself on the box, the item gets struck
// through to the RIGHT of the finger, and the pen leans away up and to the LEFT.

const NOTE = { x: 512, y: 364, w: 540, h: 660 };               // notepad sprite centre and size
const LEFT = NOTE.x - NOTE.w / 2, TOP = NOTE.y - NOTE.h / 2;
const ROWS_TOP = TOP + 165, ROWS_H = 460;                       // area of the page the items share
const BOX_X = LEFT + 98;
const TEXT_X = BOX_X + 54, TEXT_MAX = LEFT + NOTE.w - 46 - TEXT_X;
const TICK_TIME = 0.08;                                         // spec: the check draws itself in ~80 ms
const STAMP_AT = 0.1, STAMP_HIT = 0.18, FLIP_AT = 0.4, FINISH = 0.6;
const SCALE_STEPS = [0, 2, 4, 5, 7, 9, 11, 12];                 // each tick is one note higher (major scale)
const PEN_REST = -0.7;                                          // pen leans up-left

const ITEMS = [
  'Reply to Gábor', 'Water the office plant', 'Update the spreadsheet', 'Pretend to read the memo',
  'Book meeting room', 'Eat a biscuit', 'Refill the stapler', 'Say "great question"',
  'Mute yourself', 'Find the good mug',
];
const TRAP = 'Cry in the bathroom';                             // already crossed out, no box

export default {
  id: 'todo-list',
  title: 'Tick the To-Do List',
  verb: 'TICK!',
  day: 1,
  gesture: 'tap',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#FFC93C',
  sprites: ['todo-list/notepad', 'todo-list/checkbox_empty', 'todo-list/tick_mark', 'todo-list/pen',
            'ui/stamp_done', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['tick_scribble', 'stamp_thunk', 'success_jingle'],
  successLines: ['Productivity unlocked.', 'Look at you, getting things done.', 'List: obliterated.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: 3 → 6 items (never more than there is time to tap), smaller boxes, a trap late on ----
    const count = clamp(Math.round(lerp(3, 6, difficulty)), 3, Math.max(3, Math.floor(api.duration * 2.2)));
    const boxScale = lerp(1.1, 0.9, difficulty);
    const rows = rng.shuffle(ITEMS).slice(0, count).map((label) => ({ label, trap: false }));
    if (difficulty >= 0.65) rows.splice(1 + rng.int(rows.length), 0, { label: TRAP, trap: true });

    const pitch = Math.min(92, ROWS_H / rows.length);           // ≥ 64 px even with 7 rows
    const startY = ROWS_TOP + (ROWS_H - pitch * rows.length) / 2 + pitch / 2;
    const measure = api.createCanvas(1, 1).getContext('2d');
    rows.forEach((r, i) => {
      r.y = startY + i * pitch;
      measure.font = `34px ${text.DISPLAY_FONT}`;
      r.size = Math.min(34, (34 * TEXT_MAX) / measure.measureText(r.label).width);
      measure.font = `${r.size}px ${text.DISPLAY_FONT}`;
      r.width = measure.measureText(r.label).width;
      r.done = false; r.t = 0; r.wiggle = 0;
      r.tilt = rng.range(-0.08, 0.08);                          // hand-drawn: no two boxes sit the same
    });

    // ---- State ----
    let phase = 'play', winT = 0, t = 0, ticks = 0;
    let stamped = false;
    let lastRow = null;
    const pen = { x: LEFT - 60, y: 560, rot: -0.35 };
    const particles = fx.createParticles();
    const squash = fx.createSquash();

    // The path the pen tip follows while the check is drawn (relative to the box centre).
    const tickPath = (k) => {
      const s = boxScale * 1.15;
      const a = [-18, -6], b = [0, 12], c = [36, -34];
      const [p, q, u] = k < 0.35 ? [a, b, k / 0.35] : [b, c, (k - 0.35) / 0.65];
      return { x: lerp(p[0], q[0], u) * s, y: lerp(p[1], q[1], u) * s };
    };

    function tick(row) {
      row.done = true; row.t = 0; lastRow = row;
      sound.play('tick_scribble', { pitch: Math.pow(2, SCALE_STEPS[Math.min(ticks, SCALE_STEPS.length - 1)] / 12) });
      ticks++;
      squash.hit(0.06);                                         // the page jolts a little under the pen
      particles.burst(BOX_X - 34, row.y - 26, { kind: 'star', count: 4, speed: 170, life: 0.45, size: 0.6 });
      if (rows.every((r) => r.done || r.trap)) {
        phase = 'win'; winT = 0;
        api.win();                                              // timer stops; the finish plays out below
      }
    }

    function updateFinish(dt) {
      winT += dt;
      if (!stamped && winT >= STAMP_HIT) {                      // THUNK
        stamped = true;
        sound.play('stamp_thunk');
        squash.hit(0.3);
        for (const side of [-1, 1]) {                           // burst from the stamp's ends, so DONE stays readable
          particles.burst(NOTE.x + 40 + side * 210, NOTE.y + 40 - side * 46, { kind: 'star', count: 8, speed: 420, life: 0.55 });
          particles.burst(NOTE.x + 40 + side * 210, NOTE.y + 40 - side * 46, { kind: 'sparkle', count: 6, speed: 300, life: 0.55 });
        }
      }
    }

    function drawRow(g, r) {
      const wob = Math.sin(r.wiggle * 30) * 8 * r.wiggle;
      if (!r.trap) {
        draw(g, 'todo-list/checkbox_empty', BOX_X, r.y, { scale: boxScale, rot: r.tilt });
      }
      g.save();
      g.font = `${r.size}px ${text.DISPLAY_FONT}`;
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = r.trap || (r.done && r.t > 0.18) ? '#8C8C8C' : '#1A1A1A';
      g.fillText(r.label, TEXT_X + wob, r.y + 2);
      g.restore();
      // Strike-through: the trap arrives crossed out; ticked items get crossed out left → right.
      const strike = r.trap ? 1 : r.done ? ease.outQuad(clamp((r.t - 0.05) / 0.15, 0, 1)) : 0;
      if (strike > 0) {
        g.save();
        g.strokeStyle = r.trap ? '#1A1A1A' : '#FF4B3E'; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(TEXT_X - 6 + wob, r.y + 5);
        g.quadraticCurveTo(TEXT_X + r.width * strike * 0.5, r.y - 3, TEXT_X - 6 + (r.width + 14) * strike, r.y + 1);
        g.stroke(); g.restore();
      }
      if (r.done) {                                             // reveal the check from left to right
        const s = boxScale * 1.15, k = clamp(r.t / TICK_TIME, 0, 1);
        const cx = BOX_X + 8 * s, cy = r.y - 10 * s;
        g.save();
        g.beginPath(); g.rect(cx - 40 * s, cy - 40 * s, 80 * s * k, 80 * s); g.clip();
        draw(g, 'todo-list/tick_mark', cx, cy, { scale: s });
        g.restore();
      }
    }

    function drawPage(g) {
      draw(g, 'todo-list/notepad', NOTE.x, NOTE.y);
      for (const r of rows) drawRow(g, r);
      if (phase === 'win' && winT >= STAMP_AT) {                // the stamp drops in from "above the page"
        const k = ease.inQuad(clamp((winT - STAMP_AT) / (STAMP_HIT - STAMP_AT), 0, 1));
        draw(g, 'ui/stamp_done', NOTE.x + 40, NOTE.y + 40, { scale: lerp(3.2, 1.55, k), rot: -0.22, alpha: 0.4 + 0.6 * k });
      }
    }

    // ---- Instance ----
    return {
      // for tests / the dev tools
      get targets() { return rows.filter((r) => !r.done && !r.trap).map((r) => ({ x: BOX_X, y: r.y })); },
      get trapPosition() { const r = rows.find((o) => o.trap); return r ? { x: BOX_X, y: r.y } : null; },
      get itemCount() { return count; },

      update(dt) {
        t += dt;
        squash.update(dt); particles.update(dt);
        for (const r of rows) { if (r.done) r.t += dt; r.wiggle = Math.max(0, r.wiggle - dt * 3); }
        if (phase === 'win') updateFinish(dt);

        // Pen: scribbles the newest check, then hovers up-left of it.
        if (lastRow && lastRow.t < TICK_TIME) {
          const p = tickPath(lastRow.t / TICK_TIME);
          pen.x = BOX_X + p.x; pen.y = lastRow.y + p.y; pen.rot = PEN_REST;
        } else {
          const home = lastRow ? { x: BOX_X - 62, y: lastRow.y - 14, rot: PEN_REST } : { x: LEFT - 50, y: 560, rot: -0.35 };
          const ease1 = Math.min(1, dt * 12);
          pen.x += (home.x - pen.x) * ease1;
          pen.y += (home.y + Math.sin(t * 5) * 5 - pen.y) * ease1;
          pen.rot += (home.rot - pen.rot) * ease1;
        }
      },

      draw(g) {
        const enter = ease.outBack(clamp(t / 0.3, 0, 1));
        const flip = phase === 'win' ? ease.inQuad(clamp((winT - FLIP_AT) / (FINISH - FLIP_AT), 0, 1)) : 0;
        if (flip > 0) draw(g, 'todo-list/notepad', NOTE.x, NOTE.y);       // the fresh page underneath

        g.save();
        // Pop in, jolt on each tick, and finally flip away over the spiral at the top.
        g.translate(NOTE.x, TOP + 50 - flip * 70);
        g.rotate(-0.3 * flip);
        g.scale((0.85 + 0.15 * enter) * squash.sx, (0.85 + 0.15 * enter) * squash.sy * (1 - 0.93 * flip));
        g.translate(-NOTE.x, -(TOP + 50));
        drawPage(g);
        g.restore();

        // Early in the day: a pulsing ring shows where to tap first.
        if (ticks === 0 && difficulty < 0.3) {
          const first = rows.find((r) => !r.trap);
          g.save(); g.strokeStyle = '#FF4B3E'; g.lineWidth = 6; g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 8);
          g.beginPath(); g.arc(BOX_X, first.y, 44 + Math.sin(t * 8) * 6, 0, Math.PI * 2); g.stroke(); g.restore();
        }

        draw(g, 'todo-list/pen', pen.x, pen.y, { rot: pen.rot, scale: 0.85, alpha: 1 - flip });
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        // Generous target: the box plus finger-sized padding, the full height of the row.
        const row = rows.find((r) => Math.abs(p.y - r.y) <= pitch / 2 && p.x >= BOX_X - 80 && p.x <= BOX_X + 70);
        if (!row || row.done) return;
        if (row.trap) { row.wiggle = 1; sound.play('ui_tap', { pitch: 0.55 }); return; }   // nothing to tick
        tick(row);
      },
      pointerMove() {}, pointerUp() {},
      destroy() { particles.clear(); },
    };
  },
};
