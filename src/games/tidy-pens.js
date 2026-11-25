// TIDY THE PENS — drag every pen into the pencil case.  (Monday · gesture: drag)
//
// Same structure as wipe-monitor.js. Each pen is in one of three states:
//   'loose' (on the desk) → 'held' (under the finger) → 'tidy' (flying into / lying in its slot in the case).
//
// The held pen floats a little ABOVE the finger with a deeper shadow, and the case lights up when letting go
// would count, so the feedback is visible around the hand.

const CASE_Y = 490;                    // case centre
const CASE_SWING = 130;                // how far the case slides late in the day
const DROP = { w: 190, h: 135 };       // half-size of the drop zone (a bit bigger than the case: forgiving)
const GRAB_R = 62;                     // finger-sized grab distance from the pen's centre line
const LIFT = 44;                       // held pens float this far above where they were grabbed
const SLOT_GAP = 31;                   // vertical spacing of the pens lying in the case
const LAND = 0.14;                     // s a dropped pen takes to snap into its slot
const ZIP_START = 0.14, ZIP_END = 0.46, FINISH = 0.6;

const TYPES = ['pen_blue', 'pen_red', 'pen_black', 'pencil_yellow', 'highlighter_green'];
// Desk spots around the case, well away from the drop zone.
const SPOTS = [[150, 260], [150, 520], [874, 260], [874, 520], [330, 205], [694, 205], [512, 190]];

