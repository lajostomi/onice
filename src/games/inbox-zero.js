// INBOX ZERO — swipe each email the right way.  (Monday · gesture: swipe)
//   work → RIGHT (reply) · newsletter → LEFT (archive) · spam → UP (trash)
//
// Same structure as wipe-monitor.js. You can swipe anywhere on screen; the top card follows the finger.
// A swipe counts when the pointer travelled ≥ 80 px within the last 400 ms before letting go. Anything
// else (too slow, too short, downward, or too diagonal to read) just springs back: only a clear swipe
// in the WRONG direction fails.

const LAPTOP = { x: 512, y: 372 };                 // laptop sprite centre
const CARD = { x: 512, y: 300 };                   // where the active card rests
const COUNTER = { x: 760, y: 116 };                // unread badge in the header bar
const SWIPE_DIST = 80;          // px   (GAMES.md)
const SWIPE_TIME = 400;         // ms   (GAMES.md)
const DIAGONAL = 1.2;           // one axis must beat the other by this much
const FINISH = 0.6;

const KINDS = {
  work: {
    sprite: 'inbox-zero/email_work', dir: 'right', ink: '#FFFDF6',
    mails: [['Gábor', 'Can you look at this by 5?'], ['The Boss', 'Quick question…'], ['Anna (HR)', 'Your timesheet, please'],
            ['Big Client', 'Re: the proposal'], ['Peti', 'Meeting moved to 3']],
  },
  news: {
    sprite: 'inbox-zero/email_newsletter', dir: 'left', ink: '#1A1A1A',
    mails: [['The Daily Synergy', '10 ways to circle back'], ['Stapler Weekly', 'What’s new in staples'],
            ['LinkedOut', 'Someone viewed your desk'], ['Plant Club', 'Your fern misses you'], ['Snack Digest', 'This week in biscuits']],
  },
  spam: {
    sprite: 'inbox-zero/email_spam', dir: 'up', ink: '#FFFDF6',
    mails: [['prince@totally-real.biz'], ['winner@lucky4u.win'], ['boss.urgent@g1ftcards.co'], ['hr-payrol@secure-login.ru'], ['deals@mega-mega.deals']],
  },
};
const LEGEND = [
  { dir: 'left', label: '← ARCHIVE', x: 322, colour: '#FFC93C', ink: '#1A1A1A' },
  { dir: 'up', label: '↑ TRASH', x: 512, colour: '#FF4B3E', ink: '#FFFDF6' },
  { dir: 'right', label: 'REPLY →', x: 702, colour: '#2E86FF', ink: '#FFFDF6' },
];
const VECTOR = { left: [-1, 0], right: [1, 0], up: [0, -1] };

