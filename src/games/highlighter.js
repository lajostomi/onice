// HIGHLIGHTER — highlight the one important sentence, and nothing else.  (Tuesday · gesture: trace)
//
// Same structure as wipe-monitor.js. The sentence's width is split into small slices; ink inside its line
// marks them. Ink anywhere else adds up as "stray", and too much of it fails.

const PAGE = { x: 512, y: 372 };
const TEXT_X = 232, TEXT_MAX = 600;
const SLICE = 4;                 // px
const NEED = 0.9;                // share of the sentence to cover
const STRAY_LIMIT = 50;          // px of ink outside the sentence before it fails
const FINISH = 0.6;

const IMPORTANT = ['FREE CAKE AT 3 PM', 'FRIDAY IS A HALF DAY', 'PRINTER CODE: 1234', 'YOUR RAISE IS APPROVED', 'PARKING IS NOW FREE', 'THE BOSS IS AWAY'];
const DULL = [
  'Please kindly consider the following items.', 'Synergy remains a priority going forward.', 'Per policy 4.2b, staplers are shared.',
  'The alignment sync has been rescheduled.', 'Kindly do not microwave fish after noon.', 'Further guidance will follow in due course.',
  'We value your continued engagement.', 'See the appendix of the previous memo.',
];
const PREFIX = ['Also:', 'P.S.', 'Oh, and', 'FYI,'];

