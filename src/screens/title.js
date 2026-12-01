// The home screen, in two states:
//   welcome  (not badged in yet)  one CLOCK IN button → badge reader (it also asks for camera + mic)
//   menu     (badged in)          STORY MODE (the week in order) or DAY PICKER

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText } from '../engine/text.js';
import { createSquash, boil } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { sound } from '../engine/sound.js';
import { dev } from '../engine/dev.js';
import { nav } from '../engine/nav.js';
import { player } from '../engine/player.js';
import { askForCameraAndMic } from '../engine/permissions.js';
import { DAY_NAMES, getStoryDay, isWeekDone } from '../engine/session.js';
import { createBadgeIn } from './badge-in.js';
import { createDaySelect } from './day-select.js';
import { startDay } from './runner.js';

const MAIN_X = 390;              // the buttons sit left of the worker

export function createTitle() {
  return player.badgedIn ? createMenu() : createWelcome();
}

/** Every TITLE / QUIT TO TITLE button: the player clocks out, so the next one badges in and starts on Monday. */
export function goToTitle() {
  player.clockOut();
  nav.go(createTitle());
}

/** What both states share: the logo, the worker and the buttons. */
function homeScreen({ buttons, onKey, drawExtra }) {
  let t = 0;
  const squash = createSquash();
  return {
    background: '#FFC93C',
    isHome: true,                  // the corner menu has no "quit to title" here
    music: true,
    onDown(p) { if (!buttons.down(p)) squash.hit(0.6); },
    onUp(p) { buttons.up(p); },
    onKey,
    update(dt) { t += dt; squash.update(dt); buttons.update(dt); },
    draw(g) {
      g.fillStyle = this.background; g.fillRect(0, 0, W, H);
      const bob = Math.sin(t * 2) * 6, logo = boil(t, 1), me = boil(t, 2);
      drawSprite(g, 'ui/title_logo', W / 2 + logo.dx, 215 + bob + logo.dy, { scaleX: squash.sx, scaleY: squash.sy, rot: Math.sin(t * 1.3) * 0.02 + logo.rot });
      drawSprite(g, 'ui/worker_idle', 850 + me.dx, 740, { scaleX: squash.sx, scaleY: squash.sy, rot: me.rot });
      drawExtra(g);
      buttons.draw(g);
    },
  };
}

function createWelcome() {
  let waiting = false, done = false;
  const toBadge = () => {
    if (done) return;
    done = true;
    // Dev mode can jump straight past the badge reader.
    if (dev.enabled && dev.skipBadge) { player.badgeIn(); nav.go(createTitle()); } else nav.go(createBadgeIn());
  };
  async function clockIn() {
    // A second press never leaves anyone stuck behind an unanswered browser prompt.
    if (waiting) { toBadge(); return; }
    waiting = true;
    button.label = 'ONE MOMENT…';
    sound.play('ui_start');
    await askForCameraAndMic();
    toBadge();
  }
  // No notice (decided 2026-12-01): it's an installation, so the browser's own consent prompt is enough.
  // The button lines up with the worker's torso (the vest), not with the menu's buttons.
  const buttons = createButtons([{ label: 'CLOCK IN', x: MAIN_X, y: 565, w: 520, h: 112, size: 46, run: clockIn }]);
  const button = buttons.items[0];

  return homeScreen({
    buttons,
    onKey(key) { if (key === ' ' || key === 'Enter') clockIn(); },
    drawExtra() {},
  });
}

function createMenu() {
  const next = getStoryDay(), weekDone = isWeekDone();
  // Story mode plays the week in order. The line above it says where it will start. STORY MODE lines up with
  // the worker's torso, like CLOCK IN on the screen before, so the main button doesn't jump; the line goes above
  // it because below there's only room for DAY PICKER.
  const day = weekDone ? 1 : next;
  const hint = weekDone ? 'Week complete. Start again on Monday.'
    : day === 1 ? 'Monday to Friday, in order.' : `Continue on ${DAY_NAMES[day - 1]}.`;
  const play = () => { sound.play('ui_start'); startDay(day); };
  const buttons = createButtons([
    { label: 'STORY MODE', x: MAIN_X, y: 565, w: 520, h: 112, size: 46, run: play },
    { label: 'DAY PICKER', x: MAIN_X, y: 682, w: 340, h: 80, size: 34, quiet: true, run: () => nav.go(createDaySelect()) },
  ]);
  return homeScreen({
    buttons,
    onKey(key) { if (key === ' ' || key === 'Enter') play(); },
    drawExtra(g) { drawDisplayText(g, hint, MAIN_X, 482, { size: 28 }); },
  });
}
