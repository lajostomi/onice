// The runner owns EVERYTHING around a microgame: timing, clock, lives, messages and transitions.
// Games only own their scene (see CLAUDE.md §7).
//
// Phases:  interstitial → (lunch) → slam → play → finish → interstitial …  → day complete | burnout
// In "single" mode (dev menu) there is no clock or lives; the chosen game just repeats.
// In "lab" mode (Style Lab) a few games and the office screen rotate forever, to judge an art style.

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite, loadSprites } from '../engine/sprites.js';
import * as spriteApi from '../engine/sprites.js';
import * as fxApi from '../engine/fx.js';
import { shake, ease, drawBlockWipe } from '../engine/fx.js';
import { sound } from '../engine/sound.js';
import { mic } from '../engine/mic.js';
import * as textApi from '../engine/text.js';
import { applyTheme, drawBackdrop } from '../engine/theme.js';
import { drawDisplayText } from '../engine/text.js';
import { createRng } from '../engine/rng.js';
import { dev } from '../engine/dev.js';
import { nav } from '../engine/nav.js';
import {
  createSession, speedFor, difficultyFor, clockLabel, finishedDay,
  MINUTES_PER_GAME, LUNCH_AT, MAX_COFFEE, GAMES_PER_DAY, DAY_NAMES, DAY_START,
} from '../engine/session.js';
import { gamesForDay, getGame, spritesFor } from '../games/registry.js';
import { pickMessage } from '../data/messages.js';
import { drawOffice, drawCoffees } from './interstitial.js';
import { createDayComplete } from './day-complete.js';
import { createBurnout } from './burnout.js';
import { createPayday } from './payday.js';

const SLAM_TIME = 0.7;
const WIN_FINISH = 0.6;      // the satisfying finish
const FAIL_FINISH = 0.55;
// The Style Lab: three games that test different things (objects and liquid, cards and text, people).
export const LAB_GAMES = ['coffee-pour', 'inbox-zero', 'last-pizza'];

// ---------- Entry points ----------

/** Start a full workday (15 games). */
let starting = false;               // a double press on START must not launch two days
export async function startDay(day) {
  if (starting) return;
  starting = true;
  const games = gamesForDay(day);
  await loadSprites(spritesFor(games)).finally(() => { starting = false; });
  const seed = dev.seed ?? ((Math.random() * 2 ** 31) | 0);
  const session = createSession({ day, ids: games.map((g) => g.id), seed, finaleId: games.find((g) => g.finale)?.id });
  nav.go(createRunner(session, 'day'));
}

/** Dev: play one game over and over (no clock, no lives). */
export async function startSingle(gameId) {
  const game = getGame(gameId);
  await loadSprites(spritesFor([game]));
  const session = createSession({ day: game.day, ids: [gameId], seed: dev.seed ?? ((Math.random() * 2 ** 31) | 0) });
  nav.go(createRunner(session, 'single'));
}

/** Dev: loop the Style Lab games with the office screen in between. It never ends. */
export async function startStyleLab() {
  const games = LAB_GAMES.map(getGame);
  await loadSprites(spritesFor(games));
  const session = createSession({ day: 1, ids: LAB_GAMES, seed: dev.seed ?? ((Math.random() * 2 ** 31) | 0) });
  session.queue = [...LAB_GAMES];                      // always the same order, so versions are easy to compare
  nav.go(createRunner(session, 'lab'));
}

// ---------- The runner screen ----------

