// PAPER SHREDDER — drag every confidential page into the shredder.  (Wednesday · gesture: drag)
//
// Same structure as wipe-monitor.js. A page held over the shredder's mouth is grabbed by it. Late in the
// day there is also a payslip that must NOT go in. The boss's shadow creeping closer is the timer.

const SHREDDER = { x: 512, y: 690 };                      // bottom-centre of the sprite
const SLOT_Y = SHREDDER.y - 300 + 41;                     // the slot's height on screen
const MOUTH = { x0: 322, x1: 702, y0: 300, y1: 480 };     // a page centre in here gets grabbed
const SCALE = 0.7;                                        // pages on the desk
const LIFT = 46;                                          // held pages float above the finger
const EAT = 0.26;                                         // s to swallow one page
const FINISH = 0.6;
const SPOTS = [[150, 260], [335, 200], [520, 190], [668, 205], [165, 480]];

export default {
  id: 'paper-shredder',
  title: 'Paper Shredder',
  verb: 'SHRED!',
  day: 3,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#D7385E',
  sprites: ['paper-shredder/shredder', 'paper-shredder/page_secret', 'paper-shredder/page_keep', 'paper-shredder/strips', 'paper-shredder/door_boss',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['page_pickup', 'shred_crunch', 'shredder_burp', 'boss_gasp', 'success_jingle'],
  successLines: ['What documents?', 'Deniability: achieved.', 'Confetti for the legal team.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, width, height } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more pages (never more than there's time for), and a keep-page late in the day ----
    const secrets = clamp(Math.round(lerp(2, 4, difficulty)), 2, Math.max(2, Math.floor(api.duration * 1.6)));
    const withKeep = difficulty >= 0.65;
    const spots = rng.shuffle(SPOTS);
    const pages = Array.from({ length: secrets + (withKeep ? 1 : 0) }, (_, i) => ({
      keep: i === secrets,
      x: spots[i][0] + rng.range(-14, 14), y: spots[i][1] + rng.range(-14, 14),
      rot: rng.range(-0.1, 0.1) + rng.range(-0.25, 0.25) * difficulty,
      state: 'desk', age: 0, from: null,
    }));

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let held = null, grab = { x: 0, y: 0 }, order = pages.slice();
    let eaten = 0, shredded = 0, burped = false, gasped = false, ruined = false;
    const particles = fx.createParticles();
    const chew = fx.createSquash();

    function feed(page) {
      page.state = 'eating'; page.age = 0; page.from = { x: page.x, y: page.y, rot: page.rot };
      held = null;
      sound.play('shred_crunch'); chew.hit(0.3);
      if (page.keep) { phase = 'fail'; endT = 0; ruined = true; api.fail(); return; }
      shredded++;
      if (shredded === secrets) { phase = 'win'; endT = 0; api.win(); }
    }

    function moveHeld(p) {
      held.x = p.x + grab.x; held.y = p.y + grab.y;
      if (held.x > MOUTH.x0 && held.x < MOUTH.x1 && held.y > MOUTH.y0 && held.y < MOUTH.y1) feed(held);
    }

    const sprite = (page) => 'paper-shredder/' + (page.keep ? 'page_keep' : 'page_secret');

    function drawLoose(g, page) {
      const lifted = page === held;
      if (lifted) { g.save(); g.translate(page.x + 16, page.y + 22); g.rotate(page.rot); g.fillStyle = 'rgba(26,26,26,0.22)'; g.fillRect(-80, -100, 156, 192); g.restore(); }
      draw(g, sprite(page), page.x, page.y, { rot: page.rot, scale: lifted ? SCALE * 1.1 : SCALE });
    }

    return {
      // for tests / the dev tools
      get secrets() { return pages.filter((q) => !q.keep && q.state === 'desk').map((q) => ({ x: q.x, y: q.y })); },
      get keep() { const k = pages.find((q) => q.keep && q.state === 'desk'); return k ? { x: k.x, y: k.y } : null; },
      get secretCount() { return secrets; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); chew.update(dt);
        for (const page of pages) {
          if (page.state !== 'eating') continue;
          page.age += dt;
          if (page.age >= EAT) { page.state = 'gone'; eaten++; }
        }
        if (phase === 'win') {
          if (!burped && endT >= 0.28) {
            burped = true; sound.play('shredder_burp'); chew.hit(0.8); fx.shake.add(9);
            particles.burst(SHREDDER.x, SLOT_Y, { kind: 'star', count: 14, speed: 520, life: 0.5 });
          }
          if (!gasped && endT >= 0.4) { gasped = true; sound.play('boss_gasp'); }
        }
      },

      draw(g) {
        // The door, and the boss's shadow creeping toward the shredder as time runs out.
        const left = api.timeLeft();
        const passed = left > 0 ? 1 - left / api.duration : (phase === 'play' && t > 1 ? 1 : 0);
        draw(g, 'paper-shredder/door_boss', 892, 570, { scale: 1 + (phase === 'play' ? passed * 0.08 : 0) });
        if (phase === 'play') {
          const k = ease.inQuad(clamp(passed, 0, 1));
          g.fillStyle = `rgba(26,10,30,${0.2 + 0.3 * k})`;
          g.beginPath(); g.moveTo(800, 570); g.lineTo(985, 570); g.lineTo(lerp(930, 560, k), 690); g.lineTo(lerp(800, 300, k), 668); g.closePath(); g.fill();
        }

        // Shredded ribbons pile up in the see-through bin (behind the shredder art).
        const total = secrets;
        const fill = clamp((eaten + pages.filter((q) => q.state === 'eating').reduce((a, q) => a + q.age / EAT, 0)) / total, 0, 1);
        const burst = phase === 'win' ? ease.outBack(clamp((endT - 0.2) / 0.25, 0, 1)) : 0;
        if (fill > 0) draw(g, 'paper-shredder/strips', SHREDDER.x, SHREDDER.y - 170, { scaleX: 0.82 + burst * 0.45, scaleY: 0.25 + fill * 0.45 + burst * 0.18 });

        g.save(); g.translate(SHREDDER.x, SHREDDER.y); g.scale(chew.sx, chew.sy); g.translate(-SHREDDER.x, -SHREDDER.y);
        draw(g, 'paper-shredder/shredder', SHREDDER.x, SHREDDER.y);
        g.restore();
        // Pages being swallowed: only the part above the slot is visible.
        for (const page of pages) {
          if (page.state !== 'eating') continue;
          const k = page.age / EAT;
          g.save(); g.beginPath(); g.rect(0, 0, width, SLOT_Y); g.clip();
          const x = lerp(page.from.x, SHREDDER.x, ease.outCubic(Math.min(1, k * 2.5)));
          draw(g, sprite(page), x + Math.sin(page.age * 70) * 5, lerp(SLOT_Y - 90, SLOT_Y + 110, k), { rot: page.from.rot * (1 - Math.min(1, k * 3)), scale: SCALE });
          g.restore();
        }
        for (const page of order) if (page.state === 'desk') drawLoose(g, page);

        // Early in the day: a dashed arrow points down into the slot.
        if (phase === 'play' && !held && shredded === 0 && difficulty < 0.3) {
          const page = pages[0];
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 8; g.lineCap = 'round'; g.setLineDash([4, 20]); g.lineDashOffset = -t * 60;
          g.beginPath(); g.moveTo(page.x, page.y + 80); g.quadraticCurveTo((page.x + 512) / 2, page.y + 140, 512, SLOT_Y - 8); g.stroke(); g.restore();
        }
        if (phase === 'win' && endT >= 0.36) {
          const k = ease.outBack(clamp((endT - 0.36) / 0.18, 0, 1));
          text.drawDisplayText(g, '?!', 882, 130, { size: 130, fill: '#FFC93C', rot: 0.12, scale: k, shadow: 7 });
        }
        if (phase === 'play' && passed >= 1) text.drawDisplayText(g, 'AHA!', 800, 130, { size: 110, fill: '#FFC93C', rot: 0.1, shadow: 7 });   // time's up
        if (ruined) text.drawDisplayText(g, 'NOT THE PAYSLIP!', 470, 150, { size: 84, fill: '#FFC93C', rot: -0.07, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 7 });
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || held) return;
        let best = null;
        for (const page of order) {                              // topmost page under the finger
          if (page.state === 'desk' && Math.abs(p.x - page.x) <= 100 && Math.abs(p.y - page.y) <= 122) best = page;
        }
        if (!best) return;
        held = best; grab = { x: best.x - p.x, y: best.y - p.y - LIFT };
        order = order.filter((q) => q !== best).concat(best);
        held.rot *= 0.3;
        sound.play('page_pickup');
        held.x = p.x + grab.x; held.y = p.y + grab.y;
      },
      pointerMove(p) { if (held && phase === 'play') moveHeld(p); },
      pointerUp(p) {
        if (!held || phase !== 'play') return;
        moveHeld(p);
        if (held) { held.x = clamp(held.x, 90, 760); held.y = clamp(held.y, 150, 580); held = null; }
      },
      destroy() { particles.clear(); },
    };
  },
};