export default {
  id: 'tidy-pens',
  title: 'Tidy the Pens',
  verb: 'TIDY!',
  day: 1,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#3DDC97',
  sprites: ['tidy-pens/desk_top', 'tidy-pens/case_back', 'tidy-pens/case_front', 'tidy-pens/case_closed',
            ...TYPES.map((n) => 'tidy-pens/' + n), 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['pen_pickup', 'pen_drop_clack', 'case_zip', 'success_jingle'],
  successLines: ['A place for everything.', 'Marie Kondo is weeping.', 'Desk: zen.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, width } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: 3 → 5 pens (never more than there's time to drag), further out, more crooked ----
    const count = clamp(Math.round(lerp(3, 5, difficulty)), 3, Math.max(3, Math.floor(api.duration * 1.8)));
    const reach = lerp(0.8, 1, difficulty);                    // how far from the case they start
    const twist = lerp(0.35, 1.5, difficulty);                 // radians away from upright
    const swing = CASE_SWING * clamp((difficulty - 0.6) / 0.4, 0, 1);   // the case starts sliding late in the day

    const home = width / 2;
    const spots = rng.shuffle(SPOTS);
    const kinds = rng.shuffle(TYPES);
    const pens = Array.from({ length: count }, (_, i) => ({
      kind: 'tidy-pens/' + kinds[i],
      x: home + (spots[i][0] - home) * reach + rng.range(-14, 14),
      y: CASE_Y + (spots[i][1] - CASE_Y) * reach + rng.range(-12, 12),
      rot: rng.range(-twist, twist),
      state: 'loose', lift: 0, t: 0, slot: -1, from: null, landed: false,
    }));

    // ---- State ----
    let phase = 'play', winT = 0, t = 0;
    let caseX = home;
    let held = null, grab = { x: 0, y: 0 }, pointer = { x: 0, y: 0 };
    let tidied = 0, zipped = false, popped = false, order = pens.slice();   // draw order: last = on top
    const particles = fx.createParticles();
    const squash = fx.createSquash();

    const overCase = (x, y) => Math.abs(x - caseX) < DROP.w && Math.abs(y - CASE_Y) < DROP.h;
    // Letting go counts if either the pen or the finger is over the case.
    const wouldDrop = () => held && (overCase(held.x, held.y) || overCase(pointer.x, pointer.y));

    /** Distance from a point to the pen's centre line (so you can grab it anywhere along its length). */
    function distanceTo(pen, p) {
      const half = 100, ax = -Math.sin(pen.rot), ay = Math.cos(pen.rot);
      const along = clamp((p.x - pen.x) * ax + (p.y - pen.y) * ay, -half, half);
      return Math.hypot(p.x - (pen.x + ax * along), p.y - (pen.y + ay * along));
    }

    const slotPose = (pen) => ({ x: caseX, y: CASE_Y + (pen.slot - (count - 1) / 2) * SLOT_GAP, rot: -Math.PI / 2 });

    function tidy(pen) {
      pen.state = 'tidy'; pen.t = 0; pen.slot = tidied++;
      pen.from = { x: pen.x, y: pen.y, rot: pen.rot, lift: pen.lift };
      if (tidied === count) {
        phase = 'win'; winT = 0;
        api.win();                                             // timer stops; the zip plays out below
      }
    }

    function updatePens(dt) {
      for (const p of pens) {
        const liftTarget = p.state === 'held' ? 1 : 0;
        p.lift += (liftTarget - p.lift) * Math.min(1, dt * 18);
        if (p.state === 'held') {
          p.x = pointer.x + grab.x; p.y = pointer.y + grab.y - LIFT * p.lift;
          // Turn toward "lying flat" as it nears the case, hinting how it will land.
          const flat = p.rot > 0 ? Math.PI / 2 : -Math.PI / 2;
          if (wouldDrop()) p.rot += (flat - p.rot) * Math.min(1, dt * 12);
        } else if (p.state === 'tidy') {
          p.t += dt;
          const to = slotPose(p), k = clamp(p.t / LAND, 0, 1), e = ease.outBack(k);
          // Rotate the short way round to horizontal.
          let turn = to.rot - p.from.rot;
          while (turn > Math.PI) turn -= Math.PI * 2;
          while (turn < -Math.PI) turn += Math.PI * 2;
          p.x = lerp(p.from.x, to.x, e); p.y = lerp(p.from.y, to.y, e); p.rot = p.from.rot + turn * e;
          if (k >= 1 && !p.landed) {                           // CLACK
            p.landed = true;
            sound.play('pen_drop_clack', { pitch: 1 + p.slot * 0.08 });
            squash.hit(0.25);
            particles.burst(to.x + 120, to.y, { kind: 'sparkle', count: 5, speed: 160, life: 0.4, size: 0.6 });
          }
        }
      }
    }

    function updateFinish(dt) {
      winT += dt;
      if (!zipped && winT >= ZIP_START) { zipped = true; sound.play('case_zip'); }
      if (!popped && winT >= ZIP_END) {
        popped = true; squash.hit(0.7);
        particles.burst(caseX, CASE_Y - 40, { kind: 'star', count: 14, speed: 520, life: 0.55 });
        particles.burst(caseX, CASE_Y - 20, { kind: 'sparkle', count: 14, speed: 360, life: 0.55 });
      }
    }

    // ---- Drawing helpers ----
    function drawPen(g, p) {
      const off = 7 + p.lift * 22;                             // the shadow slides away as the pen lifts
      g.save();
      g.translate(p.x + off * 0.7, p.y + off); g.rotate(p.rot);
      g.fillStyle = `rgba(20,60,40,${0.28 - p.lift * 0.1})`;
      g.beginPath(); g.roundRect(-17, -105, 34, 210, 14); g.fill();
      g.restore();
      draw(g, p.kind, p.x, p.y, { rot: p.rot, scale: 1 + p.lift * 0.14 });
    }

    function drawOpenCase(g) {
      draw(g, 'tidy-pens/case_back', caseX, CASE_Y, { scaleX: squash.sx, scaleY: squash.sy });
      for (const p of pens) if (p.state === 'tidy' && p.landed) draw(g, p.kind, p.x, p.y, { rot: p.rot });
      draw(g, 'tidy-pens/case_front', caseX, CASE_Y + 40, { scaleX: squash.sx, scaleY: squash.sy });
    }

    function drawCase(g) {
      if (phase !== 'win' || winT < ZIP_START) { drawOpenCase(g); return; }
      // The zip: closed case to the left of the zipper pull, still open to the right of it.
      const k = ease.inOutCubic(clamp((winT - ZIP_START) / (ZIP_END - ZIP_START), 0, 1));
      const edge = caseX - 175 + 350 * k;
      if (k < 1) {
        g.save(); g.beginPath(); g.rect(edge, 0, width, CASE_Y + 200); g.clip(); drawOpenCase(g); g.restore();
      }
      g.save();
      if (k < 1) { g.beginPath(); g.rect(0, 0, edge, CASE_Y + 200); g.clip(); }
      // While zipping, the closed half is stretched to match the open case's outline; then it plumps down.
      const settle = ease.outBack(clamp((winT - ZIP_END) / (FINISH - ZIP_END), 0, 1));
      draw(g, 'tidy-pens/case_closed', caseX, CASE_Y + lerp(1, 10, settle), { scaleX: squash.sx, scaleY: lerp(1.3, 1, settle) * squash.sy });
      g.restore();
      if (k < 1) {                                             // the metal zipper pull
        g.save(); g.fillStyle = '#C9C9C9'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5;
        const pullX = clamp(edge, caseX - 128, caseX + 128);     // stays on the zip
        g.beginPath(); g.roundRect(pullX - 12, CASE_Y - 42, 24, 36, 8); g.fill(); g.stroke(); g.restore();
      }
    }

    // ---- Instance ----
    return {
      // for tests / the dev tools
      get pens() { return pens.filter((p) => p.state !== 'tidy').map((p) => ({ x: p.x, y: p.y, rot: p.rot })); },
      get caseCentre() { return { x: caseX, y: CASE_Y }; },
      get penCount() { return count; },

      update(dt) {
        t += dt;
        squash.update(dt); particles.update(dt);
        if (phase === 'play') caseX = home + Math.sin(t * 1.7 * api.speed) * swing;
        updatePens(dt);
        if (phase === 'win') updateFinish(dt);
      },

      draw(g) {
        draw(g, 'tidy-pens/desk_top', 0, 0);

        // Glow around the case when letting go would count.
        if (phase === 'play' && wouldDrop()) {
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 9; g.setLineDash([22, 14]); g.lineDashOffset = -t * 90;
          g.beginPath(); g.roundRect(caseX - 182, CASE_Y - 122, 364, 244, 60); g.stroke(); g.restore();
        }
        drawCase(g);

        // Early in the day: a marching dashed line from one pen to the case.
        if (phase === 'play' && tidied === 0 && !held && difficulty < 0.3) {
          const p = pens[0];
          g.save(); g.strokeStyle = 'rgba(255,253,246,0.9)'; g.lineWidth = 7; g.lineCap = 'round';
          g.setLineDash([4, 20]); g.lineDashOffset = -t * 60;
          g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo((p.x + caseX) / 2, Math.min(p.y, CASE_Y) - 90, caseX, CASE_Y - 20); g.stroke();
          g.restore();
        }

        // Pens still on the desk, in the air, or flying in (held pen drawn last = on top).
        if (phase !== 'win' || winT < ZIP_START) {
          for (const p of order) if (p.state !== 'tidy' || !p.landed) drawPen(g, p);
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || held) return;
        // The nearest pen within reach; among equals, the one drawn on top.
        let best = null, bestD = GRAB_R;
        for (const pen of order) {
          if (pen.state !== 'loose') continue;
          const d = distanceTo(pen, p);
          if (d <= bestD) { best = pen; bestD = d; }
        }
        if (!best) return;
        held = best; held.state = 'held';
        pointer = { x: p.x, y: p.y };
        grab = { x: best.x - p.x, y: best.y - p.y };
        order = order.filter((o) => o !== best).concat(best);
        sound.play('pen_pickup');
      },
      pointerMove(p) { if (held) pointer = { x: p.x, y: p.y }; },
      pointerUp(p) {
        if (!held || phase !== 'play') return;
        pointer = { x: p.x, y: p.y };
        const pen = held;
        // Use the final pointer position, even if no frame has been drawn since the last move.
        pen.x = pointer.x + grab.x; pen.y = pointer.y + grab.y - LIFT * pen.lift;
        const counts = wouldDrop();
        held = null;
        if (counts) tidy(pen);
        else {                                                 // stays where you left it, but never off the desk
          pen.state = 'loose';
          pen.x = clamp(pen.x, 70, width - 70); pen.y = clamp(pen.y, 150, 620);
        }
      },
      destroy() { particles.clear(); },
    };
  },
};
