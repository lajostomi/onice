// Sound engine. Every sound is SYNTHESIZED with Web Audio from a small "recipe" function.
// If a file assets/sounds/<name>.mp3 (or .wav) exists, it is used instead, so real recordings
// can replace any synth sound later without code changes.
//
// Usage:  sound.play('success_jingle')            one-shots
//         const h = sound.loop('interstitial_beat', { tempo: 1.2 }); h.set({ tempo: 1.5 }); h.stop();

import { loadValue, saveValue } from './storage.js';
import { queued } from './load-queue.js';
import { mayExist } from './files.js';
import { BARS, TEMPO } from '../data/theme-song.js';

let ctx = null;
let master = null;          // master volume (user setting)
let gameBus = null;         // everything the game plays; silenced while paused (menu sounds go round it)
let bus = null;             // gentle compressor so loud sounds never clip or sound harsh
let noiseBuf = null;
const overrides = new Map();   // name -> decoded AudioBuffer (if a file exists)

const state = {
  volume: loadValue('volume', 0.8),
  muted: loadValue('muted', false),
};

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  bus = ctx.createDynamicsCompressor();
  bus.threshold.value = -14; bus.ratio.value = 6; bus.attack.value = 0.003; bus.release.value = 0.15;
  master = ctx.createGain();
  master.gain.value = state.muted ? 0 : state.volume;
  master.connect(bus).connect(ctx.destination);
  gameBus = ctx.createGain();
  gameBus.connect(master);
  // One second of white noise, reused by every noise-based recipe.
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

// ---------- Building blocks for recipes ----------
// t = start offset in seconds from "now". vol is 0..1 before the master volume.

function tone(out, { type = 'square', f = 440, f2 = null, t = 0, dur = 0.15, vol = 0.3, a = 0.004, vib = 0, lp = 0 }) {
  const t0 = ctx.currentTime + t;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t0);
  if (f2 !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + a);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let node = osc;
  if (lp) { const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = lp; osc.connect(flt); node = flt; }
  node.connect(gain).connect(out);
  if (vib) {   // wobbling pitch, used for the sad trombone
    const lfo = ctx.createOscillator(); const lg = ctx.createGain();
    lfo.frequency.value = 6; lg.gain.value = vib;
    lfo.connect(lg).connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.05);
  }
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(out, { t = 0, dur = 0.2, vol = 0.3, a = 0.003, ftype = 'bandpass', f = 2000, f2 = null, q = 1 }) {
  const t0 = ctx.currentTime + t;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  const flt = ctx.createBiquadFilter();
  flt.type = ftype; flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t0);
  if (f2 !== null) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + a);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt).connect(gain).connect(out);
  src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
}

const note = (semitonesFromA4) => 440 * Math.pow(2, semitonesFromA4 / 12);
// Handy note numbers: C5 = 3, E5 = 7, G5 = 10, C6 = 15 (semitones from A4)
const C5 = 3, D5 = 5, E5 = 7, G5 = 10, A5 = 12, C6 = 15, E6 = 19, G4 = -2, C4 = -9, E4 = -5;

