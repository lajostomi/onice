// TURN THE CLOCK — drag the hour hand round to 5 PM.  (Friday · gesture: drag, always the week's last game)
//
// Same structure as wipe-monitor.js. The hand turns by as much as the finger circles the clock, so you can
// grab anywhere around it. Let go inside the 5 o'clock zone to win.

const CLOCK = { x: 430, y: 400 };
const TARGET = 5;                       // hours
const DEAD = 40;                        // px around the centre where angles are too twitchy
const REACH = 340;                      // px: how far out you can grab
const STIFF_RATE = 12;                  // how quickly a stiff hand catches up (per second)
const FINISH = 0.6;
const CONFETTI = ['#FF4B3E', '#FFC93C', '#3DDC97', '#2E86FF', '#FF77C8', '#7B5CFF'];

export default {
  id: 'turn-clock',
  title: 'Turn the Clock',
  verb: 'TURN!',
  day: 5,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'fail',
  finale: true,                         // the day's 15th game is always this one
  background: '#FF6B35',
  sprites: ['turn-clock/wall_clock', 'turn-clock/hand_hour', 'turn-clock/hand_minute', 'turn-clock/work_bag', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['clock_ratchet', 'clock_ding', 'confetti_pop', 'success_jingle'],
  successLines: ['Time flies when you push it.', 'See you Monday.', 'Clocked out. Spiritually.'],

  create(api) {
    const { sprites, sound, fx, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: further back, a narrower zone, and a stiff hand late in the day ----
    const start = Math.round(lerp(2, -1, difficulty));          // 2 PM … 11 AM (−1 on a 12-hour dial)
    const tolerance = lerp(12, 6, difficulty) / 30;             // hours either side of 5
    const stiff = difficulty > 0.65;

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let hours = start, wanted = start, angle = null, step = Math.floor(start * 4), used = false;
    let popped = false;
    const particles = fx.createParticles();
    const bounce = fx.createSquash();
    let confetti = [];

    const radians = (h) => (h / 12) * Math.PI * 2;              // 0 = 12 o'clock, clockwise
    const angleOf = (p) => Math.atan2(p.x - CLOCK.x, -(p.y - CLOCK.y));
    const inZone = () => Math.abs(hours - TARGET) <= tolerance;

    function succeed() {
      phase = 'win'; endT = 0; hours = wanted = TARGET;
      sound.play('clock_ding'); bounce.hit(0.8); fx.shake.add(10);
      confetti = Array.from({ length: 90 }, () => ({
        x: Math.random() * 1024, y: -20 - Math.random() * 300, vy: 600 + Math.random() * 700, vx: (Math.random() - 0.5) * 220,
        rot: Math.random() * 6, spin: (Math.random() - 0.5) * 16, colour: CONFETTI[(Math.random() * CONFETTI.length) | 0],
      }));
      api.win();
    }

    // A wedge on the dial from `a` to `b` hours.
    function wedge(g, a, b, r, colour) {
      g.fillStyle = colour; g.beginPath(); g.moveTo(CLOCK.x, CLOCK.y);
      g.arc(CLOCK.x, CLOCK.y, r, radians(a) - Math.PI / 2, radians(b) - Math.PI / 2); g.closePath(); g.fill();
    }

    function sunset(g, k) {
      g.save(); g.beginPath(); g.arc(CLOCK.x, CLOCK.y, 214 * k, 0, Math.PI * 2); g.clip();
      const sky = g.createLinearGradient(0, CLOCK.y - 214, 0, CLOCK.y + 214);
      sky.addColorStop(0, '#7B5CFF'); sky.addColorStop(0.55, '#FF77C8'); sky.addColorStop(1, '#FFB347');
      g.fillStyle = sky; g.fillRect(CLOCK.x - 220, CLOCK.y - 220, 440, 440);
      g.fillStyle = '#FFC93C'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 7;
      g.beginPath(); g.arc(CLOCK.x, CLOCK.y + 90 + ease.outCubic(clamp((endT - 0.1) / 0.5, 0, 1)) * 40, 100, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#46588C'; g.beginPath(); g.moveTo(CLOCK.x - 230, CLOCK.y + 220); g.lineTo(CLOCK.x - 230, CLOCK.y + 130);
      g.quadraticCurveTo(CLOCK.x - 90, CLOCK.y + 70, CLOCK.x + 20, CLOCK.y + 140); g.quadraticCurveTo(CLOCK.x + 130, CLOCK.y + 90, CLOCK.x + 230, CLOCK.y + 140);
      g.lineTo(CLOCK.x + 230, CLOCK.y + 220); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }

    return {
      // for tests / the dev tools
      get hours() { return hours; },
      get tolerance() { return tolerance; },
      get centre() { return { ...CLOCK }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); bounce.update(dt);
        if (phase === 'play') {
          hours = stiff ? hours + (wanted - hours) * Math.min(1, dt * STIFF_RATE) : wanted;
          const next = Math.floor(hours * 4);
          if (next !== step) { sound.play('clock_ratchet', { pitch: 0.8 + clamp((hours - start) / (TARGET - start), 0, 1.2) * 0.8 }); step = next; }
        }
        for (const c of confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt; }
        if (phase === 'win' && !popped && endT >= 0.14) {
          popped = true; sound.play('confetti_pop');
          particles.burst(CLOCK.x, CLOCK.y, { kind: 'star', count: 18, speed: 700, life: 0.5 });
        }
      },

      draw(g) {
        draw(g, 'turn-clock/wall_clock', CLOCK.x, CLOCK.y, { scaleX: bounce.sx, scaleY: bounce.sy });
        if (phase === 'win') {
          g.save(); g.translate(CLOCK.x, CLOCK.y); g.scale(bounce.sx, bounce.sy); g.translate(-CLOCK.x, -CLOCK.y);   // squashes with the clock
          sunset(g, ease.outCubic(clamp(endT / 0.25, 0, 1)));
          g.restore();
        }
        else wedge(g, TARGET - tolerance, TARGET + tolerance, 212, `rgba(61,220,151,${phase === 'play' && inZone() ? 0.85 : 0.45})`);

        // Hands: the minute hand spins along with the hour hand.
        draw(g, 'turn-clock/hand_minute', CLOCK.x, CLOCK.y, { rot: radians(hours * 12), scale: 0.9 });
        draw(g, 'turn-clock/hand_hour', CLOCK.x, CLOCK.y, { rot: radians(hours), scale: angle !== null ? 1.08 : 1 });
        g.fillStyle = '#FFC93C'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6; g.beginPath(); g.arc(CLOCK.x, CLOCK.y, 18, 0, Math.PI * 2); g.fill(); g.stroke();

        // The packed bag, which can't wait.
        const jump = phase === 'win' ? Math.abs(Math.sin(clamp((endT - 0.12) / 0.48, 0, 1) * Math.PI * 1.5)) * 190 : 0;
        const fidget = phase === 'play' && inZone() ? Math.sin(t * 30) * 0.06 : Math.sin(t * 3) * 0.02;
        draw(g, 'turn-clock/work_bag', 850, 650 - jump, { rot: fidget - jump * 0.0012 });

        if (phase === 'play') {
          text.drawDisplayText(g, '5 PM', 850, 220, { size: 84, fill: '#FFC93C', rot: 0.08, scale: 1 + (inZone() ? Math.sin(t * 24) * 0.08 : 0), shadow: 6 });
          if (inZone() && angle !== null) text.drawDisplayText(g, 'LET GO!', 850, 330, { size: 52, fill: '#3DDC97' });
          if (!used && difficulty < 0.3) {                          // early in the day: an arrow round the clock
            const a = radians(start) - Math.PI / 2, b = radians(TARGET) - Math.PI / 2;
            g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 10; g.lineCap = 'round'; g.setLineDash([4, 22]); g.lineDashOffset = -t * 70;
            g.beginPath(); g.arc(CLOCK.x, CLOCK.y, 285, a, b); g.stroke(); g.restore();
          }
        }
        if (phase === 'win') {
          for (const c of confetti) {
            g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.fillStyle = c.colour; g.fillRect(-9, -5, 18, 10); g.restore();
          }
          const k = ease.outBack(clamp((endT - 0.18) / 0.22, 0, 1));
          if (k > 0) text.drawDisplayText(g, api.finale ? 'WEEKEND!' : 'HOME TIME!', 512, 190, { size: api.finale ? 170 : 130, fill: '#FFC93C', rot: -0.07, scale: k, shadow: 10 });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || Math.hypot(p.x - CLOCK.x, p.y - CLOCK.y) > REACH) return;
        angle = angleOf(p); used = true;
      },
      pointerMove(p) {
        if (angle === null || phase !== 'play' || api.timeLeft() <= 0) return;
        if (Math.hypot(p.x - CLOCK.x, p.y - CLOCK.y) < DEAD) return;
        const next = angleOf(p);
        let turn = next - angle;
        if (turn > Math.PI) turn -= Math.PI * 2;
        if (turn < -Math.PI) turn += Math.PI * 2;
        angle = next;
        wanted = clamp(wanted + (turn / (Math.PI * 2)) * 12, start - 1, TARGET + 3);
      },
      pointerUp() {
        if (angle === null) return;
        angle = null;
        if (phase !== 'play' || api.timeLeft() <= 0) return;
        if (inZone()) succeed();
        else wanted = hours;                       // the hand stays exactly where you left it
      },
      destroy() { particles.clear(); },
    };
  },
};
