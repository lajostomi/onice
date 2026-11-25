// Every microgame is registered here. Add new games to ALL_GAMES.
// `devOnly: true` games never appear in a real workday (only in the dev menu).
// `placeholder: true` games stand in for days that have no real games yet.

import wipeMonitor from './wipe-monitor.js';
import todoList from './todo-list.js';
import tidyPens from './tidy-pens.js';
import inboxZero from './inbox-zero.js';
import coffeePour from './coffee-pour.js';
import testTap from './test-tap.js';

export const ALL_GAMES = [wipeMonitor, todoList, tidyPens, inboxZero, coffeePour, testTap];

export const getGame = (id) => ALL_GAMES.find((g) => g.id === id);

/** The games used in a day's rotation. */
export function gamesForDay(day) {
  const real = ALL_GAMES.filter((g) => g.day === day && !g.devOnly && !g.placeholder);
  return real.length ? real : ALL_GAMES.filter((g) => g.placeholder);
}

/** Every sprite the given games need (so the runner can preload them). */
export function spritesFor(games) {
  return [...new Set(games.flatMap((g) => g.sprites || []))];
}