export default {
  id: 'inbox-zero',
  title: 'Inbox Zero',
  verb: 'SORT!',
  day: 1,
  gesture: 'swipe',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#7B5CFF',
  sprites: ['inbox-zero/laptop', 'inbox-zero/email_work', 'inbox-zero/email_newsletter', 'inbox-zero/email_spam',
            'inbox-zero/hint_arrow', 'inbox-zero/inbox_zero_sun', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['email_swoosh', 'email_wrong_thud', 'counter_tick', 'success_jingle'],
  successLines: ['Inbox: zero. Ego: infinite.', 'Nothing to see here.', 'All caught up. Suspicious.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: 2 → 5 emails (never more than there is time to read and swipe) ----
    const count = clamp(Math.round(lerp(2, 5, difficulty)), 2, Math.max(2, Math.floor(api.duration * 1.8)));
    // Always mix the kinds: start with different ones, then fill at random.
    const names = rng.shuffle(Object.keys(KINDS)).slice(0, Math.min(3, count));
    while (names.length < count) names.push(rng.pick(Object.keys(KINDS)));
    const used = new Set();
    const queue = rng.shuffle(names).map((name) => {
      const kind = KINDS[name];
      const fresh = kind.mails.filter((m) => !used.has(m[0]));
      const mail = rng.pick(fresh.length ? fresh : kind.mails);
      used.add(mail[0]);
      return { kind, name, sender: mail[0], subject: mail[1] };
    });

    // ---- State ----
    let phase = 'play', endT = 0, t = 0;
    let done = 0;                                   // how many cards are sorted
    let drag = null;                                // { samples: [{x, y, time}], start }
    const offset = { x: 0, y: 0 };                  // how far the top card is pulled
    let rise = 1;                                   // 0 → 1: the next card sliding up into place
    let counterPop = 0, tickIn = -1, shown = count, burstDone = false;
    let wrong = null;                               // direction of the failed swipe
    const flying = [];                              // cards on their way out
    const particles = fx.createParticles();

    const remaining = () => queue.length - done;

    /** Which way is this pull pointing? null = not clear enough. */
    function directionOf(dx, dy) {
      if (Math.abs(dx) > Math.abs(dy) * DIAGONAL) return dx > 0 ? 'right' : 'left';
      if (Math.abs(dy) > Math.abs(dx) * DIAGONAL) return dy < 0 ? 'up' : 'down';
      return null;
    }

    function sort(dir) {
      const card = queue[done];
      if (dir !== card.kind.dir) {                              // wrong way: one mistake ends it
        wrong = dir; phase = 'fail'; endT = 0;
        sound.play('email_wrong_thud');
        api.fail();
        return;
      }
      const v = VECTOR[dir];
      flying.push({ card, x: CARD.x + offset.x, y: CARD.y + offset.y, vx: v[0] * 2600, vy: v[1] * 2600, rot: offset.x * 0.0006, spin: v[0] * 2.2, age: 0 });
      sound.play('email_swoosh', { pitch: 1 + done * 0.1 });
      done++; offset.x = 0; offset.y = 0; rise = 0; tickIn = 0.08;
      if (remaining() === 0) {
        phase = 'win'; endT = 0;
        api.win();                                              // timer stops; the sun comes out below
      }
    }

    // ---- Drawing helpers ----
    function drawCard(g, card, x, y, { scale = 1, rot = 0, alpha = 1, blank = false } = {}) {
      g.save();
      g.globalAlpha *= alpha;
      g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
      draw(g, card.kind.sprite, 0, 0);
      g.fillStyle = card.kind.ink; g.textAlign = 'left'; g.textBaseline = 'middle';
      if (blank) { g.restore(); return; }
      if (card.name === 'spam') {                               // the shouting is part of the sprite
        g.font = `700 22px ${text.BODY_FONT}`; g.fillText(card.sender, -162, 24);
      } else {
        g.font = `38px ${text.DISPLAY_FONT}`; g.fillText(card.sender, -162, -22);
        g.font = `700 24px ${text.BODY_FONT}`; g.fillText(card.subject, -162, 18);
      }
      g.restore();
    }

    function drawCounter(g) {
      const s = 1 + counterPop * 0.5;
      g.save(); g.translate(COUNTER.x, COUNTER.y); g.scale(s, s);
      g.fillStyle = shown === 0 ? '#3DDC97' : '#FF4B3E'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5;
      g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();
      text.drawDisplayText(g, String(shown), COUNTER.x, COUNTER.y + 2, { size: 36, scale: s });
    }

    function drawLegend(g) {
      const pull = drag ? directionOf(offset.x, offset.y) : null;
      const far = Math.hypot(offset.x, offset.y) > 24;
      for (const item of LEGEND) {
        const active = far && pull === item.dir;               // the chip you are heading for grows
        const s = active ? 1.18 : 1;
        g.save(); g.translate(item.x, 538); g.scale(s, s);
        g.fillStyle = item.colour; g.strokeStyle = '#1A1A1A'; g.lineWidth = active ? 6 : 4;
        g.beginPath(); g.roundRect(-84, -25, 168, 50, 25); g.fill(); g.stroke();
        g.fillStyle = item.ink; g.font = `28px ${text.DISPLAY_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(item.label, 0, 2);
        g.restore();
      }
    }

    function drawStack(g) {
      // The active card on top, up to two more peeking out underneath.
      const visible = queue.slice(done, done + 3);
      const k = ease.outBack(rise);
      for (let i = visible.length - 1; i >= 0; i--) {
        const depth = i + (1 - k);                             // cards slide up one place after a swipe
        const y = CARD.y + depth * 34, scale = 1 - depth * 0.06;
        if (i > 0) { drawCard(g, visible[i], CARD.x, y, { scale, blank: true }); continue; }
        let x = CARD.x + offset.x, cy = y + offset.y, rot = offset.x * 0.0006;
        if (phase === 'fail') {                                // lurch the wrong way and shudder
          const v = VECTOR[wrong] || [0, 1], lurch = 70 * Math.min(1, endT * 8);
          x = CARD.x + v[0] * lurch + Math.sin(endT * 70) * 12 * Math.max(0, 1 - endT * 2);
          cy = CARD.y + v[1] * lurch;
        }
        drawCard(g, visible[0], x, cy, { scale, rot });

        if (difficulty < 0.3 && phase === 'play' && !drag) {   // faint arrow hint, early in the day
          // It sits in the empty right end of the card, nudging in the direction to swipe.
          const v = VECTOR[visible[0].kind.dir], bob = Math.sin(t * 9) * 9;
          draw(g, 'inbox-zero/hint_arrow', x + 236 + v[0] * bob, cy + v[1] * bob, { rot: Math.atan2(v[1], v[0]), scale: 0.85, alpha: 0.8 });
        }
        if (phase === 'fail') {
          const s = ease.outBack(clamp(endT / 0.2, 0, 1));
          text.drawDisplayText(g, '✕', x, cy, { size: 170, fill: '#1A1A1A', outline: '#FFFDF6', scale: s });
        }
      }
    }

    function drawZero(g) {
      const pop = ease.outBack(clamp((endT - 0.1) / 0.22, 0, 1));
      if (pop <= 0) return;
      draw(g, 'inbox-zero/inbox_zero_sun', CARD.x, 288, { scale: 0.92 * pop, rot: Math.sin(endT * 9) * 0.08 });
      text.drawDisplayText(g, 'INBOX ZERO', CARD.x, 452, { size: 78, fill: '#FFC93C', rot: -0.04, scale: pop, shadow: 5 });
      g.save(); g.globalAlpha = clamp((endT - 0.22) / 0.15, 0, 1);
      g.fillStyle = '#1A1A1A'; g.font = `700 28px ${text.BODY_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('You’re all caught up', CARD.x, 530); g.restore();
    }

    // ---- Instance ----
    return {
      // for tests / the dev tools
      get nextDirection() { return queue[done]?.kind.dir ?? null; },
      get remaining() { return remaining(); },
      get emailCount() { return count; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt);
        rise = Math.min(1, rise + dt / 0.16);
        counterPop = Math.max(0, counterPop - dt * 5);
        if (tickIn >= 0) {                                      // the unread counter ticks down just after the whoosh
          tickIn -= dt;
          if (tickIn < 0) { shown = remaining(); counterPop = 1; sound.play('counter_tick', { pitch: 1 + done * 0.12 }); }
        }
        if (!drag && phase === 'play') {                        // spring back to rest
          offset.x += -offset.x * Math.min(1, dt * 18); offset.y += -offset.y * Math.min(1, dt * 18);
        }
        for (let i = flying.length - 1; i >= 0; i--) {
          const f = flying[i];
          f.age += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.spin * dt;
          if (f.age > 0.5) flying.splice(i, 1);
        }
        if (phase === 'win' && !burstDone && endT >= 0.2) {
          burstDone = true;
          particles.burst(CARD.x, 288, { kind: 'star', count: 16, speed: 620, life: 0.55 });
          particles.burst(CARD.x, 288, { kind: 'sparkle', count: 14, speed: 440, life: 0.55 });
        }
      },

      draw(g) {
        draw(g, 'inbox-zero/laptop', LAPTOP.x, LAPTOP.y);
        drawCounter(g);
        if (phase === 'win') drawZero(g);
        else { drawLegend(g); drawStack(g); }
        for (const f of flying) drawCard(g, f.card, f.x, f.y, { rot: f.rot, alpha: clamp(1 - (f.age - 0.15) / 0.2, 0, 1) });
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        drag = { start: { x: p.x, y: p.y }, samples: [{ x: p.x, y: p.y, time: p.time }] };
      },
      pointerMove(p) {
        if (phase !== 'play' || !drag) return;
        drag.samples.push({ x: p.x, y: p.y, time: p.time });
        offset.x = p.x - drag.start.x; offset.y = p.y - drag.start.y;
      },
      pointerUp(p) {
        if (phase !== 'play' || !drag) return;
        // Where was the pointer at the start of the last 400 ms? (Hesitating first, then flicking, is fine.)
        const from = drag.samples.find((s) => p.time - s.time <= SWIPE_TIME);
        drag = null;
        if (!from) return;
        const dx = p.x - from.x, dy = p.y - from.y;
        if (Math.hypot(dx, dy) < SWIPE_DIST) return;             // too short or too slow → springs back
        const dir = directionOf(dx, dy);
        if (!dir || dir === 'down') return;                      // unreadable → springs back
        sort(dir);
      },
      destroy() { particles.clear(); },
    };
  },
};
