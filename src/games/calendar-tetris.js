// CALENDAR TETRIS — drag the new meeting into the one slot that fits.  (Wednesday · gesture: drag)
//
// Same structure as wipe-monitor.js. The week is a 5 × 5 grid; `busy` marks taken hours.

const CAL = { x: 430, y: 372 };
const GRID = { x: CAL.x - 390 + 105, y: CAL.y - 290 + 105, cw: 130, rh: 90, cols: 5, rows: 5 };
const TRAY = { x: 920, y: 372 };               // centre of the waiting block
const LIFT = 36;                               // the held block floats above the finger
const FITS = 0.5;                              // share of the block that must be over the gap
const ON_GRID = 0.35;                          // less than this over the calendar = sent back to the tray
const LAND = 0.1, FINISH = 0.6;

const NAMES = ['Standup', 'Sync', '1-on-1', 'Review', 'Retro', 'Budget', 'Demo', 'Q&A', 'Planning', 'Huddle', 'Check-in', 'Pre-meet'];
const COLOURS = ['#2E86FF', '#3DDC97', '#7B5CFF', '#FF77C8', '#FF8A1E', '#00B8C4'];

export default {
  id: 'calendar-tetris',
  title: 'Calendar Tetris',
  verb: 'SCHEDULE!',
  day: 3,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#FF7A6B',
  sprites: ['calendar-tetris/calendar', 'calendar-tetris/meeting_block', 'calendar-tetris/tick_small', 'calendar-tetris/stamp_booked',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['block_pickup', 'block_snap', 'double_booked', 'stamp_thunk', 'success_jingle'],
  successLines: ['Fully booked. Fully smug.', 'Fits like a glove.', 'Your afternoon is gone. Well done.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: a longer meeting, plus gaps that are too small ----
    const hours = 1 + Math.min(2, Math.floor(difficulty * 2.99));
    const bw = GRID.cw, bh = GRID.rh * hours;
    const columns = rng.shuffle([0, 1, 2, 3, 4]);
    const gap = { col: columns[0], row: rng.int(GRID.rows - hours + 1) };
    const free = new Set();
    for (let i = 0; i < hours; i++) free.add(`${gap.col},${gap.row + i}`);
    if (difficulty > 0.35 && hours > 1) {                       // decoys: free, but shorter than the meeting
      for (const col of columns.slice(1, difficulty > 0.7 ? 3 : 2)) {
        const len = 1 + rng.int(hours - 1), row = rng.int(GRID.rows - len + 1);
        for (let i = 0; i < len; i++) free.add(`${col},${row + i}`);
      }
    }
    // Fill everything else with meetings (1 or 2 hours long).
    const meetings = [];
    const names = rng.shuffle(NAMES);
    for (let col = 0; col < GRID.cols; col++) {
      for (let row = 0; row < GRID.rows;) {
        if (free.has(`${col},${row}`)) { row++; continue; }
        let len = 1;
        if (row + 1 < GRID.rows && !free.has(`${col},${row + 1}`) && rng.chance(0.45)) len = 2;
        meetings.push({ col, row, len, name: names[meetings.length % names.length], colour: rng.pick(COLOURS) });
        row += len;
      }
    }

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, stamped = false;
    const home = { x: TRAY.x - bw / 2, y: TRAY.y - bh / 2 };
    const block = { x: home.x, y: home.y };                     // top-left corner
    let held = false, grab = { x: 0, y: 0 }, from = null;
    const particles = fx.createParticles();
    const squash = fx.createSquash();

    const cellX = (col) => GRID.x + col * GRID.cw, cellY = (row) => GRID.y + row * GRID.rh;
    const target = { x: cellX(gap.col), y: cellY(gap.row) };
    const overlap = (r) => {                                    // share of the block lying inside rectangle r
      const w = Math.max(0, Math.min(block.x + bw, r.x + r.w) - Math.max(block.x, r.x));
      const h = Math.max(0, Math.min(block.y + bh, r.y + r.h) - Math.max(block.y, r.y));
      return (w * h) / (bw * bh);
    };

    function release() {
      held = false;
      if (overlap({ ...target, w: bw, h: bh }) >= FITS) {
        phase = 'win'; endT = 0; from = { ...block };
        api.win();
      } else if (overlap({ x: GRID.x, y: GRID.y, w: GRID.cw * GRID.cols, h: GRID.rh * GRID.rows }) >= ON_GRID) {
        phase = 'fail'; endT = 0;
        sound.play('double_booked'); api.fail();
      }                                                         // otherwise it glides back to the tray
    }

    function drawBlock(g, x, y, w, h, colour, label, size = 24) {
      g.fillStyle = colour; g.strokeStyle = '#1A1A1A'; g.lineWidth = 4;
      g.beginPath(); g.roundRect(x + 5, y + 5, w - 10, h - 10, 12); g.fill(); g.stroke();
      g.font = `${size}px ${text.DISPLAY_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.lineJoin = 'round'; g.strokeText(label, x + w / 2, y + h / 2);
      g.fillStyle = '#FFFDF6'; g.fillText(label, x + w / 2, y + h / 2);
    }

    function drawNewBlock(g, x, y, lifted) {
      if (lifted) { g.fillStyle = 'rgba(26,26,26,0.22)'; g.beginPath(); g.roundRect(x + 16, y + 22, bw - 8, bh - 8, 12); g.fill(); }
      draw(g, 'calendar-tetris/meeting_block', x, y, { scaleY: hours });
      text.drawDisplayText(g, 'NEW', x + bw / 2, y + bh / 2 - 16, { size: 34 });
      text.drawDisplayText(g, `${hours} h`, x + bw / 2, y + bh / 2 + 20, { size: 28 });
    }

    return {
      // for tests / the dev tools
      get home() { return { x: block.x + bw / 2, y: block.y + bh / 2 }; },
      get target() { return { x: target.x + bw / 2, y: target.y + bh / 2 }; },
      get busySpot() { const m = meetings.find((o) => o.col !== gap.col) || meetings[0]; return { x: cellX(m.col) + bw / 2, y: cellY(m.row) + bh / 2 }; },
      get hours() { return hours; },
      get lift() { return LIFT; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); squash.update(dt);
        if (phase === 'play' && !held) {
          const k = Math.min(1, dt * 14);
          block.x += (home.x - block.x) * k; block.y += (home.y - block.y) * k;
        }
        if (phase === 'win') {
          const k = ease.outBack(clamp(endT / LAND, 0, 1));
          block.x = lerp(from.x, target.x, k); block.y = lerp(from.y, target.y, k);
          if (from && endT >= LAND && !from.landed) {
            from.landed = true; sound.play('block_snap'); squash.hit(0.12);
            particles.burst(target.x + bw / 2, target.y + bh / 2, { kind: 'star', count: 12, speed: 420, life: 0.45 });
          }
          if (!stamped && endT >= 0.36) { stamped = true; sound.play('stamp_thunk'); fx.shake.add(9); squash.hit(0.2); }
        }
      },

      draw(g) {
        g.save();
        g.translate(CAL.x, CAL.y); g.scale(squash.sx, squash.sy); g.translate(-CAL.x, -CAL.y);
        draw(g, 'calendar-tetris/calendar', CAL.x, CAL.y);
        for (const m of meetings) drawBlock(g, cellX(m.col), cellY(m.row), GRID.cw, GRID.rh * m.len, m.colour, m.name);
        if (phase === 'play' && difficulty < 0.3) {             // early on, the right gap pulses
          g.strokeStyle = '#FF4B3E'; g.lineWidth = 7; g.globalAlpha = 0.5 + 0.45 * Math.sin(t * 9);
          g.beginPath(); g.roundRect(target.x + 7, target.y + 7, bw - 14, bh - 14, 12); g.stroke(); g.globalAlpha = 1;
        }
        if (phase === 'play' && held) {                         // outline of where it would land
          const col = Math.round((block.x - GRID.x) / GRID.cw), row = Math.round((block.y - GRID.y) / GRID.rh);
          if (col >= 0 && col < GRID.cols && row >= 0 && row <= GRID.rows - hours) {
            g.strokeStyle = '#1A1A1A'; g.lineWidth = 5; g.setLineDash([12, 9]);
            g.strokeRect(cellX(col) + 3, cellY(row) + 3, bw - 6, bh - 6); g.setLineDash([]);
          }
        }
        if (phase === 'win') {
          drawNewBlock(g, block.x, block.y, false);
          for (const m of meetings) {                            // a wave of ticks, left to right
            const at = 0.12 + (m.col * 3 + m.row) * 0.016;
            const k = clamp((endT - at) / 0.12, 0, 1);
            if (k > 0) draw(g, 'calendar-tetris/tick_small', cellX(m.col) + GRID.cw - 30, cellY(m.row) + 28, { scale: ease.outBack(k) });
          }
        }
        g.restore();

        if (phase === 'play') drawNewBlock(g, block.x, block.y, held);
        if (phase === 'win' && endT >= 0.28) {
          const k = ease.inQuad(clamp((endT - 0.28) / 0.08, 0, 1));
          draw(g, 'calendar-tetris/stamp_booked', CAL.x + 20, CAL.y + 40, { scale: lerp(3, 1.7, k), rot: -0.2, alpha: 0.4 + 0.6 * k });
        }
        if (phase === 'fail') {
          const x = block.x + Math.sin(endT * 60) * 12 * Math.max(0, 1 - endT * 2);
          drawNewBlock(g, x, block.y, false);
          g.fillStyle = 'rgba(255,75,62,0.55)'; g.beginPath(); g.roundRect(x, block.y, bw, bh, 12); g.fill();
          text.drawDisplayText(g, 'DOUBLE BOOKED!', 512, 384, { size: 84, fill: '#FF4B3E', rot: -0.09, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 7 });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || held) return;
        const pad = 45;                                          // finger-sized grab area
        if (p.x < block.x - pad || p.x > block.x + bw + pad || p.y < block.y - pad || p.y > block.y + bh + pad) return;
        held = true; grab = { x: block.x - p.x, y: block.y - p.y - LIFT };
        block.x = p.x + grab.x; block.y = p.y + grab.y;
        sound.play('block_pickup');
      },
      pointerMove(p) { if (phase === 'play' && held) { block.x = p.x + grab.x; block.y = p.y + grab.y; } },
      pointerUp(p) {
        if (phase !== 'play' || !held) return;
        block.x = p.x + grab.x; block.y = p.y + grab.y;
        release();
      },
      destroy() { particles.clear(); },
    };
  },
};