// ---------- One-shot recipes ----------
// Each is (out, o) => void, where o = { pitch, vol } multipliers.
const RECIPES = {
  ui_tap: (out, o) => {
    tone(out, { type: 'square', f: 620 * o.pitch, f2: 900 * o.pitch, dur: 0.07, vol: 0.18 });
  },
  ui_start: (out) => {
    [C5, E5, G5].forEach((n, i) => tone(out, { type: 'square', f: note(n), t: i * 0.07, dur: 0.12, vol: 0.2 }));
  },
  badge_beep_ok: (out) => {
    tone(out, { type: 'square', f: 1760, dur: 0.09, vol: 0.22 });
    tone(out, { type: 'square', f: 2349, t: 0.13, dur: 0.16, vol: 0.22 });
  },
  badge_beep_error: (out) => {
    tone(out, { type: 'square', f: 180, dur: 0.14, vol: 0.25 });
    tone(out, { type: 'square', f: 150, t: 0.2, dur: 0.24, vol: 0.25 });
  },
  instruction_sting: (out) => {
    // A slam: noise crack + dropping thud + a bright stab chord on top.
    noise(out, { dur: 0.12, vol: 0.5, ftype: 'highpass', f: 1500 });
    tone(out, { type: 'sine', f: 260, f2: 55, dur: 0.28, vol: 0.7 });
    [C5, E5, G5].forEach((n) => tone(out, { type: 'sawtooth', f: note(n), dur: 0.22, vol: 0.1, lp: 3000 }));
  },
  timer_tick: (out, o) => {
    tone(out, { type: 'sine', f: 1100 * o.pitch, f2: 700 * o.pitch, dur: 0.05, vol: 0.35 });
    noise(out, { dur: 0.02, vol: 0.12, ftype: 'highpass', f: 3000 });
  },
  success_jingle: (out, o) => {
    // The most important sound in the game: bright, rising, a little sparkly. Loudest of all.
    const seq = [C5, E5, G5, C6];
    seq.forEach((n, i) => {
      tone(out, { type: 'square', f: note(n) * o.pitch, t: i * 0.075, dur: 0.18, vol: 0.2 });
      tone(out, { type: 'triangle', f: note(n - 12) * o.pitch, t: i * 0.075, dur: 0.2, vol: 0.3 });
    });
    [C6, E6, G5 + 12].forEach((n) => tone(out, { type: 'sine', f: note(n) * o.pitch, t: 0.3, dur: 0.45, vol: 0.2 }));
    tone(out, { type: 'sine', f: note(E6 + 5), f2: note(E6 + 12), t: 0.3, dur: 0.4, vol: 0.12 });
    noise(out, { t: 0.3, dur: 0.35, vol: 0.08, ftype: 'highpass', f: 6000 });
  },
  fail_buzz: (out) => {
    tone(out, { type: 'sawtooth', f: 160, f2: 95, dur: 0.4, vol: 0.28, lp: 900, vib: 8 });
    tone(out, { type: 'square', f: 80, f2: 60, dur: 0.4, vol: 0.2, lp: 400 });
  },
  coffee_lost: (out) => {
    [E5, C5, G4].forEach((n, i) => tone(out, { type: 'triangle', f: note(n), t: i * 0.08, dur: 0.14, vol: 0.28 }));
    noise(out, { t: 0.2, dur: 0.3, vol: 0.18, ftype: 'bandpass', f: 1800, f2: 400, q: 2 });   // liquid glug
  },
  speed_up: (out) => {
    tone(out, { type: 'square', f: 400, f2: 1400, dur: 0.28, vol: 0.18 });
    tone(out, { type: 'square', f: 600, f2: 2000, t: 0.12, dur: 0.22, vol: 0.12 });
  },
  lunch_bell: (out) => {
    // A bell = a few inharmonic sine partials with long decay. Struck twice.
    [0, 0.45].forEach((t) => [1, 2.76, 5.4, 8.9].forEach((m, i) =>
      tone(out, { type: 'sine', f: 880 * m, t, dur: 1.1 / (1 + i * 0.6), vol: 0.22 / (1 + i * 0.7) })));
  },
  day_complete: (out) => {
    const mel = [[C5, 0], [E5, 0.12], [G5, 0.24], [C6, 0.36], [G5, 0.55], [C6, 0.67], [E6, 0.8]];
    mel.forEach(([n, t]) => {
      tone(out, { type: 'square', f: note(n), t, dur: 0.22, vol: 0.2 });
      tone(out, { type: 'triangle', f: note(n - 12), t, dur: 0.24, vol: 0.3 });
    });
    [C5, E5, G5, C6].forEach((n) => tone(out, { type: 'sawtooth', f: note(n), t: 1.0, dur: 0.9, vol: 0.1, lp: 2500 }));
  },
  burnout: (out) => {
    // Sad trombone: four sliding, wobbling notes going down, the last one droops.
    [[-3, 0, 0.4], [-4, 0.45, 0.4], [-5, 0.9, 0.4]].forEach(([n, t, d]) =>
      tone(out, { type: 'sawtooth', f: note(n), t, dur: d, vol: 0.3, lp: 700, vib: 4 }));
    tone(out, { type: 'sawtooth', f: note(-6), f2: note(-14), t: 1.35, dur: 0.9, vol: 0.3, lp: 600, vib: 10 });
  },
  weekend: (out) => {
    [C5, E5, G5, C6, E6, C6, G5, C6, E6, G5 + 12].forEach((n, i) => tone(out, { type: 'square', f: note(n), t: i * 0.09, dur: 0.14, vol: 0.18 }));
    tone(out, { type: 'sine', f: 800, f2: 2400, t: 0.95, dur: 0.5, vol: 0.2 });          // party whistle
    noise(out, { t: 1.4, dur: 0.6, vol: 0.12, ftype: 'highpass', f: 5000 });                // confetti
  },
  // Payday: a papery thump for each tap on the envelope (rising), then the whole thing bursting.
  pay_tap: (out, o) => {
    tone(out, { type: 'sine', f: 200 * o.pitch, f2: 90 * o.pitch, dur: 0.12, vol: 0.5 });
    noise(out, { dur: 0.1, vol: 0.3, ftype: 'bandpass', f: 900 * o.pitch, f2: 2200 * o.pitch, q: 3 });
    tone(out, { type: 'triangle', f: 520 * o.pitch, f2: 760 * o.pitch, t: 0.02, dur: 0.09, vol: 0.16 });
  },
  pay_burst: (out) => {
    tone(out, { type: 'sine', f: 180, f2: 40, dur: 0.35, vol: 0.8 });                          // boom
    noise(out, { dur: 0.3, vol: 0.5, ftype: 'highpass', f: 900, f2: 4000 });                   // rip
    for (let i = 0; i < 34; i++) {                                                              // coins raining
      const t = 0.08 + i * 0.045 + Math.random() * 0.03;
      tone(out, { type: i % 3 ? 'sine' : 'square', f: 1570 + Math.random() * 1500, t, dur: 0.12, vol: i % 3 ? 0.13 : 0.07 });
    }
  },
  fx_sparkle: (out, o) => {
    for (let i = 0; i < 4; i++) {
      tone(out, { type: 'sine', f: (2200 + Math.random() * 2200) * o.pitch, t: i * 0.045 + Math.random() * 0.02, dur: 0.12, vol: 0.12 });
    }
  },
  // The "squeak-squeak" at the end of Wipe the Monitor.
  wipe_squeak_end: (out) => {
    tone(out, { type: 'sine', f: 1500, f2: 2200, dur: 0.1, vol: 0.22 });
    tone(out, { type: 'sine', f: 1800, f2: 2700, t: 0.15, dur: 0.12, vol: 0.22 });
    noise(out, { dur: 0.08, vol: 0.12, ftype: 'bandpass', f: 4000, q: 2 });
  },
  // Pen scratch (two quick strokes) with a pitched blip, so a run of ticks climbs like a scale.
  tick_scribble: (out, o) => {
    noise(out, { dur: 0.05, vol: 0.3, ftype: 'bandpass', f: 2600 * o.pitch, q: 3 });
    noise(out, { t: 0.04, dur: 0.07, vol: 0.35, ftype: 'bandpass', f: 3200 * o.pitch, f2: 5200 * o.pitch, q: 3 });
    tone(out, { type: 'triangle', f: note(C5) * o.pitch, t: 0.02, dur: 0.16, vol: 0.3 });
    tone(out, { type: 'sine', f: note(C6) * o.pitch, t: 0.05, dur: 0.12, vol: 0.12 });
  },
  // Tidy the Pens
  pen_pickup: (out) => {
    tone(out, { type: 'triangle', f: 520, f2: 940, dur: 0.07, vol: 0.28 });
    noise(out, { dur: 0.025, vol: 0.14, ftype: 'highpass', f: 3500 });
  },
  pen_drop_clack: (out, o) => {
    // Hollow plastic: a bright knock and a tiny second bounce.
    [[0, 1], [0.065, 0.45]].forEach(([t, v]) => {
      noise(out, { t, dur: 0.035, vol: 0.45 * v, ftype: 'bandpass', f: 2200 * o.pitch, q: 2.5 });
      tone(out, { type: 'square', f: 420 * o.pitch, f2: 240 * o.pitch, t, dur: 0.05, vol: 0.2 * v, lp: 2400 });
    });
  },
  case_zip: (out) => {
    // A zip = lots of tiny teeth, rising in pitch, over a soft swoosh.
    for (let i = 0; i < 18; i++) noise(out, { t: i * 0.017, dur: 0.018, vol: 0.28, ftype: 'bandpass', f: 1400 + i * 220, q: 4 });
    noise(out, { dur: 0.32, vol: 0.14, ftype: 'bandpass', f: 900, f2: 4800, q: 1.2 });
  },
  // Inbox Zero
  email_swoosh: (out, o) => {
    noise(out, { dur: 0.2, vol: 0.5, a: 0.04, ftype: 'bandpass', f: 600 * o.pitch, f2: 4200 * o.pitch, q: 1.6 });
    tone(out, { type: 'sine', f: 400 * o.pitch, f2: 1100 * o.pitch, dur: 0.16, vol: 0.1 });
  },
  email_wrong_thud: (out) => {
    tone(out, { type: 'sine', f: 150, f2: 45, dur: 0.28, vol: 0.75 });
    tone(out, { type: 'square', f: 98, dur: 0.18, vol: 0.18, lp: 700 });
    noise(out, { dur: 0.08, vol: 0.3, ftype: 'lowpass', f: 900 });
  },
  counter_tick: (out, o) => {
    tone(out, { type: 'square', f: 1250 * o.pitch, dur: 0.045, vol: 0.18 });
    tone(out, { type: 'sine', f: 2500 * o.pitch, dur: 0.07, vol: 0.12 });
  },
  // Coffee Pour
  pour_stop: (out, o) => {
    // The last drip: two little "plip"s.
    tone(out, { type: 'sine', f: 600 * o.pitch, f2: 1300 * o.pitch, dur: 0.08, vol: 0.3 });
    tone(out, { type: 'sine', f: 800 * o.pitch, f2: 1700 * o.pitch, t: 0.13, dur: 0.07, vol: 0.16 });
  },
  spill_splash: (out) => {
    noise(out, { dur: 0.45, vol: 0.55, ftype: 'lowpass', f: 3500, f2: 300 });
    [0.05, 0.13, 0.2, 0.31].forEach((t, i) => tone(out, { type: 'sine', f: 500 - i * 60, f2: 200, t, dur: 0.09, vol: 0.22 }));
  },
  // ---- Tuesday ----
  upload_tick: (out, o) => { tone(out, { type: 'sine', f: 700 * o.pitch, dur: 0.05, vol: 0.14 }); },
  upload_done: (out) => {
    tone(out, { type: 'sine', f: note(C6), dur: 0.35, vol: 0.34 });
    tone(out, { type: 'sine', f: note(E6), t: 0.07, dur: 0.4, vol: 0.28 });
  },
  send_whoosh: (out) => {
    noise(out, { dur: 0.4, vol: 0.5, a: 0.1, ftype: 'bandpass', f: 400, f2: 5200, q: 1.4 });
    tone(out, { type: 'sine', f: 300, f2: 1500, dur: 0.36, vol: 0.1 });
  },
  email_oops: (out) => {
    tone(out, { type: 'square', f: note(E4), dur: 0.14, vol: 0.2, lp: 1500 });
    tone(out, { type: 'square', f: note(C4), t: 0.15, dur: 0.26, vol: 0.2, lp: 1100 });
  },
  note_grab: (out) => { noise(out, { dur: 0.04, vol: 0.2, ftype: 'highpass', f: 2800 }); },
  note_peel: (out, o) => {
    // thwip: a quick rising zip with a papery tail
    noise(out, { dur: 0.13, vol: 0.5, ftype: 'bandpass', f: 900 * o.pitch, f2: 5000 * o.pitch, q: 2 });
    tone(out, { type: 'triangle', f: 300 * o.pitch, f2: 900 * o.pitch, dur: 0.1, vol: 0.2 });
  },
  note_tear: (out) => {
    for (let i = 0; i < 9; i++) noise(out, { t: i * 0.028, dur: 0.035, vol: 0.4, ftype: 'bandpass', f: 3600 - i * 260, q: 1.2 });
  },
  marker_cap: (out) => {
    noise(out, { dur: 0.025, vol: 0.4, ftype: 'highpass', f: 2500 });
    tone(out, { type: 'square', f: 900, f2: 450, t: 0.015, dur: 0.05, vol: 0.22 });
  },
  marker_oops: (out) => { tone(out, { type: 'sawtooth', f: 700, f2: 180, dur: 0.3, vol: 0.2, lp: 1600, vib: 30 }); },
  signature_flourish: (out) => {
    noise(out, { dur: 0.22, vol: 0.28, a: 0.05, ftype: 'bandpass', f: 2200, f2: 6000, q: 2 });
    [C5, E5, G5].forEach((n, i) => tone(out, { type: 'sine', f: note(n + 12), t: i * 0.05, dur: 0.18, vol: 0.12 }));
  },
  ink_blot: (out) => {
    tone(out, { type: 'sine', f: 380, f2: 70, dur: 0.22, vol: 0.55 });
    noise(out, { dur: 0.18, vol: 0.3, ftype: 'lowpass', f: 1400, f2: 250 });
  },
  tape_snap: (out) => {
    noise(out, { dur: 0.05, vol: 0.85, a: 0.001, ftype: 'highpass', f: 1800 });
    tone(out, { type: 'square', f: 1100, f2: 160, dur: 0.09, vol: 0.35 });
    tone(out, { type: 'sine', f: 180, f2: 60, t: 0.01, dur: 0.18, vol: 0.5 });
  },
  tape_oops: (out) => {
    noise(out, { dur: 0.35, vol: 0.4, ftype: 'bandpass', f: 2400, f2: 300, q: 4 });
    tone(out, { type: 'sawtooth', f: 240, f2: 90, dur: 0.3, vol: 0.15, lp: 900 });
  },
  // ---- Wednesday ----
  block_pickup: (out) => { tone(out, { type: 'triangle', f: 330, f2: 520, dur: 0.08, vol: 0.3 }); noise(out, { dur: 0.02, vol: 0.14, ftype: 'highpass', f: 3000 }); },
  block_snap: (out) => {
    tone(out, { type: 'sine', f: 220, f2: 90, dur: 0.12, vol: 0.6 });
    noise(out, { dur: 0.03, vol: 0.4, ftype: 'bandpass', f: 2600, q: 2 });
    tone(out, { type: 'square', f: note(C6), t: 0.05, dur: 0.1, vol: 0.14 });
  },
  double_booked: (out) => { [0, 0.16].forEach((t) => { tone(out, { type: 'square', f: 233, t, dur: 0.13, vol: 0.22, lp: 1400 }); tone(out, { type: 'square', f: 247, t, dur: 0.13, vol: 0.18, lp: 1400 }); }); },
  plug_pickup: (out) => { tone(out, { type: 'triangle', f: 280, f2: 460, dur: 0.08, vol: 0.3 }); },
  plug_clunk: (out) => {
    tone(out, { type: 'sine', f: 160, f2: 55, dur: 0.2, vol: 0.8 });
    noise(out, { dur: 0.04, vol: 0.5, ftype: 'bandpass', f: 1500, q: 1.5 });
    tone(out, { type: 'square', f: 700, f2: 300, t: 0.02, dur: 0.05, vol: 0.2 });
  },
  spark_zap: (out) => { for (let i = 0; i < 10; i++) { noise(out, { t: i * 0.025, dur: 0.02, vol: 0.5 - i * 0.03, ftype: 'highpass', f: 3000 + (i % 3) * 1500 }); tone(out, { type: 'sawtooth', f: 90 + (i % 4) * 160, t: i * 0.025, dur: 0.025, vol: 0.16 }); } },
  power_on: (out) => {
    tone(out, { type: 'sine', f: 120, f2: 900, dur: 0.28, vol: 0.28 });
    [C5, G5, C6].forEach((n, i) => tone(out, { type: 'triangle', f: note(n), t: 0.22 + i * 0.05, dur: 0.22, vol: 0.22 }));
  },
  arrow_snap: (out) => { noise(out, { dur: 0.1, vol: 0.35, ftype: 'bandpass', f: 1500, f2: 6000, q: 2 }); tone(out, { type: 'square', f: 500, f2: 1300, dur: 0.1, vol: 0.2 }); },
  coin_shower: (out) => { for (let i = 0; i < 9; i++) { const t = i * 0.045 + Math.random() * 0.02; tone(out, { type: 'square', f: 1570 + (i % 4) * 210, t, dur: 0.05, vol: 0.1 }); tone(out, { type: 'sine', f: 2350 + (i % 3) * 300, t: t + 0.025, dur: 0.16, vol: 0.12 }); } },
  board_oops: (out) => { tone(out, { type: 'sawtooth', f: 900, f2: 220, dur: 0.32, vol: 0.2, lp: 2200, vib: 50 }); },
  paper_crumple: (out) => { for (let i = 0; i < 7; i++) noise(out, { t: i * 0.018 + Math.random() * 0.008, dur: 0.02, vol: 0.28, ftype: 'bandpass', f: 1800 + Math.random() * 3500, q: 1 }); },
  paper_whoosh: (out) => { noise(out, { dur: 0.26, vol: 0.35, a: 0.06, ftype: 'bandpass', f: 500, f2: 2600, q: 1.2 }); },
  bin_swish: (out) => {
    noise(out, { dur: 0.16, vol: 0.5, ftype: 'bandpass', f: 3500, f2: 900, q: 1.4 });
    tone(out, { type: 'triangle', f: 190, f2: 130, t: 0.08, dur: 0.22, vol: 0.45 });
    tone(out, { type: 'sine', f: 520, f2: 480, t: 0.09, dur: 0.2, vol: 0.15 });
  },
  paper_miss: (out) => { tone(out, { type: 'sine', f: 190, f2: 80, dur: 0.12, vol: 0.4 }); noise(out, { dur: 0.07, vol: 0.25, ftype: 'lowpass', f: 1500 }); },
  page_pickup: (out) => { noise(out, { dur: 0.07, vol: 0.3, ftype: 'highpass', f: 2500 }); },
  shred_crunch: (out) => { for (let i = 0; i < 16; i++) noise(out, { t: i * 0.019, dur: 0.022, vol: 0.4, ftype: 'bandpass', f: 700 + (i % 4) * 420, q: 2 }); tone(out, { type: 'sawtooth', f: 85, f2: 120, dur: 0.32, vol: 0.2, lp: 600 }); },
  shredder_burp: (out) => { tone(out, { type: 'sawtooth', f: 150, f2: 62, dur: 0.24, vol: 0.4, lp: 700, vib: 28 }); tone(out, { type: 'sine', f: 90, f2: 200, t: 0.2, dur: 0.1, vol: 0.25 }); },
  boss_gasp: (out) => { noise(out, { dur: 0.24, vol: 0.22, a: 0.14, ftype: 'bandpass', f: 800, f2: 2200, q: 2.5 }); tone(out, { type: 'triangle', f: 300, f2: 560, t: 0.04, dur: 0.2, vol: 0.14 }); },
  // ---- Friday ----
  reader_ok: (out) => { [0, 0.14].forEach((t) => tone(out, { type: 'square', f: 1760, t, dur: 0.09, vol: 0.22 })); },
  reader_nope: (out) => { tone(out, { type: 'square', f: 210, dur: 0.12, vol: 0.24, lp: 1200 }); tone(out, { type: 'square', f: 165, t: 0.14, dur: 0.18, vol: 0.24, lp: 1200 }); },
  door_open: (out) => { noise(out, { dur: 0.35, vol: 0.25, a: 0.1, ftype: 'lowpass', f: 300, f2: 2400 }); [523, 659, 784].forEach((f, i) => tone(out, { type: 'sine', f, t: 0.1 + i * 0.07, dur: 0.3, vol: 0.18 })); },
  ink_return: (out) => { tone(out, { type: 'sine', f: 200, f2: 1100, dur: 0.22, vol: 0.4, vib: 30 }); noise(out, { t: 0.15, dur: 0.12, vol: 0.2, ftype: 'bandpass', f: 1200, f2: 4000 }); },
  crumb_scatter: (out, o) => { for (let i = 0; i < 4; i++) noise(out, { t: i * 0.014, dur: 0.012, vol: 0.2, ftype: 'highpass', f: 3500 * o.pitch }); },
  keys_clatter: (out) => { for (let i = 0; i < 12; i++) { const t = i * 0.032; noise(out, { t, dur: 0.018, vol: 0.28, ftype: 'bandpass', f: 2200, q: 2 }); tone(out, { type: 'sine', f: 520 + i * 90, t, dur: 0.07, vol: 0.14 }); } },
  paper_creak: (out, o) => { noise(out, { dur: 0.09, vol: 0.32, ftype: 'bandpass', f: 700 * o.pitch, f2: 1500 * o.pitch, q: 4 }); },
  paper_free: (out) => { noise(out, { dur: 0.34, vol: 0.4, a: 0.05, ftype: 'bandpass', f: 900, f2: 4500, q: 1.2 }); },
  paper_rip: (out) => { for (let i = 0; i < 14; i++) noise(out, { t: i * 0.016, dur: 0.018, vol: 0.45, ftype: 'highpass', f: 1500 + i * 220 }); },
  printer_purr: (out) => { for (let i = 0; i < 7; i++) tone(out, { type: 'sawtooth', f: 110 + (i % 2) * 28, t: i * 0.045, dur: 0.05, vol: 0.18, lp: 700 }); tone(out, { type: 'sine', f: 1047, t: 0.32, dur: 0.2, vol: 0.2 }); },
  clock_ratchet: (out, o) => { noise(out, { dur: 0.015, vol: 0.3, ftype: 'highpass', f: 2500 }); tone(out, { type: 'square', f: 600 * o.pitch, dur: 0.03, vol: 0.14 }); },
  clock_ding: (out) => { [1, 2.76, 5.4].forEach((m, i) => tone(out, { type: 'sine', f: 880 * m, dur: 0.8 / (1 + i * 0.7), vol: 0.3 / (1 + i) })); },
  confetti_pop: (out) => { noise(out, { dur: 0.08, vol: 0.45, ftype: 'bandpass', f: 1200, f2: 5000 }); tone(out, { type: 'sine', f: 220, f2: 880, dur: 0.1, vol: 0.3 }); },

  stamp_thunk: (out) => {
    tone(out, { type: 'sine', f: 140, f2: 40, dur: 0.22, vol: 0.8 });
    noise(out, { dur: 0.09, vol: 0.35, ftype: 'lowpass', f: 1800 });
  },

  // ---- Thursday ----
  button_jab: (out, o) => { tone(out, { type: 'square', f: 300 * o.pitch, f2: 200 * o.pitch, dur: 0.07, vol: 0.24, lp: 2200 }); noise(out, { dur: 0.025, vol: 0.2, ftype: 'highpass', f: 2600 }); },
  doors_shut: (out) => { tone(out, { type: 'sine', f: 120, f2: 38, dur: 0.3, vol: 0.8 }); noise(out, { dur: 0.16, vol: 0.4, ftype: 'lowpass', f: 900 }); },
  elevator_ding: (out) => { [1, 2.76, 5.4].forEach((m, i) => tone(out, { type: 'sine', f: 1318 * m, dur: 0.7 / (1 + i * 0.7), vol: 0.24 / (1 + i) })); },
  hold_the_door: (out) => { [[392, 0], [494, 0.13], [330, 0.28]].forEach(([f, t]) => tone(out, { type: 'sawtooth', f, f2: f * 1.08, t, dur: 0.15, vol: 0.2, lp: 1500, vib: 14 })); },
  uh_oh: (out) => { tone(out, { type: 'triangle', f: 520, f2: 700, dur: 0.11, vol: 0.28 }); },
  caught_gasp: (out) => { noise(out, { dur: 0.2, vol: 0.3, a: 0.1, ftype: 'bandpass', f: 900, f2: 2600, q: 2.5 }); [440, 466].forEach((f) => tone(out, { type: 'sawtooth', f, t: 0.16, dur: 0.3, vol: 0.16, lp: 2000 })); },
  cheese_stretch: (out) => { tone(out, { type: 'triangle', f: 240, f2: 960, dur: 0.24, vol: 0.2, vib: 25 }); tone(out, { type: 'square', f: 900, f2: 200, t: 0.25, dur: 0.05, vol: 0.2 }); },
  chomp: (out) => { [0, 0.11].forEach((t) => { noise(out, { t, dur: 0.06, vol: 0.45, ftype: 'bandpass', f: 900, q: 1.5 }); tone(out, { type: 'sine', f: 180, f2: 70, t, dur: 0.08, vol: 0.4 }); }); },
  status_warning: (out) => { [0, 0.12].forEach((t) => tone(out, { type: 'square', f: 880, t, dur: 0.07, vol: 0.16, lp: 3000 })); },
  status_away: (out) => { [[660, 0], [440, 0.12], [294, 0.24]].forEach(([f, t]) => tone(out, { type: 'triangle', f, t, dur: 0.2, vol: 0.28 })); },
  boss_approve: (out) => { tone(out, { type: 'sawtooth', f: 150, f2: 190, dur: 0.14, vol: 0.22, lp: 900, vib: 10 }); tone(out, { type: 'sawtooth', f: 190, f2: 250, t: 0.16, dur: 0.24, vol: 0.22, lp: 900, vib: 10 }); },
  message_pop: (out) => { tone(out, { type: 'sine', f: 520, f2: 880, dur: 0.07, vol: 0.2 }); },
  heart_pop: (out) => { tone(out, { type: 'sine', f: 300, f2: 900, dur: 0.1, vol: 0.4 }); [1318, 1760, 2093].forEach((f, i) => tone(out, { type: 'triangle', f, t: 0.08 + i * 0.05, dur: 0.14, vol: 0.16 })); },
  heart_return: (out) => { tone(out, { type: 'sine', f: 988, dur: 0.1, vol: 0.24 }); tone(out, { type: 'sine', f: 1318, t: 0.1, dur: 0.22, vol: 0.24 }); },
  awkward_ping: (out) => { tone(out, { type: 'sine', f: 740, dur: 0.3, vol: 0.28 }); tone(out, { type: 'sine', f: 698, t: 0.16, dur: 0.34, vol: 0.2 }); },
  call_blah: (out, o) => { for (let i = 0; i < 4; i++) tone(out, { type: 'sawtooth', f: (150 + (i % 2) * 55) * o.pitch, t: i * 0.065, dur: 0.055, vol: 0.16, lp: 800 }); },
  call_great: (out) => { [[262, 0], [392, 0.08]].forEach(([f, t]) => tone(out, { type: 'sawtooth', f, f2: f * 1.12, t, dur: 0.14, vol: 0.22, lp: 1600 })); },
  hang_up_click: (out) => { noise(out, { dur: 0.03, vol: 0.4, ftype: 'highpass', f: 2000 }); tone(out, { type: 'square', f: 480, f2: 240, t: 0.02, dur: 0.1, vol: 0.2 }); },
  tile_blink: (out, o) => { tone(out, { type: 'sine', f: 900 * o.pitch, f2: 400 * o.pitch, dur: 0.05, vol: 0.2 }); },
  one_more_thing: (out) => { [0, 0.07, 0.14, 0.21, 0.28].forEach((t, i) => tone(out, { type: 'sawtooth', f: 220 - i * 22, t, dur: 0.07, vol: 0.2, lp: 900 })); },
};