export default {
  id: 'highlighter',
  title: 'Highlighter',
  verb: 'HIGHLIGHT!',
  day: 2,
  gesture: 'trace',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#3D5AFE',
  sprites: ['highlighter/memo_page', 'highlighter/marker', 'highlighter/marker_cap', 'highlighter/margin_arrow', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['marker_squeak', 'marker_cap', 'marker_oops', 'success_jingle'],
  successLines: ['Key takeaway: you.', 'Very important. Very yellow.', 'Nobody will miss that.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, width, height } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: tighter lines, less slack, and the sentence starts mid-line late in the day ----
    const tolerance = lerp(40, 24, difficulty);
    const slack = lerp(80, 40, difficulty);                      // allowed overshoot at either end
    const pitch = lerp(86, 60, difficulty);
    const lineCount = Math.floor(360 / pitch) + 1;
    const top = 250;
    const target = 1 + rng.int(Math.min(lineCount - 1, 4));
    const sentence = rng.pick(IMPORTANT);
    const prefix = difficulty >= 0.65 ? rng.pick(PREFIX) : '';
    const dull = rng.shuffle(DULL);

    const measure = api.createCanvas(1, 1).getContext('2d');
    const dullFont = `600 27px ${text.BODY_FONT}`, keyFont = `34px ${text.DISPLAY_FONT}`;
    measure.font = dullFont;
    const prefixWidth = prefix ? measure.measureText(prefix + ' ').width + 14 : 0;
    measure.font = keyFont;
    const x0 = TEXT_X + prefixWidth;
    const x1 = x0 + Math.min(measure.measureText(sentence).width, TEXT_MAX - prefixWidth);
    const lineY = top + target * pitch;

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let down = false, last = null, strokeSpeed = 0, moved = 0;
    let stray = 0, capDone = false;
    const covered = new Uint8Array(Math.ceil((x1 - x0) / SLICE));
    const tip = { x: 860, y: 540 };
    const ink = api.createCanvas(width, height);                  // ink drawn solid here, shown see-through
    const inkCtx = ink.getContext('2d');
    const particles = fx.createParticles();
    const squeak = sound.loop('marker_squeak');

    const coverage = () => covered.reduce((a, b) => a + b, 0) / covered.length;
    // The ink goes exactly where the finger is (changed 2026-12-01). It used to sit 60 px above the finger on
    // touch, but in user testing that read as misaligned. The marker body hangs off to the side, not underneath.
    const penPoint = (p) => ({ x: p.x, y: p.y });

    function stroke(a, b) {
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist < 0.5) return;
      inkCtx.strokeStyle = '#FFE600'; inkCtx.lineWidth = 34; inkCtx.lineCap = 'round';
      inkCtx.beginPath(); inkCtx.moveTo(a.x, a.y); inkCtx.lineTo(b.x, b.y); inkCtx.stroke();
      const steps = Math.ceil(dist / 3);
      for (let s = 1; s <= steps && phase === 'play'; s++) {
        const x = lerp(a.x, b.x, s / steps), y = lerp(a.y, b.y, s / steps);
        const onLine = Math.abs(y - lineY) <= tolerance;
        if (onLine && x >= x0 - slack && x <= x1 + slack) {
          // The marker is a bit wider than a point: mark the slices right under it.
          const from = Math.floor((x - x0 - 8) / SLICE), to = Math.floor((x - x0 + 8) / SLICE);
          for (let i = Math.max(0, from); i <= Math.min(covered.length - 1, to); i++) covered[i] = 1;
        } else {
          stray += dist / steps;
          if (stray > STRAY_LIMIT) {
            phase = 'fail'; endT = 0; squeak.stop();
            sound.play('marker_oops'); api.fail();
          }
        }
      }
    }

    function succeed() {
      phase = 'win'; endT = 0; down = false;
      squeak.stop();
      api.win();
    }

    function drawLines(g) {
      g.textAlign = 'left'; g.textBaseline = 'middle';
      let d = 0;
      for (let i = 0; i < lineCount; i++) {
        const y = top + i * pitch;
        if (i === target) {
          if (prefix) { g.font = dullFont; g.fillStyle = '#9A958A'; g.fillText(prefix, TEXT_X, y); }
          g.font = keyFont; g.fillStyle = '#1A1A1A'; g.fillText(sentence, x0, y + 1, x1 - x0);
        } else { g.font = dullFont; g.fillStyle = '#9A958A'; g.fillText(dull[d++ % dull.length], TEXT_X, y, TEXT_MAX); }
      }
    }

    return {
      // for tests / the dev tools
      get coverage() { return coverage(); },
      get stray() { return stray; },
      get target() { return { x0, x1, y: lineY, tolerance, slack, pitch }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt);
        if (phase === 'play') {
          strokeSpeed += (moved / Math.max(dt, 0.001) - strokeSpeed) * Math.min(1, dt * 14);
          moved = 0;
          squeak.set({ speed: down && api.timeLeft() > 0 ? strokeSpeed / 900 : 0 });
          if (coverage() >= NEED) succeed();
        }
        if (phase === 'win') {                                       // the pen steps aside, below the sentence
          const k = Math.min(1, dt * 18);
          tip.x += (800 - tip.x) * k; tip.y += (500 - tip.y) * k;
        }
        if (phase === 'win' && !capDone && endT >= 0.3) {            // the cap clicks on
          capDone = true; sound.play('marker_cap');
          particles.burst(tip.x, tip.y, { kind: 'star', count: 10, speed: 360, life: 0.4 });
        }
      },

      draw(g) {
        draw(g, 'highlighter/memo_page', PAGE.x, PAGE.y);
        g.save(); g.globalAlpha = 0.6; g.drawImage(ink, 0, 0); g.restore();
        drawLines(g);
        const nudge = phase === 'play' ? Math.sin(t * 9) * 7 : 0;
        draw(g, 'highlighter/margin_arrow', 182 + nudge, lineY);
        // Early in the day: dashes show where the stroke should go.
        if (phase === 'play' && stray === 0 && coverage() === 0 && difficulty < 0.3) {
          g.save(); g.strokeStyle = '#FF4B3E'; g.lineWidth = 6; g.setLineDash([14, 12]); g.lineDashOffset = -t * 60;
          g.beginPath(); g.moveTo(x0, lineY + 30); g.lineTo(x1, lineY + 30); g.stroke(); g.restore();
        }

        if (phase === 'win') {
          // The sentence lights up left → right, then lifts off the page.
          const glow = clamp(endT / 0.2, 0, 1);
          g.fillStyle = 'rgba(255,230,0,0.75)'; g.fillRect(x0 - 6, lineY - 24, (x1 - x0 + 12) * glow, 48);
          const lift = ease.outBack(clamp((endT - 0.1) / 0.3, 0, 1));
          if (endT >= 0.1) {
            const cx = lerp((x0 + x1) / 2, 512, lift), cy = lerp(lineY, 330, lift);
            const scale = lerp(1, Math.min(1.9, 860 / (x1 - x0 + 60)), lift);
            g.save(); g.translate(cx, cy); g.rotate(-0.04 * lift); g.scale(scale, scale);
            const w = x1 - x0 + 40;
            g.fillStyle = '#1A1A1A'; g.beginPath(); g.roundRect(-w / 2 + 5, -30 + 6, w, 60, 16); g.fill();
            g.fillStyle = '#FFE600'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 4; g.beginPath(); g.roundRect(-w / 2, -30, w, 60, 16); g.fill(); g.stroke();
            g.font = keyFont; g.fillStyle = '#1A1A1A'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sentence, 0, 2, x1 - x0);
            g.restore();
          } else drawLines(g);
        }
        if (phase === 'fail') { g.fillStyle = `rgba(255,75,62,${0.25 * Math.max(0, 1 - endT * 2)})`; g.fillRect(0, 0, width, height); }

        // The marker hangs below its tip, so it never covers the words being highlighted.
        const rot = 2.55;
        draw(g, 'highlighter/marker', tip.x, tip.y, { rot, scale: 0.8 });
        if (phase === 'win' && endT >= 0.14) {                       // the cap flies onto the tip
          const k = ease.inQuad(clamp((endT - 0.14) / 0.16, 0, 1));
          draw(g, 'highlighter/marker_cap', lerp(tip.x + 220, tip.x - 8, k), lerp(tip.y - 160, tip.y + 12, k), { rot: rot - Math.PI, scale: 0.8 });
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        down = true; last = penPoint(p); tip.x = last.x; tip.y = last.y;
      },
      pointerMove(p) {
        if (phase !== 'play') return;
        const q = penPoint(p);
        tip.x = q.x; tip.y = q.y;
        if (!down) return;
        moved += Math.hypot(q.x - last.x, q.y - last.y);
        stroke(last, q);
        last = q;
        if (phase === 'play' && coverage() >= NEED) succeed();
      },
      pointerUp() { down = false; },
      destroy() { squeak.stop(); particles.clear(); },
    };
  },
};
