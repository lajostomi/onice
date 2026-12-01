// BLOW LAB (dev tool, ?dev&blow): Dust the Keyboard on a loop, with a big touch panel for tuning the
// microphone on the iPad itself. It shows what the microphone hears and lets every setting be changed
// while playing. The values are saved on this device (Safari and the Home Screen app keep separate copies),
// and the panel shows them as one line to send back, so they can become the defaults in engine/mic.js.
// It's a developer tool, so it is allowed to use the DOM; microgames never do.

import { mic, micTuning, saveMicTuning, resetMicTuning, MIC_DEFAULTS } from '../engine/mic.js';
import { sound } from '../engine/sound.js';
import { dev } from '../engine/dev.js';
import { startSingle } from './runner.js';

const GAME = 'dust-keyboard';
const FILTERS = [0, 300, 500, 1000, 2000, 4000, 8000];          // Hz, 0 = off
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const fmt = (v) => (v >= 0.1 ? v.toFixed(2) : v >= 0.01 ? v.toFixed(3) : v.toFixed(4));
const round = (v) => Number(v.toPrecision(2));                   // keeps the "send this" line short

// Each row: what it is, how to show it, and what − and + do.
const ROWS = [
  { key: 'full', label: 'Full blow at', hint: 'smaller = more sensitive',
    show: fmt, step: (v, d) => clamp(round(d > 0 ? v * 1.5 : v / 1.5), 0.0003, 0.3) },
  { key: 'margin', label: 'Ignore below', hint: 'smaller = more sensitive',
    show: fmt, step: (v, d) => clamp(round(d > 0 ? v * 1.5 : v / 1.5), 0.00005, 0.05) },
  { key: 'room', label: 'Room ×', hint: 'smaller = more sensitive',
    show: (v) => v.toFixed(2), step: (v, d) => clamp(Math.round((v + d * 0.05) * 100) / 100, 1, 3) },
  { key: 'min', label: 'Counts from', hint: 'level 0–1, red mark; smaller = more sensitive',
    show: (v) => v.toFixed(2), step: (v, d) => clamp(Math.round((v + d * 0.02) * 100) / 100, 0, 0.9) },
  { key: 'lowpass', label: 'Filter', hint: 'Hz kept; off = everything',
    show: (v) => (v ? v + ' Hz' : 'off'), step: (v, d) => FILTERS[clamp(FILTERS.indexOf(v) + d, 0, FILTERS.length - 1)] ?? 2000 },
];
// The browser's clean-up filters: changing one reopens the microphone, so the round restarts.
const SWITCHES = [['autoGain', 'Auto gain'], ['noiseSuppression', 'Noise suppression'], ['echoCancellation', 'Echo cancellation']];