// Something rubbing along a surface (marker, pen, tape): band-passed noise that follows the stroke speed.
// set({ speed }) with speed 0..1; silent when still.
function friction({ base, span, q, vol, grain = 0 }) {
  return (out) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = q; flt.frequency.value = base;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(flt).connect(gain).connect(out); src.start();
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = grain || 1;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = grain ? base * 0.3 : 0;
    lfo.connect(lfoGain).connect(flt.frequency); lfo.start();
    return {
      set({ speed = 0 }) {
        const k = Math.min(1, Math.max(0, speed)), now = ctx.currentTime;
        gain.gain.setTargetAtTime(k * vol, now, 0.03);
        flt.frequency.setTargetAtTime(base + k * span, now, 0.05);
      },
      stop() {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
        setTimeout(() => { try { src.stop(); lfo.stop(); } catch (_) { /* already stopped */ } }, 200);
      },
    };
  };
}

// ---------- Looping recipes ----------
// Each factory returns { set(params), stop() }. Loops are scheduled a little ahead of time so they never glitch.
const LOOPS = {
  // Simple 4-on-the-floor beat with a bouncy bass. tempo 1.0 = 100 BPM; follows game speed.
  interstitial_beat: (out, params) => {
    let tempo = params.tempo ?? 1;
    let step = 0;
    let next = ctx.currentTime + 0.05;
    const bass = [-21, -21, -14, -21, -18, -18, -14, -16];
    const timer = setInterval(() => {
      const stepLen = 60 / (100 * tempo) / 2;          // eighth notes
      while (next < ctx.currentTime + 0.2) {
        const t = next - ctx.currentTime;
        if (step % 2 === 0) tone(out, { type: 'sine', f: 150, f2: 45, t, dur: 0.16, vol: 0.5 });          // kick
        else noise(out, { t, dur: 0.05, vol: 0.12, ftype: 'highpass', f: 6000 });                         // hat
        if (step % 4 === 2) noise(out, { t, dur: 0.1, vol: 0.2, ftype: 'bandpass', f: 1800, q: 0.8 });    // snare
        tone(out, { type: 'triangle', f: note(bass[step % 8]), t, dur: stepLen * 0.9, vol: 0.22 });
        next += stepLen; step++;
      }
    }, 25);
    return {
      set(p) { if (p.tempo !== undefined) tempo = p.tempo; },
      stop() { clearInterval(timer); },
    };
  },

  // The title theme (the notes are in data/theme-song.js): chiptune lead, hopping bass and a drum kit.
  // `ahead` is how far in advance notes are scheduled, in seconds.
  title_theme: (out, params) => {
    const step = 60 / TEMPO / 2, ahead = params.ahead ?? 0.4;
    const freq = (name) => note({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[name[0]] + (Number(name[1]) - 4) * 12);
    let count = 0, next = ctx.currentTime + 0.1;
    const kick = (t) => tone(out, { type: 'sine', f: 170, f2: 42, t, dur: 0.13, vol: 0.42 });
    const snare = (t, vol = 0.17) => {
      noise(out, { t, dur: 0.11, vol, ftype: 'bandpass', f: 1900, q: 0.7 });
      tone(out, { type: 'triangle', f: 230, f2: 150, t, dur: 0.08, vol: vol * 0.8 });
    };
    function eighth(i, t) {
      const index = Math.floor(i / 8) % BARS.length, bar = BARS[index], n = i % 8;
      const fill = index === BARS.length - 1;                      // the last bar rolls into the repeat
      // Drums
      if (n === 0 || n === 4 || (n === 3 && index % 2 === 1)) kick(t);
      if (n === 2 || n === 6) snare(t);
      if (fill && n >= 4) { snare(t, 0.09); snare(t + step / 2, 0.12); }
      noise(out, { t, dur: 0.03, vol: n % 2 ? 0.07 : 0.035, ftype: 'highpass', f: 7500 });
      if (index === 0 && n === 0) noise(out, { t, dur: 0.5, vol: 0.12, ftype: 'highpass', f: 4000 });   // crash
      // Bass hops between the note and its octave
      tone(out, { type: 'square', f: freq(bar.bass) * (n % 2 ? 2 : 1), t, dur: step * 0.8, vol: 0.14, lp: 750 });
      // Chord stabs off the beat
      if (n === 1 || n === 3 || n === 6) bar.chord.forEach((c) => tone(out, { type: 'sawtooth', f: freq(c), t, dur: step * 0.5, vol: 0.035, lp: 2600 }));
      // Lead
      const m = bar.tune[n];
      if (m !== '-' && m !== '.') {
        let hold = 1;
        while (bar.tune[n + hold] === '-') hold++;
        const dur = step * hold * 0.92;
        tone(out, { type: 'square', f: freq(m), t, dur, vol: 0.12, a: 0.004, lp: 4200, vib: hold > 1 ? 9 : 0 });
        tone(out, { type: 'triangle', f: freq(m) / 2, t, dur, vol: 0.09, a: 0.004 });
      }
    }
    function schedule() {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.05;   // after a stall, carry on from now
      while (next < ctx.currentTime + ahead) { eighth(count++, next - ctx.currentTime); next += step; }
    }
    schedule();
    const timer = setInterval(schedule, 60);
    return { set() {}, stop() { clearInterval(timer); } };
  },

  marker_squeak: friction({ base: 1900, span: 1500, q: 7, vol: 0.5 }),
  pen_scratch: friction({ base: 3200, span: 2600, q: 2, vol: 0.34, grain: 31 }),
  tape_pull: friction({ base: 900, span: 2200, q: 3.5, vol: 0.75, grain: 55 }),

  chalk_draw: friction({ base: 2600, span: 2200, q: 3, vol: 0.34, grain: 22 }),
  sneak_creep: friction({ base: 320, span: 500, q: 4, vol: 0.55, grain: 9 }),
  // A mouse gliding on its pad: soft air that swells and fades slowly, about once a second.
  mouse_wiggle: (out) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 520; flt.Q.value = 1.4;
    const swell = ctx.createGain(); swell.gain.value = 0.6;
    const gain = ctx.createGain(); gain.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 1.3;
    const sweep = ctx.createGain(); sweep.gain.value = 260;      // the pitch glides up and down...
    const breathe = ctx.createGain(); breathe.gain.value = 0.4;  // ...and the volume with it
    lfo.connect(sweep).connect(flt.frequency); lfo.connect(breathe).connect(swell.gain);
    src.connect(flt).connect(swell).connect(gain).connect(out); src.start(); lfo.start();
    return {
      set({ speed = 0 }) {
        const k = Math.min(1, Math.max(0, speed));
        gain.gain.setTargetAtTime(k * 0.75, ctx.currentTime, k ? 0.14 : 0.22);     // eases in and out
      },
      stop() {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        setTimeout(() => { try { src.stop(); lfo.stop(); } catch (_) { /* already stopped */ } }, 450);
      },
    };
  },
  card_slide: friction({ base: 1100, span: 1900, q: 4, vol: 0.45 }),
  dry_scratch: friction({ base: 3800, span: 2400, q: 3, vol: 0.4, grain: 47 }),
  wind_gust: friction({ base: 300, span: 900, q: 0.8, vol: 0.6 }),

  // Pouring into a mug: rushing water whose resonance rises as the mug fills, like a real pour.
  // set({ level }) with level 0..1.
  pour_loop: (out, params) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const body = ctx.createBiquadFilter(); body.type = 'bandpass'; body.Q.value = 5;
    const hiss = ctx.createBiquadFilter(); hiss.type = 'highpass'; hiss.frequency.value = 4000;
    const gain = ctx.createGain(); gain.gain.value = 0;
    const hissGain = ctx.createGain(); hissGain.gain.value = 0.05;
    src.connect(body).connect(gain).connect(out);
    src.connect(hiss).connect(hissGain).connect(gain);
    // Gurgle: a slow wobble on the resonance.
    const lfo = ctx.createOscillator(); lfo.frequency.value = 13;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 70;
    lfo.connect(lfoGain).connect(body.frequency);
    const pitchFor = (level) => 350 + 1500 * level * level;
    body.frequency.value = pitchFor(params.level ?? 0);
    gain.gain.setTargetAtTime(0.9, ctx.currentTime, 0.02);
    src.start(); lfo.start();
    return {
      set({ level = 0 }) { body.frequency.setTargetAtTime(pitchFor(level), ctx.currentTime, 0.03); },
      stop() {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
        setTimeout(() => { try { src.stop(); lfo.stop(); } catch (_) { /* already stopped */ } }, 200);
      },
    };
  },

  // Cloth on glass: filtered noise + a wobbling squeak. Silent until set({ speed }) with speed 0..1 (rub speed).
  wipe_squeak: (out) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 2500; flt.Q.value = 2;
    const noiseGain = ctx.createGain(); noiseGain.gain.value = 0;
    src.connect(flt).connect(noiseGain).connect(out); src.start();
    const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = 1500;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(osc.frequency);
    const toneGain = ctx.createGain(); toneGain.gain.value = 0;
    osc.connect(toneGain).connect(out); osc.start(); lfo.start();
    return {
      set({ speed = 0 }) {
        const k = Math.min(1, Math.max(0, speed)), now = ctx.currentTime;
        noiseGain.gain.setTargetAtTime(k * 0.3, now, 0.03);
        toneGain.gain.setTargetAtTime(k * k * 0.12, now, 0.03);
        flt.frequency.setTargetAtTime(1800 + k * 2400, now, 0.05);
        osc.frequency.setTargetAtTime(1300 + k * 900, now, 0.05);
      },
      stop() {
        const now = ctx.currentTime;
        noiseGain.gain.setTargetAtTime(0, now, 0.02); toneGain.gain.setTargetAtTime(0, now, 0.02);
        setTimeout(() => { try { src.stop(); osc.stop(); lfo.stop(); } catch (_) { /* already stopped */ } }, 250);
      },
    };
  },
};

