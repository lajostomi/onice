// PRINTER JAM — wiggle the stuck paper out without tearing it.  (Friday · gesture: drag)
//
// Same structure as wipe-monitor.js. Every left-right swing frees a bit more of the sheet. Pulling
// straight down too hard tears it.

const PRINTER = { x: 512, y: 240 };
const SLOT_Y = 342;
const SHEET_H = 380;
const OUT_START = 80;                 // px already sticking out
const OUT_END = 318;                  // px out when every swing is done
const SWING = 50;                     // px sideways that make one swing
const SWINGS_PER_SECOND = 2.8;        // never ask for more than this
const YANK_PX = 100;                  // a straight pull this long (at yank speed) tears the paper
const WINDOW_MS = 120;
const FINISH = 0.6;

export default {
  id: 'printer-jam',
  title: 'Printer Jam',
  verb: 'UNJAM!',
  day: 5,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#C1292E',
  sprites: ['printer-jam/printer_body', 'printer-jam/jam_sheet', 'printer-jam/jam_sheet_torn', 'printer-jam/print_smiley', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['paper_creak', 'paper_free', 'paper_rip', 'printer_purr', 'success_jingle'],
  successLines: ['You are the IT department now.', 'Not a single tear.', 'PC LOAD: HAPPY.'],

  create(api) {
    const { sprites, sound, fx, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more swings, and a harder pull tears more easily ----
    const need = clamp(Math.round(lerp(4, 8, difficulty)), 3, Math.floor(duration * SWINGS_PER_SECOND));
    const yankSpeed = lerp(1500, 1000, difficulty);     // px/s downward

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let swings = 0, out = OUT_START, held = false, origin = null, offset = 0;
    let anchor = 0, dir = 0, history = [], used = false;
    let purred = false;
    const particles = fx.createParticles();
    const jolt = fx.createSquash();

    function tear() {
      phase = 'fail'; endT = 0; held = false;
      sound.play('paper_rip'); fx.shake.add(14);
      api.fail();
    }

    function tug() {
      swings++; jolt.hit(0.55);
      sound.play('paper_creak', { pitch: 0.9 + (swings / need) * 0.8 });
      particles.burst(512, SLOT_Y + 6, { kind: 'star', count: 3, speed: 240, life: 0.3, size: 0.7 });
      if (swings >= need) {
        phase = 'win'; endT = 0; held = false;
        sound.play('paper_free'); api.win();
      }
    }

    function move(p) {
      offset = clamp(p.x - origin.x, -90, 90);
      history.push({ x: p.x, y: p.y, time: p.time });
      while (history.length > 1 && p.time - history[0].time > WINDOW_MS) history.shift();
      // A straight, hard pull?
      const first = history[0];
      const dy = p.y - first.y, dx = Math.max(...history.map((q) => q.x)) - Math.min(...history.map((q) => q.x));
      const seconds = Math.max(0.05, (p.time - first.time) / 1000);
      if (dy >= YANK_PX && dy > dx * 2 && dy / seconds >= yankSpeed) { tear(); return; }
      // A swing is counted each time the finger travels SWING px the other way.
      const travel = p.x - anchor;
      if (dir === 0) {
        if (Math.abs(travel) >= SWING) { dir = Math.sign(travel); anchor = p.x; tug(); }
      } else if (Math.sign(travel) === dir) anchor = p.x;                      // still going: move the turning point along
      else if (Math.abs(travel) >= SWING) { dir = -dir; anchor = p.x; tug(); }
    }

    // The visible part of a sheet: whatever has come out below the slot.
    function sheet(g, name, h, shown, x, rot) {
      g.save(); g.beginPath(); g.rect(0, SLOT_Y, 1024, 768 - SLOT_Y); g.clip();
      draw(g, name, x, SLOT_Y - h + shown, { rot });
      g.restore();
    }

    return {
      // for tests / the dev tools
      get swings() { return swings; },
      get need() { return need; },
      get yankSpeed() { return yankSpeed; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); jolt.update(dt);
        const target = OUT_START + (OUT_END - OUT_START) * (swings / need);
        out += (target - out) * Math.min(1, dt * 16);
        if (!held) offset *= Math.max(0, 1 - dt * 10);
        if (phase === 'win' && !purred && endT >= 0.24) {
          purred = true; sound.play('printer_purr'); fx.shake.add(5);
          particles.burst(512, SLOT_Y, { kind: 'sparkle', count: 14, speed: 460, life: 0.45 });
        }
      },

      draw(g) {
        const shudder = phase === 'play' && held ? Math.sin(t * 80) * 3 : phase === 'win' && purred ? Math.sin(t * 60) * 2 : 0;
        draw(g, 'printer-jam/printer_body', PRINTER.x + shudder, PRINTER.y, { scaleX: jolt.sx, scaleY: jolt.sy });
        // The little screen.
        const message = phase === 'win' ? 'THANK YOU' : phase === 'fail' ? 'NOOOO' : 'PAPER JAM';
        if (phase !== 'play' || Math.sin(t * 9) > -0.4) {
          text.drawDisplayText(g, message, PRINTER.x - 195 + shudder, PRINTER.y - 20, { size: 36, fill: phase === 'win' ? '#3DDC97' : '#FF4B3E' });
        }

        if (phase === 'fail') {
          const fall = ease.inQuad(clamp(endT / 0.5, 0, 1));
          sheet(g, 'printer-jam/jam_sheet_torn', 200, 96, 512, 0);                  // the stub stuck in the slot
          draw(g, 'printer-jam/jam_sheet', 512 + offset, SLOT_Y + 96 + fall * 240, { rot: fall * 0.35, scaleY: Math.max(0.2, (out - 55) / SHEET_H) });
          text.drawDisplayText(g, 'RIIIP!', 810, 520, { size: 110, fill: '#FFC93C', rot: 0.12, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 7 });
        } else if (phase === 'win') {
          // The jammed sheet slides free and drops away; a fresh print follows it out.
          const drop = ease.inQuad(clamp(endT / 0.3, 0, 1));
          if (drop < 1) sheet(g, 'printer-jam/jam_sheet', SHEET_H, out + drop * 520, 512 + offset * (1 - drop), 0);
          const print = ease.outBack(clamp((endT - 0.24) / 0.28, 0, 1));
          if (print > 0) sheet(g, 'printer-jam/print_smiley', 220, 250 * print, 512, 0);
          if (endT >= 0.22) text.drawDisplayText(g, 'SHHHP!', 810, 560, { size: 90, fill: '#FFC93C', rot: 0.1, scale: ease.outBack(clamp((endT - 0.22) / 0.18, 0, 1)), shadow: 7 });
        } else {
          sheet(g, 'printer-jam/jam_sheet', SHEET_H, out, 512 + offset * 0.7, offset * -0.0007);
          // How far it still has to go.
          for (let i = 0; i < need; i++) {
            g.fillStyle = i < swings ? '#3DDC97' : '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5;
            g.beginPath(); g.arc(950, 650 - i * 42, 15, 0, Math.PI * 2); g.fill(); g.stroke();
          }
          if (!used && difficulty < 0.3) {                          // early in the day: the zig-zag
            g.save(); g.strokeStyle = '#FFC93C'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([4, 22]); g.lineDashOffset = -t * 80;
            g.beginPath(); g.moveTo(200, 400); g.lineTo(330, 460); g.lineTo(200, 520); g.lineTo(330, 580); g.lineTo(200, 640); g.stroke(); g.restore();
          }
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        held = true; used = true; origin = { x: p.x - offset, y: p.y }; anchor = p.x; dir = 0; history = [{ x: p.x, y: p.y, time: p.time }];
      },
      pointerMove(p) { if (held && phase === 'play' && api.timeLeft() > 0) move(p); },
      pointerUp() { held = false; },
      destroy() { particles.clear(); },
    };
  },
};
