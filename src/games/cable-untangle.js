// CABLE UNTANGLE — drag the plug to its socket without touching the other cables.  (Wednesday · gesture: drag)
//
// Same structure as wipe-monitor.js. Every obstacle is a pair of cables (one from above, one from below)
// with an opening between them. Your own cable lies exactly along the path you dragged the plug, so it
// threads through the openings and never crosses another cable. Dragging back over it reels it in.

const START_X = 150, SOCKET_X = 862;
const PLUG_R = 34;              // collision radius of the plug (smaller than the art: forgiving)
const CABLE_R = 11;
const GRAB_R = 100;
const TOUCH_LIFT = 70;          // on touch the plug rides above the finger
const REACH = 62;               // this close to the socket = connected
const SPACING = 6;              // px between the remembered points of your cable
const REEL = 22;                // coming this close to your own cable reels the loop in
const KEEP = 70;                // ...but never the freshest bit behind the plug
const FINISH = 0.6;
const COLOURS = ['#FF4B3E', '#3DDC97', '#FF77C8'];
const XS = { 1: [512], 2: [400, 630], 3: [345, 515, 685] };

export default {
  id: 'cable-untangle',
  title: 'Cable Untangle',
  verb: 'PLUG IN!',
  day: 3,
  gesture: 'drag',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#46588C',
  sprites: ['cable-untangle/desk_back', 'cable-untangle/plug', 'cable-untangle/socket', 'cable-untangle/spark', 'cable-untangle/monitor_mini',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['plug_pickup', 'plug_clunk', 'spark_zap', 'power_on', 'success_jingle'],
  successLines: ['Have you tried plugging it in? You have.', 'IT could never.', 'Connected. Emotionally too.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more cables, narrower openings, and one that sways late in the day ----
    const count = 1 + Math.min(2, Math.floor(difficulty * 2.99));
    const opening = lerp(260, 175, difficulty);
    const start = { x: START_X, y: rng.range(270, 500) };
    const socket = { x: SOCKET_X, y: rng.range(270, 500) };
    let previous = start.y;
    const walls = XS[count].map((x, i) => {
      // Openings stay within reach of each other so the route never needs a hairpin.
      const gy = clamp(previous + rng.range(-150, 150), 250, 520); previous = gy;
      return { x, gy, base: gy, lean: rng.range(-26, 26), colour: COLOURS[i], sway: difficulty > 0.7 && i === count - 1 ? 45 : 0 };
    });

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let held = false, grab = { x: 0, y: 0 };
    const plug = { x: start.x, y: start.y };
    let contact = null, powered = false;
    const particles = fx.createParticles();

    // Your cable: it starts as a droopy curve from the left edge and then remembers where the plug went.
    const trail = (() => {
      const a = { x: -30, y: start.y + 60 }, b = start;
      const c1 = { x: lerp(a.x, b.x, 0.35), y: a.y + 110 }, c2 = { x: b.x - 110, y: b.y };
      return Array.from({ length: 31 }, (_, i) => {
        const u = i / 30, m = 1 - u;
        return { x: m * m * m * a.x + 3 * m * m * u * c1.x + 3 * m * u * u * c2.x + u * u * u * b.x,
                 y: m * m * m * a.y + 3 * m * m * u * c1.y + 3 * m * u * u * c2.y + u * u * u * b.y };
      });
    })();

    /** Remember the plug's new position (and reel in any loop it just closed). */
    function lay() {
      const end = trail[trail.length - 1];
      if (Math.hypot(plug.x - end.x, plug.y - end.y) < SPACING) return;
      let back = 0, cut = -1;
      for (let i = trail.length - 1; i >= 0; i--) {
        const q = trail[i], next = trail[i + 1] ?? plug;
        back += Math.hypot(next.x - q.x, next.y - q.y);
        if (back > KEEP && Math.hypot(plug.x - q.x, plug.y - q.y) < REEL) cut = i;
      }
      if (cut >= 0) trail.length = cut + 1;
      trail.push({ x: plug.x, y: plug.y });
    }

    /** The two cables of an obstacle, each as a list of points. */
    function cablesOf(w) {
      const curve = (fromY, toY) => Array.from({ length: 17 }, (_, i) => {
        const u = i / 16;
        return { x: w.x + w.lean * Math.sin((1 - u) * Math.PI), y: lerp(fromY, toY, u) };
      });
      return [curve(20, w.gy - opening / 2), curve(760, w.gy + opening / 2)];
    }

    function segmentDistance(p, a, b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const u = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(p.x - a.x - dx * u, p.y - a.y - dy * u);
    }

    function touching() {
      for (const w of walls) for (const c of cablesOf(w)) {
        for (let i = 1; i < c.length; i++) if (segmentDistance(plug, c[i - 1], c[i]) < PLUG_R + CABLE_R) return true;
      }
      return false;
    }

    function check() {
      if (phase !== 'play') return;
      if (touching()) {
        phase = 'fail'; endT = 0; held = false; contact = { ...plug };
        sound.play('spark_zap'); api.fail();
      } else if (Math.hypot(plug.x + 40 - socket.x, plug.y - socket.y) < REACH + 20 && plug.x > socket.x - 120) {
        phase = 'win'; endT = 0; held = false;
        sound.play('plug_clunk'); fx.shake.add(8);
        particles.burst(socket.x, socket.y, { kind: 'star', count: 12, speed: 420, life: 0.45 });
        api.win();
      }
    }

    /** Move the plug toward (x, y) in small steps so a fast drag can't jump through a cable. */
    function moveTo(x, y) {
      const from = { ...plug };
      const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 8));
      for (let s = 1; s <= steps && phase === 'play'; s++) {
        plug.x = clamp(lerp(from.x, x, s / steps), 70, 960); plug.y = clamp(lerp(from.y, y, s / steps), 90, 690);
        check();
        lay();
      }
    }

    function stroke(g, pts, colour, width) {
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [c, w] of [['#1A1A1A', width + 10], [colour, width]]) {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath();
        pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
      }
    }

    /** Your cable as drawn: smoothed, and nudged along if a swaying cable moves into it. */
    function ownCable() {
      const pts = trail.concat({ x: plug.x, y: plug.y });
      return pts.map((q, i) => {
        const a = pts[i - 1] ?? q, b = pts[i + 1] ?? q;
        let x = (a.x + q.x * 2 + b.x) / 4, y = (a.y + q.y * 2 + b.y) / 4;
        for (const w of walls) {
          if (!w.sway) continue;
          const near = clamp((90 - Math.abs(x - w.x)) / 45, 0, 1);
          if (near > 0) y = lerp(y, clamp(y, w.gy - opening / 2 + 34, w.gy + opening / 2 - 34), near);
        }
        return { x, y };
      });
    }

    return {
      // for tests / the dev tools
      get plug() { return { ...plug }; },
      get socket() { return socket; },
      get walls() { return walls.map((w) => ({ x: w.x, gy: w.gy, lean: w.lean, sway: w.sway })); },
      get opening() { return opening; },
      get tail() { return ownCable(); },
      get obstacles() { return walls.flatMap(cablesOf); },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt);
        if (phase === 'play') {
          for (const w of walls) w.gy = w.base + Math.sin(t * 2.2 * api.speed) * w.sway;
          check();                                              // a swaying cable can hit a resting plug
        }
        if (phase === 'win') {
          const k = Math.min(1, dt * 30);
          plug.x += (socket.x - 78 - plug.x) * k; plug.y += (socket.y - plug.y) * k;
          if (!powered && endT >= 0.26) { powered = true; sound.play('power_on'); particles.burst(socket.x, 190, { kind: 'sparkle', count: 14, speed: 340, life: 0.5 }); }
        }
      },

      draw(g) {
        draw(g, 'cable-untangle/desk_back', 0, 0);
        const mine = ownCable();
        stroke(g, mine, '#FFC93C', 18);
        if (phase === 'win') {                                  // power runs along your cable
          const head = Math.floor(ease.inOutCubic(clamp((endT - 0.04) / 0.24, 0, 1)) * (mine.length - 1));
          if (head > 0) { g.save(); g.shadowColor = '#FFFDF6'; g.shadowBlur = 24; stroke(g, mine.slice(0, head + 1), '#FFFDF6', 10); g.restore(); }
        }
        for (const w of walls) for (const c of cablesOf(w)) {
          stroke(g, c, w.colour, CABLE_R * 2);
          const end = c[c.length - 1];                         // a stubby connector on the loose end
          g.fillStyle = '#D9D9E0'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 4; g.beginPath(); g.arc(end.x, end.y, 13, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        draw(g, 'cable-untangle/socket', socket.x, socket.y);
        // Early in the day a dotted route runs through the openings.
        if (phase === 'play' && difficulty < 0.3 && !held) {
          g.save(); g.strokeStyle = 'rgba(255,253,246,0.9)'; g.lineWidth = 7; g.lineCap = 'round'; g.setLineDash([3, 20]); g.lineDashOffset = -t * 60;
          g.beginPath(); g.moveTo(plug.x + 80, plug.y); for (const w of walls) g.lineTo(w.x, w.gy); g.lineTo(socket.x - 90, socket.y); g.stroke(); g.restore();
        }
        const jitter = phase === 'fail' ? Math.sin(endT * 80) * 10 * Math.max(0, 1 - endT * 2) : 0;
        const lifted = held ? 1.12 : 1 + (phase === 'play' ? Math.sin(t * 7) * 0.04 : 0);
        draw(g, 'cable-untangle/plug', plug.x + jitter, plug.y, { scale: lifted });
        if (phase === 'win' && endT >= 0.24) {
          const k = ease.outBack(clamp((endT - 0.24) / 0.22, 0, 1));
          draw(g, 'cable-untangle/monitor_mini', socket.x - 20, 180, { scale: 1.4 * k, rot: Math.sin(endT * 14) * 0.05 });
        }
        if (contact) {
          const k = ease.outBack(clamp(endT / 0.15, 0, 1));
          draw(g, 'cable-untangle/spark', contact.x + 20, contact.y, { scale: 1.3 * k, rot: endT * 6 });
          text.drawDisplayText(g, 'ZAP!', clamp(contact.x, 200, 820), contact.y - 130 < 120 ? contact.y + 130 : contact.y - 130, { size: 100, fill: '#FFC93C', rot: -0.1, scale: k });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        if (Math.hypot(p.x - plug.x, p.y - plug.y) > GRAB_R + (p.type === 'touch' ? TOUCH_LIFT : 0)) return;
        held = true;
        // Keep the grab offset; on touch the plug then rides above the finger.
        grab = { x: plug.x - p.x, y: p.type === 'touch' ? Math.min(-TOUCH_LIFT, plug.y - p.y) : plug.y - p.y };
        sound.play('plug_pickup');
      },
      pointerMove(p) { if (held && phase === 'play') moveTo(p.x + grab.x, p.y + grab.y); },
      pointerUp() { held = false; },
      destroy() { particles.clear(); },
    };
  },
};
