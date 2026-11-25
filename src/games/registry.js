// Every microgame is registered here. Add new games to ALL_GAMES.
// `devOnly: true` games never appear in a real workday (only in the dev menu).
// `placeholder: true` games stand in for days that have no real games yet.

import wipeMonitor from './wipe-monitor.js';
import todoList from './todo-list.js';
import tidyPens from './tidy-pens.js';
import inboxZero from './inbox-zero.js';
import coffeePour from './coffee-pour.js';
import sendEmail from './send-email.js';
import stickyPeel from './sticky-peel.js';
import highlighter from './highlighter.js';
import signature from './signature.js';
import tapeDispenser from './tape-dispenser.js';
import calendarTetris from './calendar-tetris.js';
import cableUntangle from './cable-untangle.js';
import boxArrow from './box-arrow.js';
import paperToss from './paper-toss.js';
import paperShredder from './paper-shredder.js';
import elevatorClose from './elevator-close.js';
import lastPizza from './last-pizza.js';
import fakeBusy from './fake-busy.js';
import sendHeart from './send-heart.js';
import endCall from './end-call.js';
import swipeCard from './swipe-card.js';
import revivePen from './revive-pen.js';
import dustKeyboard from './dust-keyboard.js';
import printerJam from './printer-jam.js';
import turnClock from './turn-clock.js';
import testTap from './test-tap.js';

export const ALL_GAMES = [
  wipeMonitor, todoList, tidyPens, inboxZero, coffeePour,          // Monday
  sendEmail, stickyPeel, highlighter, signature, tapeDispenser,    // Tuesday
  calendarTetris, cableUntangle, boxArrow, paperToss, paperShredder,   // Wednesday
  elevatorClose, lastPizza, fakeBusy, sendHeart, endCall,          // Thursday
  swipeCard, revivePen, dustKeyboard, printerJam, turnClock,       // Friday
  testTap,
];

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
