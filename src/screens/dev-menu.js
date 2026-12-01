// Dev panel (only with ?dev). A small collapsible HTML panel over the canvas.
// It's a developer tool, so it is allowed to use the DOM; microgames never do.

import { dev } from '../engine/dev.js';
import { nav } from '../engine/nav.js';
import { ALL_GAMES } from '../games/registry.js';
import { startDay, startSingle, startStyleLab } from './runner.js';
import { theme, DEFAULT_STYLE } from '../engine/theme.js';
import { goToTitle } from './title.js';
import { createPayday } from './payday.js';
import { createBadgeIn } from './badge-in.js';
import { createDaySelect } from './day-select.js';
import { mic } from '../engine/mic.js';

export function createDevMenu() {
  const el = document.createElement('details');
  el.id = 'devmenu';
  el.innerHTML = `
    <summary>DEV</summary>
    <div class="row"><select id="dv-game">${ALL_GAMES.map((g) => `<option value="${g.id}">${g.day} · ${g.title}</option>`).join('')}</select>
      <button id="dv-play">Play</button></div>
    <label><input type="checkbox" id="dv-loop" checked> loop this game</label>
    <div class="row"><button id="dv-lab">Style Lab</button><span>art</span>
      <select id="dv-art"><option value="original">original</option></select></div>
    <div class="row"><span>speed</span><input type="range" id="dv-speed" min="0.5" max="3" step="0.05" value="1">
      <b id="dv-speed-v">auto</b><button id="dv-auto">auto</button></div>
    <div class="row"><span>diff</span><input type="range" id="dv-diff" min="0" max="1" step="0.05" value="0.5">
      <b id="dv-diff-v">auto</b><button id="dv-diff-auto">auto</button></div>
    <label><input type="checkbox" id="dv-coffee"> infinite coffee</label>
    <div class="row"><select id="dv-day">${[1, 2, 3, 4, 5].map((d) => `<option value="${d}">Day ${d}</option>`).join('')}</select>
      <button id="dv-start">Start day</button></div>
    <label><input type="checkbox" id="dv-fps"> show FPS</label>
    <label><input type="checkbox" id="dv-trail"> pointer trail</label>
    <label><input type="checkbox" id="dv-badge"> skip badge-in</label>
    <div class="row"><button id="dv-mic">Test mic</button><b id="dv-mic-v">off</b></div>
    <div class="row"><button id="dv-blowlab">Blow Lab</button><span>tune blowing</span></div>
    <div class="row"><button id="dv-title">Title screen</button><button id="dv-payday">Payday</button></div>
    <div class="row"><button id="dv-badge-screen">Badge reader</button><button id="dv-days">Day select</button></div>
    <small>Keys: N next · W win · F fail</small>`;
  const style = document.createElement('style');
  style.textContent = `
    #devmenu{position:fixed;top:6px;left:6px;z-index:20;background:rgba(26,26,26,.88);color:#fff;font:13px/1.4 system-ui,sans-serif;
      padding:4px 8px;border-radius:8px;max-width:260px;touch-action:auto;user-select:none}
    #devmenu summary{cursor:pointer;font-weight:700;letter-spacing:.1em}
    #devmenu .row{display:flex;gap:6px;align-items:center;margin:4px 0}
    #devmenu label{display:block;margin:3px 0}
    #devmenu select,#devmenu button{font:inherit}
    #devmenu input[type=range]{width:90px}
    #devmenu small{opacity:.7;display:block;margin-top:4px}`;
  document.head.appendChild(style);
  document.body.appendChild(el);

  const $ = (id) => el.querySelector('#' + id);
  const blur = () => document.activeElement?.blur?.();    // so N/W/F keys keep reaching the game

  $('dv-play').onclick = () => { startSingle($('dv-game').value); blur(); };
  $('dv-loop').onchange = (e) => { dev.loopSingle = e.target.checked; blur(); };
  $('dv-speed').oninput = (e) => { dev.speedOverride = parseFloat(e.target.value); $('dv-speed-v').textContent = 'x' + dev.speedOverride.toFixed(2); };
  $('dv-speed').onchange = blur;
  $('dv-auto').onclick = () => { dev.speedOverride = null; $('dv-speed-v').textContent = 'auto'; blur(); };
  $('dv-diff').oninput = (e) => { dev.difficultyOverride = parseFloat(e.target.value); $('dv-diff-v').textContent = dev.difficultyOverride.toFixed(2); };
  $('dv-diff').onchange = blur;
  $('dv-diff-auto').onclick = () => { dev.difficultyOverride = null; $('dv-diff-v').textContent = 'auto'; blur(); };
  $('dv-coffee').onchange = (e) => { dev.infiniteCoffee = e.target.checked; blur(); };
  $('dv-start').onclick = () => { startDay(parseInt($('dv-day').value, 10)); blur(); };
  $('dv-fps').onchange = (e) => { dev.showFps = e.target.checked; blur(); };
  $('dv-trail').onchange = (e) => { dev.showTrail = e.target.checked; blur(); };
  $('dv-badge').checked = dev.skipBadge;
  $('dv-badge').onchange = (e) => { dev.skipBadge = e.target.checked; blur(); };
  // Live microphone readout for tuning (also grants the permission without going through the title).
  let listening = null, readout = 0;
  $('dv-mic').onclick = async () => {
    blur();
    if (listening) { listening.stop(); listening = null; clearInterval(readout); $('dv-mic-v').textContent = 'off'; return; }
    if (!(await mic.request())) { $('dv-mic-v').textContent = 'not available'; return; }
    listening = mic.listen();
    readout = setInterval(() => {
      const level = listening.level(), { rms, floor } = listening.raw();
      $('dv-mic-v').textContent = `${level.toFixed(2)} (${rms.toFixed(3)} / room ${floor.toFixed(3)})`;
    }, 100);
  };
  // The Blow Lab needs a fresh page (its panel and microphone start from a tap there).
  $('dv-blowlab').onclick = () => { const url = new URL(location.href); url.searchParams.set('blow', ''); location.href = url.href; };
  $('dv-title').onclick = () => { goToTitle(); blur(); };
  $('dv-payday').onclick = () => { nav.go(createPayday()); blur(); };
  $('dv-badge-screen').onclick = () => { nav.go(createBadgeIn()); blur(); };
  $('dv-days').onclick = () => { nav.go(createDaySelect()); blur(); };
  $('dv-lab').onclick = () => { startStyleLab(); blur(); };
  // Switching art style reloads the page (every picture, colour and font is loaded afresh) into the lab.
  $('dv-art').onchange = (e) => {
    const url = new URL(location.href);
    if (e.target.value === DEFAULT_STYLE) url.searchParams.delete('art'); else url.searchParams.set('art', e.target.value);
    url.searchParams.set('lab', '1');
    location.href = url.href;
  };
  // The styles on offer are listed in assets/styles/index.json.
  fetch('./assets/styles/index.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => []).then((styles) => {
    for (const name of new Set([...styles, theme.name].filter(Boolean))) $('dv-art').add(new Option(name, name));
    $('dv-art').value = theme.name || 'original';
  });
  return el;
}
