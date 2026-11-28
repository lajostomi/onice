// Juice toolbox: easing curves, screen shake, squash & stretch, and particle bursts.

import { drawSprite } from './sprites.js';
import { loadValue, saveValue } from './storage.js';

// ---------- Easing (t is 0 → 1) ----------
export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  // "back" overshoots the target then settles: great for slams and pops.
  outBack: (t, k = 1.70158) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2),
  inBack: (t, k = 1.70158) => (k + 1) * t * t * t - k * t * t,
  // "elastic" wobbles like a spring.
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
  outBounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------- Screen shake ----------
// Call shake.add(strength) on a hit (strength ≈ 6 small … 24 big). Wrap the scene in apply()/restore().
// "Reduce shake" is a saved setting (a UI toggle comes in step 10).
export const settings = {
  reduceShake: loadValue('reduceShake', false),
  setReduceShake(on) { this.reduceShake = !!on; saveValue('reduceShake', this.reduceShake); },
};

export const shake = {
  power: 0, x: 0, y: 0,
  add(strength) { this.power = Math.max(this.power, strength * (settings.reduceShake ? 0.25 : 1)); },
  update(dt) {
    this.power = Math.max(0, this.power - dt * 60);      // decays in ~0.3 s for a big hit
    this.x = (Math.random() * 2 - 1) * this.power;
    this.y = (Math.random() * 2 - 1) * this.power;
  },
  apply(g) { g.save(); g.translate(this.x, this.y); },
  restore(g) { g.restore(); },
};

// ---------- Line boil ----------
// Idle art twitches a hair, 8 times a second, like drawings redrawn by hand. "Reduce shake" turns it off.
export function boil(t, seed = 0, amount = 1) {
  if (settings.reduceShake) return { dx: 0, dy: 0, rot: 0 };
  const frame = Math.floor(t * 8) + seed * 17;
  const wobble = (n) => Math.sin(frame * 12.9898 + n * 78.233) % 1;   // the same value all through one frame
  return { dx: wobble(1) * 1.6 * amount, dy: wobble(2) * 1.6 * amount, rot: wobble(3) * 0.008 * amount };
}

// ---------- Block wipe ----------
// A grid of blocks that shrinks away to reveal the new scene. k runs 0 (covered) → 1 (gone).
export function drawBlockWipe(g, k, width = 1024, height = 768) {
  if (k >= 1) return;
  const size = 128;
  for (let row = 0; row * size < height; row++) {
    for (let col = 0; col * size < width; col++) {
      const delay = (col + row) * 0.045;                              // sweeps from the top left
      const s = size * (1 - clamp((k - delay) / 0.45, 0, 1));
      if (s <= 0) continue;
      g.fillStyle = (col + row) % 2 ? '#7B5CFF' : '#FF77C8';
      g.fillRect(col * size + (size - s) / 2, row * size + (size - s) / 2, s + 1, s + 1);
    }
  }
}

// ---------- Squash & stretch ----------
// A damped spring: hit(1) makes the thing squash flat then wobble back. Use sx/sy as drawSprite scaleX/scaleY.
export function createSquash() {
  const s = { v: 0, x: 0, sx: 1, sy: 1 };
  s.hit = (strength = 1) => { s.v = -strength * 9; };      // negative = squash first
  s.update = (dt) => {
    const stiffness = 220, damping = 11;
    // Small sub-steps keep the spring stable even if a frame is long.
    const steps = Math.max(1, Math.ceil(dt / 0.01));
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      s.v += (-stiffness * s.x - damping * s.v) * h;
      s.x += s.v * h;
    }
    s.sx = 1 - s.x * 0.5;      // wider when squashed
    s.sy = 1 + s.x * 0.5;
  };
  return s;
}

// ---------- Particles ----------
// kind: 'sparkle' | 'star' | 'puff' (these use the shared sprites).
export function createParticles() {
  const list = [];
  return {
    list,
    /** Pop a burst of particles at (x, y). */
    burst(x, y, { kind = 'sparkle', count = 14, speed = 320, life = 0.7, gravity = 400, size = 1, spin = 6 } = {}) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.6);
        list.push({
          kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25,
          rot: Math.random() * 6.28, vr: (Math.random() * 2 - 1) * spin,
          life, age: 0, gravity, size: size * (0.6 + Math.random() * 0.8),
        });
      }
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.age += dt;
        if (p.age >= p.life) { list.splice(i, 1); continue; }
        p.vy += p.gravity * dt;
        p.vx *= 1 - dt * 1.5; p.vy *= 1 - dt * 0.5;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
    },
    draw(g) {
      for (const p of list) {
        const t = p.age / p.life;
        // Pop in with overshoot, fade out at the end.
        const grow = p.kind === 'puff' ? 0.5 + t : ease.outBack(Math.min(1, t * 4));
        drawSprite(g, 'ui/fx_' + p.kind, p.x, p.y, {
          scale: p.size * grow, rot: p.rot, alpha: t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4,
        });
      }
    },
    clear() { list.length = 0; },
  };
}