export function createRunner(s, mode) {
  const single = mode === 'single';
  const lab = mode === 'lab';
  let phase = 'interstitial';
  let t = 0;                       // time in the current phase
  let game = null, instance = null, api = null;
  let duration = 3, nextTick = 0, resolved = false, result = null, finishDur = WIN_FINISH;
  let speed = 1;
  let beat = null, beatClock = 0;
  let lunchPending = false;
  let hold = false;                // single mode: wait for a tap before the next round
  let frozenAt = 0, rounds = 0;
  // Interstitial display state
  const inter = { fromMin: s.clock, toMin: s.clock, dur: 1.5, mood: 'idle', header: '', headerColor: '', message: '', popIndex: -1, showFullAsLost: false, intro: true };
  let lunchRefilled = false, lunchBefore = 0;
  const rng = createRng(s.seed ^ 0x9e3779b9);          // for messages only (games get their own rng)

  const currentSpeed = () => dev.speedOverride ?? (single || lab ? 1 : speedFor(s.day, s.gameIndex));
  const gameId = () => s.queue[single ? 0 : s.gameIndex % s.queue.length];

  // ----- phase starters -----
  function beginInterstitial(intro = false) {
    phase = 'interstitial'; t = 0; inter.intro = intro; hold = single && !intro;
    const next = currentSpeed();
    inter.dur = intro ? 1.8 : Math.max(0.75, 1.6 / next);
    if (intro) {
      inter.mood = 'idle'; inter.header = ''; inter.message = single ? 'Dev mode.' : lab ? 'Style check.' : 'Time to clock in.';
      inter.popIndex = -1;
    } else {
      const win = s.lastResult === 'win';
      inter.mood = win ? 'happy' : 'sad';
      inter.header = win ? 'NICE!' : 'OOPS!';
      inter.headerColor = win ? '#3DDC97' : '#FF4B3E';
      inter.message = s.message;
      inter.popIndex = win ? -1 : s.coffees;                // the cup that just emptied
      inter.showFullAsLost = true;
      sound.play(win ? 'fx_sparkle' : 'coffee_lost', { vol: 0.8 });
    }
    if (Math.floor(inter.fromMin / 60) !== Math.floor(inter.toMin / 60) && !intro) setTimeout(() => sound.play('speed_up', { vol: 0.5 }), 300);
    beat?.stop(); beat = sound.loop('interstitial_beat', { tempo: next }); beatClock = 0;
  }

  function beginLunch() {
    phase = 'lunch'; t = 0; lunchRefilled = false; lunchBefore = s.coffees;
    inter.mood = 'happy';
    sound.play('lunch_bell');
  }

  function beginSlam() {
    beat?.stop(); beat = null;
    if (lab && s.coffees <= 0) s.coffees = MAX_COFFEE;      // the lab never burns out
    game = getGame(gameId());
    speed = currentSpeed();
    duration = Math.max(2.0, game.baseDuration / speed);
    resolved = false; result = null; nextTick = 0;
    api = {
      speed, difficulty: dev.difficultyOverride ?? (single || lab ? 0.5 : difficultyFor(s.gameIndex)),
      rng: createRng(s.seed + rounds++ * 7919),        // same seed + same round = same game, so bugs can be replayed
      sprites: spriteApi, sound, fx: fxApi, text: textApi,
      width: W, height: H, duration,
      mic,                                             // loudness only; see engine/mic.js
      finale: mode === 'day' && s.gameIndex === GAMES_PER_DAY - 1,   // true for the day's last game
      // Games must not touch the DOM, so off-screen canvases come from here.
      createCanvas: (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; applyTheme(c.getContext('2d')); return c; },
      win: () => resolve('win'), fail: () => resolve('fail'),
      timeLeft: () => Math.max(0, duration - (phase === 'play' ? t : phase === 'slam' ? 0 : duration)),
    };
    instance = game.create(api);
    phase = 'slam'; t = 0;
    sound.play('instruction_sting');
    shake.add(16);
  }

  function resolve(r) {
    if (phase !== 'play' || resolved) return;         // win()/fail() count once, and only while playing
    frozenAt = Math.min(duration, t);                 // the timer bar stops where it was
    resolved = true; result = r; phase = 'finish'; t = 0;
    s.lastResult = r;
    if (r === 'win') {
      finishDur = WIN_FINISH; s.stats.wins++;
      sound.play('success_jingle'); shake.add(5);
    } else {
      finishDur = FAIL_FINISH; s.stats.fails++;
      sound.play('fail_buzz'); shake.add(16);
      if (!single && !dev.infiniteCoffee) s.coffees = Math.max(0, s.coffees - 1);
    }
    s.message = pickMessage(r, game, rng);
  }

  function endRound() {
    instance?.destroy?.(); instance = null;
    if (single) { beginInterstitial(false); hold = !dev.loopSingle; return; }
    const before = s.clock;
    s.clock += MINUTES_PER_GAME;
    s.gameIndex++;
    inter.fromMin = before; inter.toMin = s.clock;
    lunchPending = !s.lunchDone && before < LUNCH_AT && s.clock >= LUNCH_AT;
    if (lab) {                                             // no burnout, no 5 PM: the clock just starts over
      if (s.gameIndex % GAMES_PER_DAY === 0) { s.clock = inter.toMin = DAY_START; inter.fromMin = DAY_START; s.lunchDone = false; lunchPending = false; }
    } else if (s.coffees <= 0) { nav.go(createBurnout(s)); return; }
    else if (s.gameIndex >= GAMES_PER_DAY) { finishDay(); return; }
    beginInterstitial(false);
  }

  function finishDay() {
    finishedDay(s.day);
    nav.go(s.day >= 5 ? createPayday() : createDayComplete(s));      // payday leads on to the weekend
  }

  // ----- screen interface -----
  const screen = {
    pausable: true,
    get background() { return phase === 'interstitial' || phase === 'lunch' || !game ? '#E8DCC4' : game.background; },
    enter() { beginInterstitial(true); if (single) { inter.dur = 0.6; } },
    destroy() {
      beat?.stop(); instance?.destroy?.();
      if (dev.enabled && window.__game?.session === s) window.__game = null;
    },

    onDown(p) {
      if (phase === 'play') instance.pointerDown?.(p);
      else if (hold) { hold = false; beginSlam(); }
    },
    onMove(p) { if (phase === 'play') instance.pointerMove?.(p); },
    onUp(p) { if (phase === 'play') instance.pointerUp?.(p); },

    onKeyUp(key) {
      if (phase === 'play' && (key === ' ' || key === 'Enter')) instance.keyUp?.(key);
    },

    // Dev keys: N = next game (counts as a win), W = force win, F = force fail
    onKey(key) {
      // Space / Enter also reach the game (a desktop shortcut some games offer).
      if (phase === 'play' && (key === ' ' || key === 'Enter')) instance.keyDown?.(key);
      if (!dev.enabled) return;
      const k = key.toLowerCase();
      if (k === 'w') resolve('win');
      else if (k === 'f') resolve('fail');
      else if (k === 'n') {
        if (phase === 'slam') phase = 'play';
        if (phase === 'play') { resolve('win'); t = finishDur; }       // skip straight past the finish
        else if (phase === 'interstitial' || phase === 'lunch') { hold = false; t = 999; }
      }
    },

    update(dt) {
      shake.update(dt);
      t += dt;
      if (phase === 'interstitial') {
        beatClock += dt * currentSpeed() * 1.67;           // ~100 BPM at speed 1: one bounce per beat
        if (!hold && t >= inter.dur) {
          if (lunchPending) { lunchPending = false; s.lunchDone = true; beginLunch(); }
          else beginSlam();
        }
      } else if (phase === 'lunch') {
        beatClock += dt * 1.67;
        if (!lunchRefilled && t > 0.5) {
          lunchRefilled = true;
          if (s.coffees < MAX_COFFEE) { s.coffees++; sound.play('fx_sparkle'); }
        }
        if (t >= 1.7) beginSlam();
      } else if (phase === 'slam') {
        instance.update(dt);
        if (t >= SLAM_TIME) { phase = 'play'; t = 0; }
      } else if (phase === 'play') {
        instance.update(dt);
        const left = duration - t;
        // The last second ticks: four ticks, rising in pitch.
        while (nextTick < 4 && left <= [1, 0.75, 0.5, 0.25][nextTick]) {
          sound.play('timer_tick', { pitch: 1 + nextTick * 0.15 }); nextTick++;
        }
        if (left <= 0) resolve(game.timeoutResult === 'win' ? 'win' : 'fail');
      } else if (phase === 'finish') {
        instance.update(dt);
        if (t >= finishDur) endRound();
      }
    },

    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      shake.apply(g);
      if (phase === 'interstitial' || phase === 'lunch') drawOfficePhase(g);
      else { drawBackdrop(g); drawGamePhase(g); }
      shake.restore(g);
      // A quick block wipe each time the scene changes: office ↔ game.
      if (phase === 'slam') drawBlockWipe(g, t / 0.28);
      else if (phase === 'interstitial' && !inter.intro) drawBlockWipe(g, t / 0.28);
    },
  };

  // ----- drawing helpers -----
  function drawOfficePhase(g) {
    const k = phase === 'lunch' ? 1 : Math.min(1, t / (inter.dur * 0.6));            // clock hands sweep during the first 60%
    const minutes = inter.fromMin + (inter.toMin - inter.fromMin) * ease.inOutCubic(k);
    const o = {
      t, minutes, coffees: s.coffees, mood: inter.mood, beat: beatClock,
      dayName: lab ? 'Style Lab' : DAY_NAMES[s.day - 1], popIndex: -1, popT: 1,
    };
    if (phase === 'interstitial') {
      Object.assign(o, { header: inter.header, headerColor: inter.headerColor, message: inter.message,
        popIndex: inter.popIndex, popT: t / 0.6, showFullAsLost: inter.showFullAsLost });
      if (single) { o.dayName = 'DEV'; o.message = hold ? 'Tap to play again.' : inter.message; }
    } else {
      const refilled = lunchRefilled && lunchBefore < MAX_COFFEE;
      o.sign = { text: refilled ? '+1 COFFEE' : 'FULL CUP' };
      if (refilled) { o.popIndex = lunchBefore; o.popT = (t - 0.5) / 0.6; o.showFullAsLost = false; }
    }
    drawOffice(g, o);
  }

  function drawGamePhase(g) {
    instance.draw(g);
    drawHud(g);
    drawTimerBar(g);
    if (phase === 'finish' && result === 'fail') {            // red flash on a fail
      g.fillStyle = `rgba(255,75,62,${0.3 * (1 - t / finishDur)})`; g.fillRect(0, 0, W, H);
    }
    if (phase === 'finish' && result === 'win' && t < 0.15) { // quick white pop on a win
      g.fillStyle = `rgba(255,255,255,${0.35 * (1 - t / 0.15)})`; g.fillRect(0, 0, W, H);
    }
    if (phase === 'slam') drawSlam(g);
  }

  function drawSlam(g) {
    const k = t / SLAM_TIME;
    const scale = k < 0.25 ? 1 + (1 - ease.outBack(k / 0.25)) * 3.2 : 1 + Math.sin(k * 14) * 0.015;
    const alpha = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1;
    if (k < 0.2) { g.fillStyle = `rgba(255,255,255,${0.5 * (1 - k / 0.2)})`; g.fillRect(0, 0, W, H); }
    drawDisplayText(g, game.verb, W / 2, H / 2 - 30, { size: 190, fill: '#FFC93C', rot: -0.07, scale, alpha, shadow: 10, outlineWidth: 22 });
  }

  function drawHud(g) {
    // Coffees top-left, clock top-right beside the corner menu button (≥ 40 px from the edges).
    if (single) {
      drawDisplayText(g, `DEV · ${game.id} · x${speed.toFixed(2)}`, 60, 52, { size: 28, align: 'left' });
      return;
    }
    // Dark plates keep the cups and clock readable over whatever the game draws up there.
    g.fillStyle = 'rgba(26,26,26,0.55)';
    g.beginPath(); g.roundRect(22, 32, 158, 60, 20); g.roundRect(W - 362, 32, 248, 60, 20); g.fill();
    drawCoffees(g, 100, 62, s.coffees, { scale: 0.7, spacing: 70 });
    drawDisplayText(g, clockLabel(s.clock), W - 130, 60, { size: 36, align: 'right' });
    drawDisplayText(g, lab ? 'LAB' : `${s.gameIndex + 1}/${GAMES_PER_DAY}`, W - 288, 64, { size: 24, align: 'right' });
  }

  function drawTimerBar(g) {
    // Full during the slam, draining while playing, frozen where it stopped once a result is in.
    const frac = phase === 'slam' ? 1 : phase === 'play' ? Math.max(0, 1 - t / duration) : 1 - frozenAt / duration;
    const cx = W / 2, cy = H - 52, left = cx - 450 + 9, top = cy - 20 + 9, fullW = 882, h = 22;
    const low = phase === 'play' && duration - t <= 1;
    const color = low ? (Math.floor(t * 8) % 2 ? '#FF4B3E' : '#FF8A80') : frac > 0.5 ? '#3DDC97' : '#FFC93C';
    g.fillStyle = '#C9C2B0'; g.beginPath(); g.roundRect(left, top, fullW, h, 11); g.fill();
    if (frac > 0) { g.fillStyle = color; g.beginPath(); g.roundRect(left, top, Math.max(h, fullW * frac), h, 11); g.fill(); }
    drawSprite(g, 'ui/timer_bar_frame', cx, cy);
  }
  // Expose live state for automated tests (dev mode only).
  if (dev.enabled) {
    window.__game = {
      session: s,
      get phase() { return phase; }, get mode() { return mode; }, get speed() { return speed; },
      get duration() { return duration; }, get gameId() { return game?.id; }, get hold() { return hold; },
      get instance() { return instance; },       // lets tests read a game's debug info (e.g. coverage)
    };
  }

  return screen;
}
