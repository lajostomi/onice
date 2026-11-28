// STICKY NOTE PEEL — flick every note off, upward and fast.  (Tuesday · gesture: flick)
//
// Same structure as wipe-monitor.js. A note hangs from its sticky top edge. Pull it up quickly and it
// peels; drag it a long way slowly and it tears.

const NOTE_W = 240, NOTE_H = 240;
const FLICK_DIST = 80;            // px upward needed to peel (at speed)
const TEAR_DIST = 150;            // px upward at too low a speed = rip
const SPEED_WINDOW = 0.12;        // s of recent movement used to measure speed
const MAX_STEP = 0.05;            // a long pause before moving doesn't count against the speed
const FINISH = 0.6;

const TEXTS = [
  'WHO ATE MY YOGURT', 'Per my last note…', 'PLEASE refill the tray', 'Do NOT touch the thermostat',
  'Your mug. The sink. Why?', 'Meeting about meetings, 3pm', 'This is a QUIET office', 'Kindly label your leftovers',
];
const COLOURS = ['sticky-peel/note_yellow', 'sticky-peel/note_pink', 'sticky-peel/note_blue'];
const LAYOUT = { 1: [512], 2: [350, 674], 3: [248, 512, 776] };

export default {
  id: 'sticky-peel',
  title: 'Sticky Note Peel',
  verb: 'PEEL!',
  day: 2,
  gesture: 'flick',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#FF77C8',
  sprites: ['sticky-peel/board', ...COLOURS, 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['note_grab', 'note_peel', 'note_tear', 'success_jingle'],
  successLines: ['No residue. No regrets.', 'Message received. And removed.', 'Smooth operator.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more notes, and they need a quicker flick ----
    const count = clamp(Math.round(lerp(1, 3, difficulty)), 1, Math.max(1, Math.floor(api.duration * 1.3)));
    const needSpeed = lerp(500, 800, difficulty);                 // px per second, upward
    const labels = rng.shuffle(TEXTS), colours = rng.shuffle(COLOURS);
    const notes = LAYOUT[count].map((x, i) => ({
      x: x + rng.range(-10, 10), y: 230 + rng.range(-30, 50), rot: rng.range(-0.09, 0.09),
      sprite: colours[i], label: labels[i],
      state: 'stuck', pull: 0, vx: 0, vy: 0, spin: 0, age: 0,
    }));

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, peeled = 0;
    let held = null, start = null, samples = [];
    let torn = null;
    const particles = fx.createParticles();

    /** Upward speed over the latest bit of movement (px/s). */
    function upwardSpeed() {
      let time = 0, rise = 0;
      for (let i = samples.length - 1; i > 0 && time < SPEED_WINDOW; i--) {
        time += Math.min(MAX_STEP, Math.max(0.001, (samples[i].time - samples[i - 1].time) / 1000));
        rise += samples[i - 1].y - samples[i].y;
      }
      return time ? rise / time : 0;
    }

    function peel(note, speed) {
      note.state = 'gone'; note.age = 0;
      note.vy = -Math.max(900, Math.min(2200, speed)); note.vx = rng.range(-220, 220); note.spin = rng.range(-5, 5);
      held = null;
      sound.play('note_peel', { pitch: 1 + peeled * 0.15 });
      peeled++;
      particles.burst(note.x, note.y + NOTE_H / 2, { kind: 'sparkle', count: 8, speed: 300, life: 0.5 });
      if (peeled === notes.length) { phase = 'win'; endT = 0; api.win(); }
    }

    function tear(note) {
      note.state = 'torn';
      torn = { note, y: note.y + NOTE_H / 2 - note.pull };
      held = null; phase = 'fail'; endT = 0;
      sound.play('note_tear');
      api.fail();
    }

    function judge() {
      if (!held) return;
      const rise = start.y - samples[samples.length - 1].y;
      const speed = upwardSpeed();
      held.pull = clamp(rise, 0, 220);
      if (rise >= FLICK_DIST && speed >= needSpeed) peel(held, speed);
      else if (rise >= TEAR_DIST) tear(held);
    }

    function drawNote(g, n) {
      const curl = n.state === 'stuck' ? n.pull / 220 : 0;
      g.save();
      g.translate(n.x, n.y - curl * 60); g.rotate(n.rot);
      g.scale(1 + curl * 0.04, 1 - curl * 0.28);                   // it bends away from its sticky edge
      draw(g, n.sprite, 0, 0);
      g.fillStyle = '#1A1A1A'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `34px ${text.DISPLAY_FONT}`;
      const lines = text.wrapText(g, n.label, 190, g.font);
      lines.forEach((line, i) => g.fillText(line, -3, 118 + (i - (lines.length - 1) / 2) * 40));
      g.restore();
    }

    return {
      // for tests / the dev tools
      get targets() { return notes.filter((n) => n.state === 'stuck').map((n) => ({ x: n.x, y: n.y + NOTE_H / 2 })); },
      get needSpeed() { return needSpeed; },
      get noteCount() { return count; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt);
        for (const n of notes) {
          if (n.state === 'gone') {                                // flutter away
            n.age += dt; n.vy += 900 * dt; n.vx *= 1 - dt;
            n.x += (n.vx + Math.sin(n.age * 18) * 260) * dt; n.y += n.vy * dt; n.rot += n.spin * dt;
          } else if (n.state === 'stuck' && n !== held) {
            n.pull += -n.pull * Math.min(1, dt * 14);              // springs back flat
          }
        }
      },

      draw(g) {
        draw(g, 'sticky-peel/board', 0, 0);
        if (phase === 'win') {                                     // the clean screen shines
          const k = clamp((endT - 0.1) / 0.4, 0, 1);
          g.save(); g.beginPath(); g.rect(100, 136, 816, 480); g.clip();
          g.transform(1, 0, -0.5, 1, lerp(0, 1350, ease.inOutCubic(k)), 0);
          g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(-60, 136, 90, 480); g.fillRect(60, 136, 30, 480);
          g.restore();
          const pop = ease.outBack(clamp((endT - 0.22) / 0.2, 0, 1));
          if (pop > 0) text.drawDisplayText(g, 'SPOTLESS', 512, 380, { size: 110, fill: '#FFC93C', rot: -0.05, scale: pop, shadow: 7 });
        }
        for (const n of notes) {
          if (n.state === 'torn') continue;
          if (n.state === 'gone' && n.age > 0.7) continue;
          drawNote(g, n);
        }
        if (torn) {                                                // the stub stays, the rest comes away
          const n = torn.note;
          g.save(); g.beginPath(); g.rect(n.x - 140, n.y - 20, 280, 66); g.clip(); draw(g, n.sprite, n.x, n.y, { rot: n.rot }); g.restore();
          // The loose piece is the lower part of the same note, with a ragged top edge.
          g.save(); g.translate(n.x + Math.sin(endT * 50) * 8 * Math.max(0, 1 - endT * 2), torn.y + 40 + endT * 160); g.rotate(endT * 0.8);
          g.beginPath(); g.moveTo(-140, 110);
          [-52, -22, -60, -30, -58, -20, -50, -28, -56].forEach((y, i) => g.lineTo(-130 + i * 32.5, y));
          g.lineTo(140, 110); g.closePath(); g.clip();
          draw(g, n.sprite, 0, -130);
          g.restore();
          text.drawDisplayText(g, 'RIP', n.x, n.y + 150, { size: 90, fill: '#FF4B3E', rot: -0.1, scale: ease.outBack(clamp(endT / 0.2, 0, 1)) });
        }
        // Early in the day: chevrons rising above the notes show "up, fast".
        if (phase === 'play' && !held && peeled === 0 && difficulty < 0.3) {
          const n = notes[0], k = (t * 1.8) % 1;
          g.save(); g.strokeStyle = '#FFFDF6'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
          for (let i = 0; i < 3; i++) {
            const y = n.y + 120 - k * 70 - i * 34;
            g.globalAlpha = 0.9 - i * 0.25 - k * 0.3;
            g.beginPath(); g.moveTo(n.x - 175, y + 22); g.lineTo(n.x - 150, y); g.lineTo(n.x - 125, y + 22); g.stroke();
          }
          g.restore();
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        const note = notes.find((n) => n.state === 'stuck'
          && Math.abs(p.x - n.x) <= NOTE_W / 2 + 10 && p.y >= n.y - 30 && p.y <= n.y + NOTE_H + 60);
        if (!note) return;
        held = note; start = { x: p.x, y: p.y };
        samples = [{ y: p.y, time: p.time }];
        sound.play('note_grab');
      },
      pointerMove(p) {
        if (phase !== 'play' || !held) return;
        samples.push({ y: p.y, time: p.time });
        judge();
      },
      pointerUp(p) {
        if (phase !== 'play' || !held) return;
        if (p.y !== samples[samples.length - 1].y) { samples.push({ y: p.y, time: p.time }); judge(); }
        held = null;                                               // too little: it just springs back
      },
      destroy() { particles.clear(); },
    };
  },
};
