// WIPE THE MONITOR — rub the dust off the screen.  (Monday · gesture: rub)
//
// This is the template for every other microgame: one definition object, one create(api) that returns
// the instance, everything it needs comes from `api`, no DOM / storage / globals.
//
// How the dust works (so the look is smooth but the rules are exact):
//  - `dust` is a fine 140×90 grid (4 px cells, 1 = full dust). Rubbing removes dust in proportion to the
//    DISTANCE the brush travelled, so frame rate and event rate don't matter.
//  - A coarse 28×18 grid (20 px cells, as in GAMES.md) decides the win: ≥ 90 % of cells clean.
//  - The fine grid is blown up with smoothing and used as an alpha mask on the dust picture.

const SCREEN = { x: 232, y: 150, w: 560, h: 360 };   // the monitor's screen opening (logical px)
const MONITOR = { x: 512, y: 360 };                  // monitor sprite centre; its base is 260 px below
const CELL = 4, MW = SCREEN.w / CELL, MH = SCREEN.h / CELL;    // fine mask: 140 × 90
const GX = 28, GY = 18, PER = SCREEN.w / GX / CELL;            // coarse grid: 28 × 18 cells, 5 × 5 fine cells each
const BRUSH_R = 64;          // brush radius (px): about as wide as the cloth
const RUB_LEN = 60;          // px of rubbing that removes one "pass" of dust
const CLEAN_BELOW = 0.12;    // a coarse cell counts as clean below this average dust
const WIN_AT = 0.9;          // spec: ≥ 90 % clean
const FINISH = 0.6;          // length of the satisfying finish (the runner waits this long)
const SHEAR = 0.6;           // slant of the shine band

