// FAKE BUSY — keep wiggling the mouse so your status never turns Away.  (Thursday · gesture: drag)
//
// Same structure as wipe-monitor.js, but TIME OUT IS A WIN. A ring around the status dot drains while the
// mouse is still and refills while it moves.

const PAD = { x: 512, y: 520, w: 440, h: 300 };
const DOT = { x: 512, y: 210 };
const GRACE = 0.6;                 // s at the start before the ring begins to drain
const WINDOW = 0.2;                // s of recent movement that is looked at
const REFILL = 3;                  // ring refilled per second of movement
const LIFT = 56;                   // on touch the mouse sits above the finger
const FINISH = 0.6;

export default {
  id: 'fake-busy',
  title: 'Fake Busy',
  verb: 'LOOK BUSY!',
  day: 4,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'win',
  background: '#7A8B2E',
  sprites: ['fake-busy/desk_busy', 'fake-busy/mousepad', 'fake-busy/mouse_device', 'fake-busy/status_active', 'fake-busy/status_away',
            'fake-busy/boss_thumbs', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['mouse_wiggle', 'status_warning', 'status_away', 'boss_approve', 'success_jingle'],
  successLines: ['Employee of the wiggle.', 'So productive. Allegedly.', 'Status: thriving.'],

  create(api) {
    const { sprites, sound, fx, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: a faster ring, bigger movements needed, and a smaller pad late in the day ----
    const drainTime = lerp(1.0, 0.6, difficulty);                 // s of stillness from full to Away
    const minSpan = lerp(18, 52, difficulty);                     // px the mouse must cover to count
    const padScale = difficulty > 0.6 ? lerp(1, 0.65, (difficulty - 0.6) / 0.4) : 1;
    const pad = { w: PAD.w * padScale, h: PAD.h * padScale };
    const grace = Math.min(GRACE, duration * 0.25);

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, elapsed = 0, lastLeft = duration;
    let ring = 1, down = false, busy = false, lift = 0, warned = false, thumbed = false, everMoved = false;
    let mouse = { x: PAD.x, y: PAD.y }, tilt = 0;
    let recent = [];                                              // {x, y, t} of the finger
    const particles = fx.createParticles();
    const pop = fx.createSquash();
    const wiggle = sound.loop('mouse_wiggle');

    // A forgiving margin around the pad.
    const onPad = (p) => Math.abs(p.x - PAD.x) <= pad.w / 2 + 30 && Math.abs(p.y - PAD.y) <= pad.h / 2 + 30;

    function movedEnough() {
      recent = recent.filter((q) => t - q.t <= WINDOW);
      if (!down || recent.length < 2) return false;
      const xs = recent.map((q) => q.x), ys = recent.map((q) => q.y);
      return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) >= minSpan;
    }

    function follow(p) {
      lift = p.type === 'touch' ? LIFT : 0;
      const next = {
        x: clamp(p.x, PAD.x - pad.w / 2 + 40, PAD.x + pad.w / 2 - 40),
        y: clamp(p.y - lift, PAD.y - pad.h / 2 + 20, PAD.y + pad.h / 2 - 40),
      };
      tilt = clamp((next.x - mouse.x) * 0.012, -0.35, 0.35);
      mouse = next;
      if (onPad(p)) recent.push({ x: p.x, y: p.y, t });
    }

    function drawRing(g) {
      g.save(); g.lineCap = 'round';
      g.strokeStyle = '#1A1A1A'; g.lineWidth = 30; g.beginPath(); g.arc(DOT.x, DOT.y, 108, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#C9C2B0'; g.lineWidth = 18; g.beginPath(); g.arc(DOT.x, DOT.y, 108, 0, Math.PI * 2); g.stroke();
      if (ring > 0.01) {
        g.strokeStyle = ring > 0.5 ? '#3DDC97' : ring > 0.25 ? '#FFC93C' : '#FF4B3E';
        g.beginPath(); g.arc(DOT.x, DOT.y, 108, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring); g.stroke();
      }
      g.restore();
    }

    // Fake charts that pile up around the monitor when you get away with it.
    function drawCharts(g) {
      const cards = [[130, 190, -0.12], [885, 200, 0.1], [170, 450, 0.08], [290, 130, 0.14], [735, 120, -0.1]];
      cards.forEach(([x, y, rot], i) => {
        const k = ease.outBack(clamp((endT - 0.04 - i * 0.05) / 0.2, 0, 1));
        if (k <= 0) return;
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
        g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6;
        g.beginPath(); g.roundRect(-85, -65, 170, 130, 12); g.fill(); g.stroke();
        const colours = ['#2E86FF', '#FF4B3E', '#3DDC97', '#FFC93C'];
        colours.forEach((c, b) => {
          const h = 26 + b * 20 + (i % 2) * 6;
          g.fillStyle = c; g.beginPath(); g.rect(-64 + b * 34, 48 - h, 24, h); g.fill(); g.stroke();
        });
        g.restore();
      });
    }

    return {
      // for tests / the dev tools
      get ring() { return ring; },
      get pad() { return { x: PAD.x, y: PAD.y, ...pad }; },
      get minSpan() { return minSpan; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); pop.update(dt);
        const left = api.timeLeft();
        busy = false;
        if (phase === 'play' && left > 0) {
          elapsed = duration - left; lastLeft = left;
          busy = movedEnough();
          if (busy) { everMoved = true; ring = Math.min(1, ring + REFILL * dt); }
          else if (elapsed > grace) ring = Math.max(0, ring - dt / drainTime);
          if (ring < 0.4 && !warned) { warned = true; sound.play('status_warning'); }
          if (ring > 0.6) warned = false;
          if (ring <= 0) { phase = 'fail'; endT = 0; wiggle.stop(); sound.play('status_away'); pop.hit(1); api.fail(); }
        } else if (phase === 'play' && elapsed > 0 && lastLeft < 0.15) {
          // The timer ran out with the ring still alive: that is the win.
          phase = 'win'; endT = 0; ring = 1; wiggle.stop(); pop.hit(1);
          particles.burst(DOT.x, DOT.y, { kind: 'sparkle', count: 18, speed: 520, life: 0.55 });
        }
        if (phase === 'play') wiggle.set({ speed: busy ? 0.7 : 0 });
        tilt *= Math.max(0, 1 - dt * 8);
        if (phase === 'win' && !thumbed && endT >= 0.24) { thumbed = true; sound.play('boss_approve'); }
      },

      draw(g) {
        draw(g, 'fake-busy/desk_busy', 0, 0);
        drawRing(g);
        const pulse = phase === 'win' ? 1 + Math.sin(endT * 20) * 0.08 : 1;
        draw(g, phase === 'fail' ? 'fake-busy/status_away' : 'fake-busy/status_active', DOT.x, DOT.y,
          { scale: 0.94 * pulse, scaleX: 0.94 * pulse * pop.sx, scaleY: 0.94 * pulse * pop.sy });

        draw(g, 'fake-busy/mousepad', PAD.x, PAD.y, { scale: padScale });
        draw(g, 'fake-busy/mouse_device', mouse.x, mouse.y, { rot: tilt });
        if (busy) {                                               // little motion lines
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 7; g.lineCap = 'round';
          for (const side of [-1, 1]) for (const dy of [-30, 6]) {
            g.beginPath(); g.moveTo(mouse.x + side * 74, mouse.y + dy); g.lineTo(mouse.x + side * (96 + Math.random() * 14), mouse.y + dy - 8); g.stroke();
          }
          g.restore();
        }

        if (phase === 'win') {
          drawCharts(g);
          const k = ease.outBack(clamp((endT - 0.2) / 0.22, 0, 1));
          if (k > 0) draw(g, 'fake-busy/boss_thumbs', lerp(1180, 872, k), 690);
          text.drawDisplayText(g, 'ACTIVE ✓', DOT.x, 352, { size: 80, fill: '#3DDC97', rot: -0.05, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 7 });
        } else if (phase === 'fail') {
          text.drawDisplayText(g, 'AWAY', DOT.x, 352, { size: 110, fill: '#FFC93C', rot: -0.07, scale: ease.outBack(clamp(endT / 0.2, 0, 1)), shadow: 8 });
        } else if (ring < 0.4 && elapsed > 0) {
          text.drawDisplayText(g, 'MOVE!', 800, 250, { size: 70, fill: '#FF4B3E', rot: 0.12, scale: 1 + Math.sin(t * 24) * 0.08, shadow: 6 });
        }
        // Early in the day: show a wiggle.
        if (phase === 'play' && !everMoved && difficulty < 0.3) {
          const x = PAD.x + Math.sin(t * 9) * 130;
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 8; g.lineCap = 'round'; g.setLineDash([4, 20]);
          g.beginPath(); g.moveTo(PAD.x - 150, PAD.y + 112); g.lineTo(PAD.x + 150, PAD.y + 112); g.stroke(); g.setLineDash([]);
          g.fillStyle = '#FFC93C'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5; g.beginPath(); g.arc(x, PAD.y + 112, 22, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
        }
        particles.draw(g);
      },

      pointerDown(p) { if (phase !== 'play') return; down = true; recent = []; follow(p); },
      pointerMove(p) { if (down && phase === 'play') follow(p); },
      pointerUp() { down = false; recent = []; },
      destroy() { wiggle.stop(); particles.clear(); },
    };
  },
};