export function createBlowLab() {
  const el = document.createElement('div');
  el.id = 'blowlab';
  el.innerHTML = `
    <div class="bl-head"><b>BLOW LAB</b><button data-act="hide">hide</button></div>
    <div class="bl-body">
      <button class="bl-start" data-act="start">TAP TO START</button>
      <div class="bl-meter"><div class="bl-fill"></div><div class="bl-peak"></div><div class="bl-min"></div></div>
      <div class="bl-read">mic: not started</div>
      ${ROWS.map((r) => `<div class="bl-row"><span>${r.label}<small>${r.hint}</small></span>
        <button data-dec="${r.key}">−</button><b data-val="${r.key}"></b><button data-inc="${r.key}">+</button></div>`).join('')}
      ${SWITCHES.map(([k, label]) => `<label class="bl-sw"><input type="checkbox" data-sw="${k}"> ${label}</label>`).join('')}
      <div class="bl-row"><button data-act="restart">Restart round</button><button data-act="reset">Defaults</button></div>
      <div class="bl-line"></div>
    </div>`;
  const style = document.createElement('style');
  style.textContent = `
    #blowlab{position:fixed;right:8px;top:8px;z-index:30;width:330px;max-height:calc(100vh - 16px);overflow:auto;
      background:rgba(26,26,26,.9);color:#fff;font:15px/1.3 system-ui,sans-serif;border-radius:12px;padding:8px 10px;
      touch-action:manipulation;user-select:none;-webkit-user-select:none}
    #blowlab.hidden .bl-body{display:none}
    #blowlab button{font:inherit;min-height:44px;min-width:44px;border-radius:10px;border:0;background:#FFC93C;color:#1A1A1A;font-weight:700}
    #blowlab .bl-head{display:flex;justify-content:space-between;align-items:center}
    #blowlab .bl-start{width:100%;margin:6px 0;background:#3DDC97;font-size:20px}
    #blowlab .bl-meter{position:relative;height:28px;background:#444;border-radius:8px;margin:8px 0 4px;overflow:hidden}
    #blowlab .bl-fill{position:absolute;top:0;bottom:0;left:0;width:0;background:#5CCBFF}
    #blowlab .bl-peak{position:absolute;top:0;bottom:0;width:3px;background:#fff}
    #blowlab .bl-min{position:absolute;top:0;bottom:0;width:3px;background:#FF4B3E}
    #blowlab .bl-read{font:13px/1.35 ui-monospace,monospace;white-space:pre;margin-bottom:6px}
    #blowlab .bl-row{display:flex;align-items:center;gap:6px;margin:5px 0}
    #blowlab .bl-row span{flex:1}
    #blowlab .bl-row small{display:block;opacity:.6;font-size:11px}
    #blowlab .bl-row b{min-width:70px;text-align:center}
    #blowlab .bl-sw{display:flex;align-items:center;gap:8px;min-height:36px}
    #blowlab .bl-sw input{width:22px;height:22px}
    #blowlab .bl-line{font:12px/1.35 ui-monospace,monospace;background:#333;padding:6px;border-radius:6px;margin-top:6px;
      user-select:text;-webkit-user-select:text;word-break:break-all}`;
  document.head.appendChild(style);
  document.body.appendChild(el);

  const q = (sel) => el.querySelector(sel);
  const instance = () => (window.__game?.gameId === GAME ? window.__game.instance : null);
  let started = false, peak = 0, peakAt = 0;

  function refresh() {
    for (const r of ROWS) q(`[data-val="${r.key}"]`).textContent = r.show(micTuning[r.key]);
    for (const [k] of SWITCHES) q(`[data-sw="${k}"]`).checked = !!micTuning[k];
    // One line to send back: only what differs from the defaults.
    const changed = Object.keys(MIC_DEFAULTS).filter((k) => micTuning[k] !== MIC_DEFAULTS[k]).map((k) => `${k} ${micTuning[k]}`);
    q('.bl-line').textContent = 'Send this: ' + (changed.length ? changed.join(', ') : 'defaults');
  }
  const change = (fn) => { fn(); saveMicTuning(); refresh(); };
  const restart = () => startSingle(GAME);

  async function start() {
    sound.unlock();
    q('.bl-start').textContent = 'ASKING FOR THE MICROPHONE…';
    const ok = await mic.request();
    q('.bl-start').style.display = 'none';
    if (!ok) { q('.bl-read').textContent = 'microphone not allowed or not available'; return; }
    started = true; dev.loopSingle = true;
    restart();
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const { act, dec, inc } = b.dataset;
    if (act === 'hide') { el.classList.toggle('hidden'); b.textContent = el.classList.contains('hidden') ? 'show' : 'hide'; }
    else if (act === 'start') start();
    else if (act === 'restart') { if (started) restart(); }
    else if (act === 'reset') { resetMicTuning(); refresh(); if (started) restart(); }
    else if (dec || inc) {
      const key = dec || inc, row = ROWS.find((r) => r.key === key);
      change(() => { micTuning[key] = row.step(micTuning[key], inc ? 1 : -1); });
    }
  });
  el.addEventListener('change', (e) => {
    const k = e.target.dataset.sw; if (!k) return;
    change(() => { micTuning[k] = e.target.checked; });
    if (started) restart();                       // the microphone has to reopen with the new filters
  });

  setInterval(() => {
    if (!started) return;
    const r = instance()?.micReadout;
    if (!r || !r.live) { q('.bl-read').textContent = r ? 'microphone opening…' : 'between rounds…'; return; }
    const now = performance.now();
    if (r.level >= peak || now - peakAt > 2000) { peak = r.level; peakAt = now; }
    q('.bl-fill').style.width = r.level * 100 + '%';
    q('.bl-fill').style.background = r.level > r.min ? '#3DDC97' : '#5CCBFF';   // green = counts as blowing
    q('.bl-peak').style.left = `calc(${peak * 100}% - 2px)`;
    q('.bl-min').style.left = `calc(${r.min * 100}% - 2px)`;
    q('.bl-read').textContent =
      `level  ${r.level.toFixed(2)}   peak ${peak.toFixed(2)}\n` +
      `raw    ${fmt(r.rawRms)}  (before filter)\n` +
      `heard  ${fmt(r.rms)}  (after filter)\n` +
      `room   ${fmt(r.floor)}`;
  }, 80);

  refresh();
  return el;
}
