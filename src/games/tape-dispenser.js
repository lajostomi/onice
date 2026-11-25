// TAPE DISPENSER — pull the tape along the seam, past the edge, then down to snap it.  (Tuesday · gesture: drag)
//
// Same structure as wipe-monitor.js. Everything is worked out in the BOX's own coordinates (x along the seam,
// y across it), so a slanted box needs no special rules.

const BOX = { x: 584, y: 372, w: 700 };
const START = -396;                 // where the dispenser's tape comes out (box coordinates)
const GRAB_R = 130;                 // finger-sized grab area on the dispenser
const CHECK_UNTIL = 330;            // crooked check applies up to just before the far edge
const ARMED_AT = 356;               // past the right edge
const SNAP_PULL = 60;               // px downward to snap
const FINISH = 0.6;

export default {
  id: 'tape-dispenser',
  title: 'Tape Dispenser',
  verb: 'TAPE!',
  day: 2,
  gesture: 'drag',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#A6E22E',
  sprites: ['tape-dispenser/box_top', 'tape-dispenser/dispenser', 'tape-dispenser/tape_end', 'tape-dispenser/sticker_fragile',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['tape_pull', 'tape_snap', 'tape_oops', 'success_jingle'],
  successLines: ['Sealed with confidence.', 'Not a single bubble.', 'That box is going places.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: less room to wobble, and a slanted box late in the day ----
    const tolerance = lerp(80, 45, difficulty);
    const slant = rng.pick([-1, 1]) * (12 * Math.PI / 180) * clamp((difficulty - 0.55) / 0.45, 0, 1);
    const cos = Math.cos(slant), sin = Math.sin(slant);
    const toBox = (p) => ({ x: (p.x - BOX.x) * cos + (p.y - BOX.y) * sin, y: -(p.x - BOX.x) * sin + (p.y - BOX.y) * cos });
    const toScreen = (x, y) => ({ x: BOX.x + x * cos - y * sin, y: BOX.y + x * sin + y * cos });

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let dragging = false, armed = false, path = [];                 // path: tape points in box coordinates
    let moved = 0, pullSpeed = 0, last = null, crookedAt = null, slapped = false;
    const particles = fx.createParticles();
    const hop = fx.createSquash();
    const screech = sound.loop('tape_pull');

    function lose(q) {
      phase = 'fail'; endT = 0; dragging = false; crookedAt = q;
      screech.stop(); sound.play('tape_oops'); api.fail();
    }

    function snap() {
      phase = 'win'; endT = 0; dragging = false;
      screech.stop(); sound.play('tape_snap'); hop.hit(0.45);
      const s = toScreen(355, 0);
      particles.burst(s.x, s.y, { kind: 'star', count: 12, speed: 460, life: 0.5 });
      api.win();
    }

    /** One small movement of the finger, in box coordinates. */
    function step(q) {
      if (!armed) {
        if (q.x < CHECK_UNTIL && q.x > START + 40 && Math.abs(q.y) > tolerance) { lose(q); return; }
        const tip = path.length ? path[path.length - 1].x : START;
        if (q.x > tip) path.push({ x: q.x, y: clamp(q.y, -tolerance, tolerance) });
        else while (path.length && path[path.length - 1].x > q.x) path.pop();   // pulling back lifts the tape
        if (q.x >= ARMED_AT) armed = true;
      } else if (q.y >= SNAP_PULL && q.x >= CHECK_UNTIL - 20) snap();
      else if (q.x < CHECK_UNTIL - 20) armed = false;
    }

    function tapeLine(g, widthPx, colour, reach = 1) {
      const end = START + 8 + (path.length ? path[path.length - 1].x - START : 0) * reach;
      g.strokeStyle = colour; g.lineWidth = widthPx; g.lineCap = 'butt'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(START, 0);
      for (const q of path) if (q.x <= end) g.lineTo(q.x, phase === 'win' ? q.y * Math.max(0, 1 - endT * 8) : q.y);   // smooths flat
      g.stroke();
    }

    return {
      // for tests / the dev tools
      get slant() { return slant; },
      get tolerance() { return tolerance; },
      point: (x, y) => toScreen(x, y),

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); hop.update(dt);
        if (phase === 'play') {
          pullSpeed += (moved / Math.max(dt, 0.001) - pullSpeed) * Math.min(1, dt * 14);
          moved = 0;
          screech.set({ speed: dragging && api.timeLeft() > 0 ? pullSpeed / 1000 : 0 });
          if (!dragging && path.length) {                           // let go early: it peels back
            let n = Math.max(1, Math.ceil(dt * 160));
            while (n-- && path.length) path.pop();
            armed = false;
          }
        }
        if (phase === 'win' && !slapped && endT >= 0.26) {
          slapped = true; sound.play('stamp_thunk', { vol: 0.8, pitch: 1.2 }); hop.hit(0.25); fx.shake.add(7);
          particles.burst(BOX.x, BOX.y + 110, { kind: 'sparkle', count: 12, speed: 420, life: 0.4 });
        }
      },

      draw(g) {
        const jump = phase === 'win' ? Math.sin(clamp((endT - 0.1) / 0.3, 0, 1) * Math.PI) * 34 : 0;
        g.save();
        g.translate(BOX.x, BOX.y - jump); g.rotate(slant); g.scale(hop.sx, hop.sy);
        draw(g, 'tape-dispenser/box_top', 0, 0);

        // Early in the day: dashes show "along… then down".
        if (phase === 'play' && !dragging && !path.length && difficulty < 0.3) {
          g.strokeStyle = '#FFFDF6'; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash([20, 16]); g.lineDashOffset = -t * 80;
          g.beginPath(); g.moveTo(START + 70, -64); g.lineTo(330, -64); g.quadraticCurveTo(405, -64, 405, 90); g.stroke(); g.setLineDash([]);
          g.beginPath(); g.moveTo(382, 66); g.lineTo(405, 96); g.lineTo(428, 66); g.stroke();
        }

        // The tape (drawn in code: it's a see-through strip)
        tapeLine(g, 76, 'rgba(26,26,26,0.8)');
        tapeLine(g, 66, 'rgba(231,192,131,0.92)');
        tapeLine(g, 12, 'rgba(255,255,255,0.35)');
        if (phase === 'win') {                                      // a shine runs along it
          const x = lerp(START, 420, ease.inOutCubic(clamp((endT - 0.06) / 0.3, 0, 1)));
          g.save(); g.beginPath(); g.rect(START, -33, 790, 66); g.clip();
          g.transform(1, 0, -0.6, 1, x, 0); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(-22, -40, 44, 80); g.restore();
        }
        const tip = path.length ? path[path.length - 1] : { x: START, y: 0 };
        if (phase !== 'win') draw(g, 'tape-dispenser/tape_end', tip.x + 14, tip.y);
        if (phase === 'play' && armed) {                            // "now pull down"
          const bob = Math.sin(t * 14) * 8;
          g.strokeStyle = '#FFFDF6'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
          g.beginPath(); g.moveTo(372, 60 + bob); g.lineTo(398, 88 + bob); g.lineTo(424, 60 + bob); g.stroke();
        }
        draw(g, 'tape-dispenser/dispenser', START - 72, -8);
        if (phase === 'win' && endT >= 0.18) {
          const k = ease.inQuad(clamp((endT - 0.18) / 0.08, 0, 1));
          draw(g, 'tape-dispenser/sticker_fragile', -10, 118, { scale: lerp(2.6, 1.25, k), rot: -0.14, alpha: 0.4 + 0.6 * k });
        }
        if (crookedAt) {
          g.strokeStyle = '#FF4B3E'; g.lineWidth = 62; g.globalAlpha = 0.85; g.lineCap = 'round';
          const from = path.length ? path[path.length - 1] : { x: START, y: 0 };
          g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(crookedAt.x, crookedAt.y); g.stroke(); g.globalAlpha = 1;
        }
        g.restore();
        if (crookedAt) {
          const k = ease.outBack(clamp(endT / 0.2, 0, 1));
          text.drawDisplayText(g, 'CROOKED!', 512, 200, { size: 96, fill: '#FF4B3E', rot: -0.08, scale: k, shadow: 6 });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        const q = toBox(p);
        if (Math.hypot(q.x - (START - 20), q.y) > GRAB_R) return;   // start at the dispenser
        dragging = true; armed = false; path = []; last = q;
      },
      pointerMove(p) {
        if (phase !== 'play' || !dragging) return;
        const q = toBox(p);
        const dist = Math.hypot(q.x - last.x, q.y - last.y);
        moved += dist;
        const steps = Math.max(1, Math.ceil(dist / 10));
        const from = last;
        for (let s = 1; s <= steps && phase === 'play'; s++) step({ x: lerp(from.x, q.x, s / steps), y: lerp(from.y, q.y, s / steps) });
        last = q;
      },
      pointerUp() { dragging = false; },
      destroy() { screech.stop(); particles.clear(); },
    };
  },
};