// ---------- The mix ----------
// Volume corrections, from measuring every sound: the success jingle sits on top, big noises are tamed and
// tiny clicks are lifted. Only for the synth versions (real recordings in assets/sounds/ are played as they are).
const MIX = {
  title_theme: 1.15,
  success_jingle: 1.2, lunch_bell: 0.65, interstitial_beat: 0.51, wind_gust: 0.64, tape_pull: 0.58, burnout: 0.9,
  wipe_squeak: 0.77, mouse_wiggle: 0.8, dry_scratch: 0.79, pen_scratch: 0.8, paper_miss: 1.15,
  hang_up_click: 1.15, shred_crunch: 1.17, paper_free: 1.24, note_tear: 1.26, board_oops: 1.27, marker_oops: 1.35,
  call_blah: 1.4, tape_oops: 1.51, email_swoosh: 1.58, confetti_pop: 1.68, pen_drop_clack: 1.72, marker_cap: 1.76,
  paper_crumple: 1.76, paper_whoosh: 1.82, arrow_snap: 2.04, uh_oh: 2.09, button_jab: 2.19, case_zip: 2.32,
  timer_tick: 2.4, block_pickup: 2.45, plug_pickup: 2.48, note_peel: 2.63, pen_pickup: 2.85, page_pickup: 2.92,
  ui_tap: 3.05, counter_tick: 3.2, crumb_scatter: 3.18, message_pop: 3.27, tile_blink: 4, clock_ratchet: 4,
  upload_tick: 4, note_grab: 4, paper_creak: 4, fail_buzz: 1.53,
};