export default {
  id: 'wipe-monitor',
  title: 'Wipe the Monitor',
  verb: 'WIPE!',
  day: 1,
  gesture: 'rub',
  baseDuration: 5,
  timeoutResult: 'fail',
  background: '#2E86FF',
  sprites: ['wipe-monitor/monitor', 'wipe-monitor/wallpaper', 'wipe-monitor/dust', 'wipe-monitor/smudge', 'wipe-monitor/cloth',
            'ui/fx_sparkle', 'ui/fx_star'],
  sounds: ['wipe_squeak', 'wipe_squeak_end', 'fx_sparkle', 'success_jingle'],
  successLines: ['Crystal clear.', 'You can see your future in there.', 'Spotless. Like your record.'],

  create(api) {
    const { sprites, sound, fx, rng, difficulty } = api;
    const { clamp, lerp, ease } = fx;
    const draw = sprites.drawSprite;

    // ---- Difficulty: thicker dust + stubborn smudges, but never more than the timer allows ----
    // (At speed 2.2 the timer is ~2.3 s: three full passes there would be impossible, so thickness is capped.)
    const passes = clamp(lerp(1, 3, difficulty), 1, Math.max(1, api.duration * 0.35));
    const smudgeCount = Math.floor(difficulty * 3.99);

    // ---- State ----
    const dust = new Float32Array(MW * MH).fill(1);
    const hardness = new Float32Array(MW * MH).fill(1);        // smudges are harder to rub off
    const cellClean = new Uint8Array(GX * GY);
    const smudges = [];
    let coverage = 0, dirty = true, cleanedSoFar = 0;
    let phase = 'play', winT = 0;
    let down = false, touched = false, last = null;
    let moved = 0, rubSpeed = 0;                               // px this frame → smoothed px/s
    let t = 0;
    const cloth = { x: 880, y: 640, rot: 0.2 };
    const particles = fx.createParticles();
    const squash = fx.createSquash();
    const burstsDone = [false, false, false];
    const squeak = sound.loop('wipe_squeak');

    // Smudges: random but spread out (seeded rng, so a replay looks identical).
    for (let tries = 0; smudges.length < smudgeCount && tries < 60; tries++) {
      const s = { x: rng.range(110, SCREEN.w - 110), y: rng.range(80, SCREEN.h - 80) };
      if (smudges.every((o) => Math.hypot(o.x - s.x, o.y - s.y) > 150)) smudges.push(s);
    }
    for (const s of smudges) {
      for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
        const d = Math.hypot((i + 0.5) * CELL - s.x, (j + 0.5) * CELL - s.y);
        if (d < 56) hardness[j * MW + i] = 0.55;
      }
    }

    // ---- Off-screen pictures (made through the api, games never touch the DOM) ----
    const dustTex = api.createCanvas(SCREEN.w, SCREEN.h);       // dust + smudges, painted once
    {
      const c = dustTex.getContext('2d');
      draw(c, 'wipe-monitor/dust', 0, 0);
      for (const s of smudges) draw(c, 'wipe-monitor/smudge', s.x, s.y, { rot: rng.range(-0.5, 0.5) });
    }
    const maskCanvas = api.createCanvas(MW, MH);
    const maskCtx = maskCanvas.getContext('2d');
    const maskImg = maskCtx.createImageData(MW, MH);
    const layer = api.createCanvas(SCREEN.w, SCREEN.h);         // what actually gets drawn: dust × mask
    const layerCtx = layer.getContext('2d');

    function redrawLayer() {
      for (let i = 0; i < dust.length; i++) maskImg.data[i * 4 + 3] = dust[i] * 255;
      maskCtx.putImageData(maskImg, 0, 0);
      layerCtx.globalCompositeOperation = 'copy';
      layerCtx.imageSmoothingEnabled = true;                    // blows the 140×90 mask up smoothly
      layerCtx.drawImage(maskCanvas, 0, 0, SCREEN.w, SCREEN.h);
      layerCtx.globalCompositeOperation = 'source-in';
      layerCtx.drawImage(dustTex, 0, 0);
      layerCtx.globalCompositeOperation = 'source-over';
    }

    // ---- Rubbing ----
    // The brush shape, worked out once: which mask cells around the centre it touches, and how hard.
    // (Working out ~1000 distances per stamp, hundreds of times per rub, made fast rubbing stutter on tablets.)
    const brush = [];
    {
      const rc = Math.ceil(BRUSH_R / CELL);
      for (let dj = -rc; dj <= rc; dj++) for (let di = -rc; di <= rc; di++) {
        const d = Math.hypot(di * CELL, dj * CELL);
        if (d < BRUSH_R) brush.push(di, dj, Math.min(1, (1 - d / BRUSH_R) * 4));   // full strength in the middle, soft edge
      }
    }

    function stamp(px, py, dist) {
      const ci = Math.floor(px / CELL), cj = Math.floor(py / CELL);   // the brush centre snaps to a 4 px cell
      const amount = dist / (RUB_LEN * passes);
      for (let k = 0; k < brush.length; k += 3) {
        const i = ci + brush[k], j = cj + brush[k + 1];
        if (i < 0 || j < 0 || i >= MW || j >= MH) continue;
        const idx = j * MW + i;
        dust[idx] = Math.max(0, dust[idx] - amount * brush[k + 2] * hardness[idx]);
      }
      dirty = true;
    }

    function rub(x0, y0, x1, y1) {                              // coordinates relative to the screen
      const dist = Math.hypot(x1 - x0, y1 - y0);
      if (dist < 0.5) return;
      const steps = Math.ceil(dist / 8);                        // ≤ 8 px between stamps so fast swipes leave no gaps
      for (let s = 1; s <= steps; s++) stamp(lerp(x0, x1, s / steps), lerp(y0, y1, s / steps), dist / steps);
    }

    function recount() {
      let clean = 0, fresh = 0;
      for (let gy = 0; gy < GY; gy++) {
        for (let gx = 0; gx < GX; gx++) {
          let sum = 0;
          for (let j = 0; j < PER; j++) for (let i = 0; i < PER; i++) sum += dust[(gy * PER + j) * MW + gx * PER + i];
          const isClean = sum / (PER * PER) < CLEAN_BELOW;
          if (isClean) {
            clean++;
            if (!cellClean[gy * GX + gx]) {                     // newly clean → an occasional tiny sparkle
              cellClean[gy * GX + gx] = 1;
              if (++cleanedSoFar % 5 === 0 && fresh++ < 1) particles.burst(SCREEN.x + (gx + 0.5) * 20, SCREEN.y + (gy + 0.5) * 20,
                { kind: 'sparkle', count: 1, speed: 40, life: 0.4, gravity: 0, size: 0.3 });
            }
          }
        }
      }
      coverage = clean / (GX * GY);
    }

    // ---- The satisfying finish ----
    function startFinish() {
      phase = 'win'; winT = 0;
      squeak.stop();
      sound.play('wipe_squeak_end');
      squash.hit(0.35);                                         // the monitor boings (gently)
      api.win();                                                // the runner adds the jingle, shake and white pop
    }

    function updateFinish(dt) {
      winT += dt;
      // Three sparkle bursts along the sweep.
      const spots = [[130, 90, 0.12], [300, 190, 0.26], [450, 110, 0.4]];
      spots.forEach(([x, y, at], i) => {
        if (!burstsDone[i] && winT >= at) {
          burstsDone[i] = true;
          particles.burst(SCREEN.x + x, SCREEN.y + y, { kind: 'sparkle', count: 12, speed: 380, life: 0.6 });
          particles.burst(SCREEN.x + x, SCREEN.y + y, { kind: 'star', count: 5, speed: 260, life: 0.6 });
          sound.play('fx_sparkle');
        }
      });
    }

    // ---- Instance ----
    return {
      get coverage() { return coverage; },                      // for tests / the dev tools
      get passes() { return passes; },
      get cells() { return cellClean; },                        // 28×18 clean map, for tests

      update(dt) {
        t += dt;
        squash.update(dt); particles.update(dt);
        if (phase === 'win') { updateFinish(dt); return; }

        // Sound follows how fast the cloth is moving; silent when still or when time is up.
        rubSpeed += (moved / Math.max(dt, 0.001) - rubSpeed) * Math.min(1, dt * 12);
        moved = 0;
        squeak.set({ speed: down && api.timeLeft() > 0 ? rubSpeed / 1800 : 0 });

        // Cloth follows the finger, drawn ABOVE the contact point so the finger never hides the clean area.
        if (down && last) {
          cloth.x += (last.x - cloth.x) * Math.min(1, dt * 30);
          cloth.y += (last.y - 44 - cloth.y) * Math.min(1, dt * 30);
          cloth.rot += (clamp(rubSpeed * 0.0002, 0, 0.35) * Math.sin(t * 25) - cloth.rot) * Math.min(1, dt * 20);
        } else if (!touched) {
          cloth.x = 880 + Math.sin(t * 3) * 6; cloth.y = 640 + Math.cos(t * 3) * 4; cloth.rot = 0.2 + Math.sin(t * 3) * 0.05;
        }

        if (dirty) {
          recount(); redrawLayer(); dirty = false;
          if (coverage >= WIN_AT) startFinish();
        }
      },

      draw(g) {
        // The whole monitor squashes/stretches around its base, so screen and frame stay together.
        g.save();
        g.translate(MONITOR.x, MONITOR.y + 260);
        g.scale(squash.sx, squash.sy);
        g.translate(-MONITOR.x, -(MONITOR.y + 260));

        g.save();
        g.translate(SCREEN.x, SCREEN.y);
        g.beginPath(); g.rect(0, 0, SCREEN.w, SCREEN.h); g.clip();
        draw(g, 'wipe-monitor/wallpaper', 0, 0);
        // A grey veil makes the wallpaper dull under the dust; it lifts at the finish ("vivid").
        const veil = phase === 'win' ? Math.max(0, 1 - winT / 0.3) : 1;
        g.fillStyle = `rgba(120,120,128,${0.42 * veil})`; g.fillRect(0, 0, SCREEN.w, SCREEN.h);

        // Dust: while winning, the shine's front sweeps the leftovers away.
        const sweepC = phase === 'win' ? lerp(-60, SCREEN.w + SHEAR * SCREEN.h + 60, ease.inOutCubic(clamp((winT - 0.04) / 0.46, 0, 1))) : -1e9;
        g.save();
        if (phase === 'win') {
          g.beginPath();
          g.moveTo(sweepC, 0); g.lineTo(SCREEN.w + 400, 0); g.lineTo(SCREEN.w + 400, SCREEN.h); g.lineTo(sweepC - SHEAR * SCREEN.h, SCREEN.h); g.closePath();
          g.clip();
        }
        g.drawImage(layer, 0, 0);
        g.restore();

        // Shine band + glow
        if (phase === 'win') {
          g.save();
          g.transform(1, 0, -SHEAR, 1, sweepC, 0);               // slanted band
          const grad = g.createLinearGradient(-60, 0, 60, 0);
          grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(0.5, 'rgba(255,255,255,0.95)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = grad; g.fillRect(-60, 0, 120, SCREEN.h);
          g.restore();
          const glow = Math.max(0, 1 - Math.abs(winT - 0.32) / 0.25) * 0.28;
          g.fillStyle = `rgba(255,255,255,${glow})`; g.fillRect(0, 0, SCREEN.w, SCREEN.h);
        } else if (!touched && difficulty < 0.4) {
          // Early in the day: a marching zig-zag shows what to do.
          g.setLineDash([16, 14]); g.lineDashOffset = -t * 60;
          g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 7; g.lineCap = 'round';
          g.beginPath(); g.moveTo(90, 90); g.lineTo(470, 140); g.lineTo(90, 200); g.lineTo(470, 260); g.stroke();
          g.setLineDash([]);
        }
        g.restore();

        draw(g, 'wipe-monitor/monitor', MONITOR.x, MONITOR.y);
        g.restore();

        // Cloth (not squashed with the monitor). It lifts away during the finish.
        const lift = phase === 'win' ? ease.inBack(clamp(winT / 0.35, 0, 1)) : 0;
        draw(g, 'wipe-monitor/cloth', cloth.x + lift * 160, cloth.y - lift * 120, { rot: cloth.rot + lift * 0.6, alpha: 1 - lift });
        particles.draw(g);
      },

      pointerDown(p) {
        if (phase !== 'play') return;
        down = true; touched = true; last = { x: p.x, y: p.y };
      },
      pointerMove(p) {
        if (phase !== 'play' || !down) return;
        moved += Math.hypot(p.x - last.x, p.y - last.y);
        rub(last.x - SCREEN.x, last.y - SCREEN.y, p.x - SCREEN.x, p.y - SCREEN.y);
        last = { x: p.x, y: p.y };
      },
      pointerUp() { down = false; },
      destroy() { squeak.stop(); particles.clear(); },
    };
  },
};
