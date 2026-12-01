// The rules of a workday, in one place (CLAUDE.md §4). Pure data + small helpers; no drawing here.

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

// Story progress lasts only for one player (decided 2026-12-01, after user testing). It isn't saved, and
// going back to the title clocks the player out and starts the story over, so the next visitor
// at the installation always starts on Monday.
const story = { nextDay: 1, weekDone: false, done: new Set() };

/** The day story mode continues on. */
export const getStoryDay = () => story.nextDay;
/** True if this player finished that day. */
export const isDayDone = (day) => story.done.has(day);
export const isWeekDone = () => story.weekDone;
/** Call at 5 PM: remembers that the day was finished and moves the story on. */
export function finishedDay(day) {
  story.done.add(day);
  if (day >= 5) story.weekDone = true;
  if (day + 1 > story.nextDay) story.nextDay = Math.min(5, day + 1);
}
/** A new player: back to Monday. */
export function resetStory() {
  story.nextDay = 1; story.weekDone = false; story.done.clear();
}