// Music goes straight to the volume setting, so it stays audible while the settings panel is open.
const MUSIC = new Set(['title_theme']);

// ---------- Public API ----------
export const sound = {
  /** Call on the first pointerdown. iOS only lets audio start after a user gesture. */
  unlock() {
    const c = ensureContext();
    if (c && c.state !== 'running') c.resume();
  },

  get volume() { return state.volume; },
  get muted() { return state.muted; },
  setVolume(v) {
    state.volume = Math.min(1, Math.max(0, v)); saveValue('volume', state.volume);
    if (master) master.gain.value = state.muted ? 0 : state.volume;
  },
  setMuted(m) {
    state.muted = !!m; saveValue('muted', state.muted);
    if (master) master.gain.value = state.muted ? 0 : state.volume;
  },
  toggleMute() { this.setMuted(!state.muted); return state.muted; },

  /** The shared AudioContext (the microphone connects to it too). */
  context() {
    const c = ensureContext();
    if (c && c.state !== 'running') c.resume();
    return c;
  },

  names() { return Object.keys(RECIPES); },
  musicNames() { return [...MUSIC]; },
  loopNames() { return Object.keys(LOOPS); },
  hasOverride(name) { return overrides.has(name); },

  /** Look for assets/sounds/<name>.mp3 or .wav for each name. Missing files are simply ignored. */
  async preload(names) {
    const c = ensureContext();
    if (!c) return;
    await Promise.all(names.map(async (name) => {
      for (const ext of ['mp3', 'wav']) {
        if (!mayExist(`./assets/sounds/${name}.${ext}`)) continue;
        try {
          // Read the whole answer inside the queue slot, so slots free up only when the request is done.
          const res = await queued(async () => {
            const r = await fetch(`./assets/sounds/${name}.${ext}`);
            return { ok: r.ok, type: r.headers.get('content-type') || '', data: await r.arrayBuffer() };
          });
          // A dev server may answer unknown URLs with an HTML page, so check it really is audio.
          if (!res.ok || res.type.includes('text/html')) continue;
          overrides.set(name, await c.decodeAudioData(res.data));
          return;
        } catch (_) { /* try next */ }
      }
    }));
  },

  /** Silence the game's sounds (the pause menu). Sounds played with { ui: true } are still heard. */
  setPaused(paused) { if (gameBus) gameBus.gain.value = paused ? 0 : 1; },

  /** Play a one-shot sound by name. opts: pitch (multiplier), vol (multiplier), ui (heard while paused). */
  play(name, opts = {}) {
    const c = ensureContext();
    if (!c || state.muted) return;
    if (c.state !== 'running') c.resume();
    const o = { pitch: 1, vol: 1, ...opts };
    const out = c.createGain();
    out.gain.value = o.vol;
    out.connect(o.ui ? master : gameBus);
    if (overrides.has(name)) {
      const src = c.createBufferSource();
      src.buffer = overrides.get(name);
      src.playbackRate.value = o.pitch;
      src.connect(out); src.start();
      return;
    }
    const recipe = RECIPES[name];
    if (!recipe) { console.warn('[sound] unknown sound', name); return; }
    out.gain.value = o.vol * (MIX[name] ?? 1);
    recipe(out, o);
  },

  /** Start a looping sound. Returns { set(params), stop() }. */
  loop(name, params = {}) {
    const c = ensureContext();
    const noop = { set() {}, stop() {} };
    if (!c || !LOOPS[name]) return noop;
    if (c.state !== 'running') c.resume();
    const out = c.createGain();
    const music = MUSIC.has(name);
    out.gain.value = MIX[name] ?? 1;
    out.connect(music ? master : gameBus);
    let handle;
    if (music && overrides.has(name)) {                  // a recording in assets/sounds/ replaces the tune
      const src = c.createBufferSource();
      src.buffer = overrides.get(name); src.loop = true; src.connect(out); src.start();
      handle = { set() {}, stop: () => src.stop(c.currentTime + 0.8) };
    } else handle = LOOPS[name](out, params);
    return {
      set: (p) => handle.set(p),
      stop: () => { handle.stop(); out.gain.setTargetAtTime(0, c.currentTime, music ? 0.15 : 0.03); },
    };
  },
};
