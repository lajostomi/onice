// SEND A HEART — tap your work crush's message, not the boss's right next to it.  (Thursday · gesture: tap)
//
// Same structure as wipe-monitor.js. Sam is pinned in the header, so you always know who you're looking
// for. Later in the day new messages push the list up, and a lookalike joins the chat.

const WIN_C = { x: 512, y: 380 };
const ROW = { x: 512, w: 690, h: 90, step: 96, top: 238 };   // top = centre of the first row
const REPLY_X = 950;                 // Sam's reply pops up just right of the chat window
const FINISH = 0.6;

const PEOPLE = {
  crush: { name: 'Sam',  colour: '#FFE3F0', lines: ['made cookies, help yourselves', 'anyone seen my mug?', 'that meeting, huh', 'happy Thursday!'] },
  boss:  { name: 'Boss', colour: '#E4E4EA', lines: ['Per my last email…', 'Quick sync at 5?', 'Who booked the big room?', 'Timesheets. Today.'] },
  twin:  { name: 'Stan', colour: '#FFE3F0', lines: ['made spreadsheets, help yourselves', 'anyone seen my stapler?'] },
  other: { name: '',     colour: '#E3F3FF', lines: ['lol', 'printer is down again', '+1', 'lunch anyone?', 'who took my chair', 'brb coffee'] },
};
const OTHER_NAMES = ['Priya', 'Gábor', 'Mo', 'Lee'];

