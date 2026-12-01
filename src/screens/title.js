// The home screen, in two states:
//   welcome  (not badged in yet)  one notice about the camera and microphone, one button → badge reader
//   menu     (badged in)          play the week in order, or pick a day

import { LOGICAL_W as W, LOGICAL_H as H } from '../engine/input.js';
import { drawSprite } from '../engine/sprites.js';
import { drawDisplayText, drawBodyText } from '../engine/text.js';
import { createSquash, boil } from '../engine/fx.js';
import { createButtons } from '../engine/ui.js';
import { sound } from '../engine/sound.js';
import { dev } from '../engine/dev.js';
import { nav } from '../engine/nav.js';
import { player } from '../engine/player.js';
import { askForCameraAndMic, devicesSupported } from '../engine/permissions.js';
import { DAY_NAMES, getUnlockedDay, isDayDone } from '../engine/session.js';
import { createBadgeIn } from './badge-in.js';
import { createDaySelect } from './day-select.js';
import { startDay } from './runner.js';

const MAIN_X = 390;              // the buttons sit left of the worker

export function createTitle() {
  return player.badgedIn ? createMenu() : createWelcome();
}

/** What both states share: the logo, the worker and the buttons. */
function homeScreen({ buttons, onKey, drawExtra }) {
  let t = 0;
  const squash = createSquash();
  return {
    background: '#FFC93C',
    isHome: true,                  // the corner menu has no "quit to title" here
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
  const label = devicesSupported() ? 'ALLOW AND CLOCK IN' : 'CLOCK IN';
  const buttons = createButtons([{ label, x: MAIN_X, y: 640, w: 480, h: 100, size: 42, run: clockIn }]);
  const button = buttons.items[0];
  const notice = devicesSupported()
    ? ['Your camera reads your badge card.', 'Your microphone lets you blow crumbs', 'off a keyboard on Friday.']
    : ['The camera and microphone need a', 'secure (https) address. You can', 'badge in by hand instead.'];

  return homeScreen({
    buttons,
    onKey(key) { if (key === ' ' || key === 'Enter') clockIn(); },
    drawExtra(g) {
      g.fillStyle = '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 6;
      g.beginPath(); g.roundRect(MAIN_X - 290, 374, 580, 190, 24); g.fill(); g.stroke();
      notice.forEach((line, i) => drawBodyText(g, line, MAIN_X, 420 + i * 34, { align: 'center', size: 28 }));
      drawBodyText(g, 'Nothing is recorded, saved or sent.', MAIN_X, 538, { align: 'center', size: 22, weight: 500 });
    },
  });
}

function createMenu() {
  const next = getUnlockedDay(), weekDone = isDayDone(5);
  // The week is played in order. The button says exactly where it will start.
  const day = weekDone ? 1 : next;
  const week = weekDone ? 'START A NEW WEEK' : day === 1 ? 'START THE WEEK' : `CONTINUE: ${DAY_NAMES[day - 1].toUpperCase()}`;
  const hint = weekDone ? 'Monday to Friday, all over again.'
    : day === 1 ? 'Monday to Friday, in order.' : 'Carry on where you left off.';
  const play = () => { sound.play('ui_start'); startDay(day); };
  const buttons = createButtons([
    { label: week, x: MAIN_X, y: 480, w: 520, h: 112, size: 46, run: play },
    { label: 'PICK A DAY', x: MAIN_X, y: 640, w: 340, h: 80, size: 34, quiet: true, run: () => nav.go(createDaySelect()) },
  ]);
  return homeScreen({
    buttons,
    onKey(key) { if (key === ' ' || key === 'Enter') play(); },
    drawExtra(g) { drawDisplayText(g, hint, MAIN_X, 568, { size: 28 }); },
  });
}
