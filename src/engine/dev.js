// Shared dev-mode flags. ?dev turns on the dev menu; ?dev=style opens the style sheet instead.
// ?dev&lab starts the Style Lab straight away. ?dev&blow opens the Blow Lab (microphone tuning, screens/blow-lab.js). Extra test-only URL params: ?ts=4 (run the game 4× faster), ?seed=123 (replay a day).

import { loadValue, saveValue } from './storage.js';

const params = new URLSearchParams(location.search);
const on = params.has('dev') && params.get('dev') !== 'style';

export const dev = {
  enabled: on,
  styleSheet: params.get('dev') === 'style',
  styleLab: on && params.has('lab'),
  blowLab: on && params.has('blow'),
  speedOverride: null,          // null = use the day's speed formula
  difficultyOverride: null,     // null = 0.5 in single-game mode, the day's formula in a real day
  infiniteCoffee: false,
  showFps: false,
  showTrail: false,
  loopSingle: true,
  timeScale: on ? parseFloat(params.get('ts')) || 1 : 1,
  seed: params.has('seed') ? parseInt(params.get('seed'), 10) : null,
  fps: 60,
  get skipBadge() { return loadValue('devSkipBadge', false); },
  set skipBadge(v) { saveValue('devSkipBadge', !!v); },
};