export default {
  id: 'send-heart',
  title: 'Send a Heart',
  verb: 'REACT!',
  day: 4,
  gesture: 'tap',
  baseDuration: 4,
  timeoutResult: 'fail',
  background: '#FF3D8B',
  sprites: ['send-heart/chat_window', 'send-heart/avatar_crush', 'send-heart/avatar_boss', 'send-heart/avatar_twin',
            'send-heart/avatar_other', 'send-heart/heart_big', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['message_pop', 'heart_pop', 'heart_return', 'awkward_ping', 'success_jingle'],
  successLines: ['Subtle. Very subtle.', 'Sam reacted back!', 'HR has no notes.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: more messages, then pushes, then a lookalike ----
    const count = clamp(Math.round(lerp(3, 5, difficulty)), 3, Math.max(3, Math.floor(duration * 2.2)));
    const pushTimes = difficulty <= 0.4 ? [] : (difficulty > 0.7 ? [0.34, 0.6] : [0.45])
      .map((u) => u * duration).filter((s) => s < duration - 0.25);
    const names = rng.shuffle(OTHER_NAMES);
    const used = {};
    let nameAt = 0;
    function message(kind) {
      used[kind] ??= rng.shuffle(PEOPLE[kind].lines);
      const line = used[kind].shift() ?? rng.pick(PEOPLE[kind].lines);
      return { kind, line, name: PEOPLE[kind].name || names[nameAt++ % names.length], y: 0 };
    }
    // Sam starts low enough never to be pushed off the top, with the boss right next to them.
    const sam = pushTimes.length + rng.int(count - pushTimes.length);
    const bossAt = sam === 0 ? 1 : sam === count - 1 ? sam - 1 : sam + (rng.chance(0.5) ? 1 : -1);
    const kinds = Array.from({ length: count }, (_, i) => (i === sam ? 'crush' : i === bossAt ? 'boss' : 'other'));
    if (difficulty > 0.7) {
      const free = kinds.map((k, i) => (k === 'other' ? i : -1)).filter((i) => i >= 0);
      if (free.length) kinds[rng.pick(free)] = 'twin';
    }
    let rows = kinds.map((kind, i) => { const m = message(kind); m.y = ROW.top + i * ROW.step; return m; });

    // ---- State ----
    let phase = 'play', t = 0, endT = 0, elapsed = 0, pushed = 0;
    let hit = null, replied = false, leaving = null;
    const particles = fx.createParticles();
    const press = fx.createSquash();
    let floaters = [];

    function push() {
      leaving = { ...rows[0], age: 0 };
      rows = rows.slice(1).concat(message(rng.chance(0.4) ? 'boss' : 'other'));
      rows[rows.length - 1].y = ROW.top + count * ROW.step;      // slides up from below
      sound.play('message_pop');
    }

    function react(row) {
      hit = row; endT = 0; press.hit(1);
      if (row.kind === 'crush') {
        phase = 'win'; sound.play('heart_pop');
        floaters = Array.from({ length: 12 }, (_, i) => ({ delay: i * 0.025, x: 700 + (Math.random() - 0.5) * 360, drift: (Math.random() - 0.5) * 120, speed: 320 + Math.random() * 260, size: 0.3 + Math.random() * 0.45 }));
        particles.burst(770, row.y, { kind: 'sparkle', count: 12, speed: 420, life: 0.5 });
        api.win();
      } else {
        phase = 'fail'; sound.play('awkward_ping');
        api.fail();
      }
    }

    // Sam's answer: typing dots first, then a smiling face.
    function drawReply(g, x, y, pop) {
      g.save(); g.translate(x, y); g.scale(pop, pop);
      g.fillStyle = '#FFC93C'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.roundRect(-62, -48, 124, 96, 44); g.fill(); g.stroke();
      g.fillStyle = '#1A1A1A';
      if (replied) {
        for (const ex of [-18, 18]) { g.beginPath(); g.arc(ex, -12, 7, 0, Math.PI * 2); g.fill(); }
        g.beginPath(); g.arc(0, 2, 28, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      } else {
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc((i - 1) * 28, Math.sin(endT * 24 - i) * 6, 8, 0, Math.PI * 2); g.fill(); }
      }
      g.restore();
    }

    function drawRow(g, row, alpha = 1) {
      const squish = row === hit;
      g.save(); g.globalAlpha = alpha;
      g.translate(ROW.x, row.y); if (squish) g.scale(press.sx, press.sy);
      g.fillStyle = PEOPLE[row.kind].colour; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5;
      g.beginPath(); g.roundRect(-ROW.w / 2 + 108, -ROW.h / 2 + 3, ROW.w - 108, ROW.h - 6, 24); g.fill(); g.stroke();
      draw(g, 'send-heart/avatar_' + row.kind, -ROW.w / 2 + 50, 0, { scale: 0.88 });
      g.fillStyle = '#1A1A1A'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = `800 28px ${text.BODY_FONT}`; g.fillText(row.name, -ROW.w / 2 + 132, -18);
      g.font = `600 26px ${text.BODY_FONT}`; g.fillText(row.line, -ROW.w / 2 + 132, 18);
      g.restore();
    }

    return {
      // for tests / the dev tools
      get rows() { return rows.map((r) => ({ kind: r.kind, x: ROW.x, y: r.y })); },
      get pushTimes() { return pushTimes; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); press.update(dt);
        const left = api.timeLeft();
        if (phase === 'play' && left > 0) {
          elapsed = duration - left;
          while (pushed < pushTimes.length && elapsed >= pushTimes[pushed]) { pushed++; push(); }
        }
        rows.forEach((r, i) => { r.y += (ROW.top + i * ROW.step - r.y) * Math.min(1, dt * 20); });
        if (leaving) { leaving.age += dt; leaving.y -= dt * 500; if (leaving.age > 0.18) leaving = null; }
        if (phase === 'win' && !replied && endT >= 0.3) { replied = true; sound.play('heart_return'); }
      },

      draw(g) {
        draw(g, 'send-heart/chat_window', WIN_C.x, WIN_C.y);
        // The pinned crush: who you're looking for.
        draw(g, 'send-heart/avatar_crush', 238, 124, { scale: 0.7 });
        text.drawDisplayText(g, 'Sam', 328, 124, { size: 42 });
        draw(g, 'send-heart/heart_big', 416, 124, { scale: 0.42 * (1 + Math.max(0, Math.sin(t * 8)) * 0.15) });
        text.drawDisplayText(g, '#team-chat', 600, 122, { size: 30, fill: '#FFC93C' });

        if (leaving) drawRow(g, leaving, 1 - leaving.age / 0.18);
        for (const row of rows) drawRow(g, row);

        if (phase === 'win') {
          const k = ease.outBack(clamp(endT / 0.22, 0, 1));
          draw(g, 'send-heart/heart_big', 800, hit.y, { scale: k * 1.05, rot: 0.12 });
          for (const f of floaters) {
            const age = endT - f.delay;
            if (age <= 0) continue;
            draw(g, 'send-heart/heart_big', f.x + f.drift * age, hit.y - f.speed * age, { scale: f.size, alpha: clamp(1.4 - age * 2, 0, 1), rot: Math.sin(age * 9 + f.x) * 0.3 });
          }
          // Sam types, then smiles back, beside the row so no message gets covered.
          if (endT >= 0.16) drawReply(g, REPLY_X, hit.y, ease.outBack(clamp((endT - 0.16) / 0.15, 0, 1)));
        }
        if (phase === 'fail') {
          const k = ease.outBack(clamp(endT / 0.2, 0, 1));
          draw(g, 'send-heart/heart_big', 800, hit.y, { scale: k * 0.9 });
          const who = hit.kind === 'boss' ? 'Boss: …?' : `${hit.name}: um. thanks?`;
          const y = hit.y > 420 ? hit.y - 104 : hit.y + 104;
          g.save(); g.translate(512, y); g.scale(k, k);
          g.fillStyle = '#FF4B3E'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 7;
          g.beginPath(); g.roundRect(-270, -52, 540, 104, 30); g.fill(); g.stroke(); g.restore();
          text.drawDisplayText(g, who, 512, y, { size: 50, scale: k });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || api.timeLeft() <= 0 || Math.abs(p.x - ROW.x) > ROW.w / 2 + 12) return;
        const row = rows.find((r) => Math.abs(p.y - r.y) <= ROW.step / 2);
        if (row) react(row);
      },
      pointerMove() {}, pointerUp() {},
      destroy() { particles.clear(); },
    };
  },
};
