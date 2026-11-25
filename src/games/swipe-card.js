// SWIPE THE MAGNET CARD — one pass through the reader at the right speed.  (Friday · gesture: swipe)
//
// Same structure as wipe-monitor.js. The badge follows the finger along the slot. When it reaches the far
// end, the average speed of that pass is compared with the green zone. Wrong speed = beep and try again.

const READER = { x: 512, y: 450 };
const CARD_Y = 392;
const START = 200, END = 824;            // card centre at both ends of the slot
const LEAVE = 16;                        // px from the start before the pass is being timed
const GAUGE = { x: 212, y: 150, w: 600, h: 46, max: 2100 };
const FINISH = 0.6;

export default {
  id: 'swipe-card',
  title: 'Swipe the Magnet Card',
  verb: 'SWIPE!',
  day: 5,
  gesture: 'swipe',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#3A7CA5',
  sprites: ['swipe-card/reader_back', 'swipe-card/reader_front', 'swipe-card/badge_swipe', 'swipe-card/door_evening',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['card_slide', 'reader_ok', 'reader_nope', 'door_open', 'success_jingle'],
  successLines: ['First try. Allegedly.', 'Smooth as a Friday.', 'Access: granted. Respect: earned.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: a narrower zone, and late in the day a worn reader that wants a different speed ----
    const wear = difficulty > 0.65 ? rng.range(0.85, 1.2) : 1;
    const zone = { lo: lerp(500, 750, difficulty) * wear, hi: lerp(1500, 1150, difficulty) * wear };

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let x = START, shownX = START, grab = null, ref = null;       // ref = last moment the card was still at the start
    let speed = 0, lastSpeed = null, verdict = '', verdictT = 9, light = 'idle';
    let stamped = false, doorSound = false, slideSpeed = 0;
    const particles = fx.createParticles();
    const jolt = fx.createSquash();
    const slide = sound.loop('card_slide');

    const gaugeX = (v) => GAUGE.x + GAUGE.w * clamp(v / GAUGE.max, 0, 1);

    function reject(why) {
      verdict = why; verdictT = 0; light = 'no';
      sound.play('reader_nope'); fx.shake.add(7); jolt.hit(0.6);
      grab = null; x = START;
    }

    function complete(time) {
      const seconds = Math.max(0.001, (time - ref.time) / 1000);
      const v = (END - ref.x) / seconds;
      lastSpeed = v;
      if (v > zone.hi) reject('TOO FAST!');
      else if (v < zone.lo) reject('TOO SLOW!');
      else {
        phase = 'win'; endT = 0; grab = null; x = END; light = 'ok';
        slide.stop(); sound.play('reader_ok'); api.win();
      }
    }

    function move(p) {
      const next = clamp(p.x + grab.dx, START, END);
      const dt = Math.max(1, p.time - grab.time) / 1000;
      slideSpeed = Math.abs(next - x) / dt;
      grab.time = p.time;
      if (next <= START + LEAVE) ref = { x: next, time: p.time };
      x = next;
      if (x >= END - 2) complete(p.time);
    }

    function drawGauge(g) {
      g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 7;
      g.beginPath(); g.roundRect(GAUGE.x, GAUGE.y, GAUGE.w, GAUGE.h, 23); g.fill(); g.stroke();
      g.fillStyle = '#3DDC97';
      g.beginPath(); g.rect(gaugeX(zone.lo), GAUGE.y + 4, gaugeX(zone.hi) - gaugeX(zone.lo), GAUGE.h - 8); g.fill();
      g.lineWidth = 4; g.stroke();
      text.drawDisplayText(g, 'SLOW', GAUGE.x - 14, GAUGE.y + 24, { size: 30, align: 'right' });
      text.drawDisplayText(g, 'FAST', GAUGE.x + GAUGE.w + 14, GAUGE.y + 24, { size: 30, align: 'left' });
      // The needle: live while sliding, then it stays on the last pass.
      const v = grab ? speed : lastSpeed;
      if (v !== null) {
        const nx = gaugeX(v);
        g.fillStyle = '#FFC93C'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(nx, GAUGE.y + 12); g.lineTo(nx - 20, GAUGE.y - 26); g.lineTo(nx + 20, GAUGE.y - 26); g.closePath(); g.fill(); g.stroke();
      }
    }

    return {
      // for tests / the dev tools
      get zone() { return { ...zone }; },
      get lastSpeed() { return lastSpeed; },
      get track() { return { start: START, end: END, y: CARD_Y }; },

      update(dt) {
        t += dt; verdictT += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); jolt.update(dt);
        speed += ((grab ? slideSpeed : 0) - speed) * Math.min(1, dt * 14);
        slideSpeed *= Math.max(0, 1 - dt * 10);
        if (verdictT > 0.5 && light === 'no') light = 'idle';
        shownX += (x - shownX) * Math.min(1, dt * (grab || phase === 'win' ? 60 : 14));     // glides back after a miss
        if (phase === 'play') slide.set({ speed: grab && api.timeLeft() > 0 ? speed / 1500 : 0 });
        if (phase === 'win') {
          if (!doorSound && endT >= 0.14) { doorSound = true; sound.play('door_open'); }
          if (!stamped && endT >= 0.32) {
            stamped = true; sound.play('stamp_thunk'); fx.shake.add(10);
            particles.burst(512, 330, { kind: 'star', count: 14, speed: 520, life: 0.5 });
          }
        }
      },

      draw(g) {
        draw(g, 'swipe-card/reader_back', READER.x, READER.y - 40);
        draw(g, 'swipe-card/badge_swipe', shownX, CARD_Y + (phase === 'win' ? -ease.outBack(clamp(endT / 0.2, 0, 1)) * 30 : 0),
          { scaleX: jolt.sx, scaleY: jolt.sy });
        draw(g, 'swipe-card/reader_front', READER.x, READER.y + 40);
        // The reader's light.
        g.fillStyle = light === 'ok' ? '#3DDC97' : light === 'no' ? '#FF4B3E' : '#FFC93C';
        g.strokeStyle = '#1A1A1A'; g.lineWidth = 7; g.beginPath(); g.arc(840, 285, 28 + (light !== 'idle' ? Math.sin(t * 30) * 3 : 0), 0, Math.PI * 2); g.fill(); g.stroke();

        if (phase !== 'win') drawGauge(g);
        if (verdictT < 0.7 && phase === 'play') {
          text.drawDisplayText(g, verdict, 512, 620, { size: 80, fill: '#FFC93C', rot: -0.05, scale: ease.outBack(clamp(verdictT / 0.18, 0, 1)), shadow: 6 });
        }
        if (phase === 'play' && !grab && x === START && lastSpeed === null) {      // which way to go
          for (let i = 0; i < 3; i++) {
            const k = (t * 1.6 + i / 3) % 1;
            text.drawDisplayText(g, '›', 380 + k * 300, 602, { size: 100, fill: '#FFC93C', alpha: Math.sin(k * Math.PI) });
          }
        }
        if (phase === 'win') {
          const k = ease.outBack(clamp((endT - 0.12) / 0.25, 0, 1));
          if (k > 0) draw(g, 'swipe-card/door_evening', 512, 640, { scale: 1.3 * k });
          const s = clamp((endT - 0.28) / 0.14, 0, 1);
          if (s > 0) {
            g.save(); g.translate(512, 330); g.rotate(-0.14); const sc = lerp(2.4, 1, ease.inQuad(s)); g.scale(sc, sc); g.globalAlpha = s;
            g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A9E62'; g.lineWidth = 14; g.beginPath(); g.roundRect(-210, -62, 420, 124, 18); g.fill(); g.stroke();
            g.restore();
            text.drawDisplayText(g, 'GRANTED', 512, 330, { size: 86, fill: '#3DDC97', rot: -0.14, scale: lerp(2.4, 1, ease.inQuad(s)), alpha: s });
          }
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play' || Math.abs(p.x - x) > 160 || Math.abs(p.y - CARD_Y) > 140) return;
        grab = { dx: x - p.x, time: p.time };
        ref = { x, time: p.time }; speed = 0; slideSpeed = 0; light = 'idle'; verdictT = 9;
      },
      pointerMove(p) { if (grab && phase === 'play' && api.timeLeft() > 0) move(p); },
      pointerUp(p) {
        if (!grab || phase !== 'play') return;
        move(p);
        if (grab) { grab = null; x = START; }                    // let go early: the badge slides back
      },
      destroy() { slide.stop(); particles.clear(); },
    };
  },
};
