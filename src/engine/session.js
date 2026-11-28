// The rules of a workday, in one place (CLAUDE.md §4). Pure data + small helpers; no drawing here.

import { loadValue, saveValue } from './storage.js';
import { createRng } from './rng.js';

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const DAY_BASE_SPEED = [1.0, 1.15, 1.3, 1.45, 1.6];
export const GAMES_PER_DAY = 15;
export const MINUTES_PER_GAME = 32;           // 15 × 32 min = 8 h
export const DAY_START = 9 * 60;              // 9:00
export const LUNCH_AT = 12 * 60 + 30;         // first game that crosses 12:30 triggers lunch
export const MAX_COFFEE = 3;

/** 0 at the first game of the day, 1 at the last. */
export const progressFor = (gameIndex) => gameIndex / (GAMES_PER_DAY - 1);
export const speedFor = (day, gameIndex) => DAY_BASE_SPEED[day - 1] + 0.6 * progressFor(gameIndex);
export const difficultyFor = progressFor;

/** 540 → "9:00 AM" */
export function clockLabel(minutes) {
  const m = Math.floor(minutes);
  const h24 = Math.floor(m / 60);
  const h = h24 % 12 || 12;
  return `${h}:${String(m % 60).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
}

/**
 * 3 shuffled passes through the day's games, never the same game twice in a row.
 * (If a day has only one game, repeats are unavoidable and allowed.)
 * `finaleId`: that game is moved to the very end of the day.
 */
export function buildQueue(ids, rng, finaleId = null) {
  const passes = Math.ceil(GAMES_PER_DAY / ids.length);   // 5 games → 3 passes
  const queue = [];
  for (let p = 0; p < passes; p++) {
    const pass = rng.shuffle(ids);
    // Fix the seam: if this pass starts with what the last pass ended with, swap in another game.
    if (ids.length > 1 && queue.length && pass[0] === queue[queue.length - 1]) {
      [pass[0], pass[1]] = [pass[1], pass[0]];
    }
    if (finaleId && p === passes - 1) {
      const at = pass.indexOf(finaleId), end = pass.length - 1;
      [pass[at], pass[end]] = [pass[end], pass[at]];
      // The swap can recreate a repeat at the seam; the first two games are free to trade places.
      if (pass.length > 2 && queue.length && pass[0] === queue[queue.length - 1]) [pass[0], pass[1]] = [pass[1], pass[0]];
    }
    queue.push(...pass);
  }
  return queue.slice(0, GAMES_PER_DAY);
}

/** A fresh run of one day. */
export function createSession({ day, ids, seed, finaleId = null }) {
  const rng = createRng(seed);
  return {
    day,
    seed,
    queue: buildQueue(ids, rng, finaleId),
    gameIndex: 0,
    clock: DAY_START,
    coffees: MAX_COFFEE,
    lunchDone: false,
    lastResult: null,        // 'win' | 'fail'
    message: '',
    stats: { wins: 0, fails: 0 },
  };
}

export const getUnlockedDay = () => loadValue('unlockedDay', 1);
export const isDayDone = (day) => day < getUnlockedDay() || (day === 5 && loadValue('weekDone', false));
/** Call at 5 PM: remembers that the day was finished and opens the next one. */
export function finishedDay(day) {
  if (day >= 5) saveValue('weekDone', true);
  unlockDay(day + 1);
}
export function unlockDay(day) {
  if (day > getUnlockedDay()) saveValue('unlockedDay', Math.min(5, day));
}
