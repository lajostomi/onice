// SEND THE EMAIL — tap SEND right after the attachment finishes uploading.  (Tuesday · gesture: timing)
//
// Same structure as wipe-monitor.js. The upload finishes partway through the timer; from then on a short
// "Attached!" window is open. Too early = forgot the attachment, too late = the boss asks where it is.

const WINDOW = { x: 512, y: 368 };
const CHIP = { x: 512, y: 348 };
const BAR = { x: 282, y: 410, w: 460, h: 34 };
const BUTTON = { x: 512, y: 540, hitW: 340, hitH: 150 };       // target bigger than the art: forgiving
const PERFECT = 0.15;                                          // s after 100 % that earns the sticker
const FINISH = 0.6;

export default {
  id: 'send-email',
  title: 'Send the Email',
  verb: 'SEND!',
  day: 2,
  gesture: 'timing',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#00B8C4',
  sprites: ['send-email/compose_window', 'send-email/attachment_chip', 'send-email/send_button', 'send-email/paper_plane',
            'ui/sticker_perfect', 'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['upload_tick', 'upload_done', 'send_whoosh', 'email_oops', 'success_jingle'],
  successLines: ['Sent. No “oops” follow-up needed.', 'Attachment included. Legendary.', 'Reply-all avoided.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty, text, duration } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: an uneven upload and a shorter window ----
    const doneAt = duration * rng.range(0.45, 0.65);                       // s until 100 %
    const windowLen = Math.min(lerp(0.9, 0.45, difficulty), duration - doneAt - 0.12);
    // The upload curve: [time share, progress] points. Uneven = jumps and stalls; late in the day it hangs at 99 %.
    const curve = [[0, 0]];
    let last = 0;
    for (const u of [0.22, 0.45, 0.68]) {
      const stall = difficulty > 0.4 && rng.chance(0.35);
      const p = stall ? last + 0.02 : clamp(u + rng.range(-0.22, 0.22) * difficulty, last + 0.03, 0.9);
      curve.push([u, p]); last = p;
    }
    if (difficulty > 0.65) curve.push([0.8, 0.99], [0.985, 0.99]);
    curve.push([1, 1]);

    // ---- State ----
    let phase = 'play', t = 0, endT = 0;
    let progress = 0, ticks = 0, openT = -1;
    let reason = '', perfect = false, burstDone = false;
    const particles = fx.createParticles();
    const press = fx.createSquash();

    function progressAt(time) {
      const u = clamp(time / doneAt, 0, 1);
      for (let i = 1; i < curve.length; i++) {
        const [u0, p0] = curve[i - 1], [u1, p1] = curve[i];
        if (u <= u1) return lerp(p0, p1, (u - u0) / Math.max(1e-6, u1 - u0));
      }
      return 1;
    }

    function lose(why) {
      phase = 'fail'; endT = 0; reason = why;
      sound.play('email_oops');
      api.fail();
    }

    function send() {
      if (phase !== 'play') return;
      press.hit(1);
      if (openT < 0) { lose('You forgot the attachment!'); return; }
      perfect = openT <= PERFECT;
      phase = 'win'; endT = 0;
      sound.play('send_whoosh');
      api.win();
    }

    function drawWindow(g, scale) {
      g.save();
      g.translate(WINDOW.x, WINDOW.y); g.scale(scale, scale); g.translate(-WINDOW.x, -WINDOW.y);
      draw(g, 'send-email/compose_window', WINDOW.x, WINDOW.y);

      draw(g, 'send-email/attachment_chip', CHIP.x, CHIP.y);
      g.fillStyle = '#1A1A1A'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = `700 25px ${text.BODY_FONT}`;
      g.fillText('Q3_report_FINAL_v7.pdf', CHIP.x - 142, CHIP.y - 3);

      // Progress bar
      const ready = openT >= 0;
      g.fillStyle = '#C9C2B0'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 5;
      g.beginPath(); g.roundRect(BAR.x, BAR.y, BAR.w, BAR.h, 17); g.fill();
      g.fillStyle = ready ? '#3DDC97' : '#2E86FF';
      g.beginPath(); g.roundRect(BAR.x, BAR.y, Math.max(BAR.h, BAR.w * progress), BAR.h, 17); g.fill();
      g.beginPath(); g.roundRect(BAR.x, BAR.y, BAR.w, BAR.h, 17); g.stroke();
      text.drawDisplayText(g, ready ? 'ATTACHED!' : `${Math.floor(progress * 100)}%`, BAR.x + BAR.w / 2, BAR.y + BAR.h / 2 + 1,
        { size: ready ? 38 : 30, scale: ready ? 1 + Math.max(0, 0.35 - openT) : 1 });

      // SEND button (glows once the file is attached)
      if (ready && phase === 'play') {
        g.save(); g.strokeStyle = '#3DDC97'; g.lineWidth = 12;
        const grow = 8 + Math.sin(t * 30) * 5;
        g.beginPath(); g.roundRect(BUTTON.x - 132 - grow, BUTTON.y - 50 - grow, 264 + grow * 2, 96 + grow * 2, 44); g.stroke(); g.restore();
      }
      draw(g, 'send-email/send_button', BUTTON.x, BUTTON.y, { scaleX: press.sx, scaleY: press.sy });
      text.drawDisplayText(g, 'SEND', BUTTON.x - 2, BUTTON.y - 4, { size: 52 });
      g.restore();
    }

    return {
      // for tests / the dev tools
      get progress() { return progress; },
      get isOpen() { return openT >= 0; },
      get timing() { return { doneAt, windowLen }; },

      update(dt) {
        t += dt; if (phase !== 'play') endT += dt;
        particles.update(dt); press.update(dt);
        if (phase === 'play' && api.timeLeft() > 0) {
          // The clock starts when the runner's timer does, not during the instruction slam.
          const elapsed = duration - api.timeLeft();
          if (elapsed > 0) {
            progress = progressAt(elapsed);
            while (ticks < 9 && progress >= (ticks + 1) / 10) { ticks++; sound.play('upload_tick', { pitch: 1 + ticks * 0.09 }); }
            if (elapsed >= doneAt) {
              if (openT < 0) { openT = 0; sound.play('upload_done'); } else openT += dt;
              if (openT > windowLen) lose('??? where is it');
            }
          }
        }
        if (phase === 'win' && !burstDone && endT >= 0.12) {
          burstDone = true;
          for (const x of [BAR.x + 40, BAR.x + BAR.w / 2, BAR.x + BAR.w - 40]) {
            particles.burst(x, BAR.y + 17, { kind: 'sparkle', count: 7, speed: 420, life: 0.5 });
          }
        }
      },

      draw(g) {
        if (phase === 'win') {
          // The email folds up…
          const fold = ease.inBack(clamp(endT / 0.2, 0, 1));
          if (fold < 1) drawWindow(g, Math.max(0.02, 1 - fold));
          // …into a paper plane that zooms off.
          const fly = clamp((endT - 0.14) / 0.42, 0, 1);
          if (endT >= 0.14) {
            const e = ease.inQuad(fly);
            draw(g, 'send-email/paper_plane', lerp(512, 1180, e), lerp(370, -40, e) + Math.sin(fly * Math.PI) * 90,
              { scale: 1.9 - fly * 0.9, rot: -0.1 - fly * 0.25 });
          }
          const pop = ease.outBack(clamp((endT - 0.2) / 0.2, 0, 1));
          if (pop > 0) text.drawDisplayText(g, 'SENT ✓', 512, 420, { size: 130, fill: '#FFC93C', rot: -0.07, scale: pop, shadow: 8 });
          if (perfect && endT >= 0.26) {
            draw(g, 'ui/sticker_perfect', 760, 560, { scale: ease.outBack(clamp((endT - 0.26) / 0.18, 0, 1)) * 1.1, rot: -0.15 });
          }
        } else {
          drawWindow(g, 1);
          if (phase === 'fail') {
            const pop = ease.outBack(clamp(endT / 0.2, 0, 1));
            g.save(); g.translate(512 + Math.sin(endT * 60) * 10 * Math.max(0, 1 - endT * 2), 250); g.scale(pop, pop);
            g.fillStyle = '#FF4B3E'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 7;
            g.beginPath(); g.roundRect(-362, -66, 724, 132, 30); g.fill(); g.stroke();
            g.restore();
            text.drawDisplayText(g, reason, 512, 250, { size: 46, scale: pop });
          }
        }
        particles.draw(g);
      },

      pointerDown(p) {
        if (Math.abs(p.x - BUTTON.x) <= BUTTON.hitW / 2 && Math.abs(p.y - BUTTON.y) <= BUTTON.hitH / 2) send();
      },
      keyDown() { send(); },
      pointerMove() {}, pointerUp() {},
      destroy() { particles.clear(); },
    };
  },
};
