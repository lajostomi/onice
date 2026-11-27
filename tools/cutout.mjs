// Runs tools/cutout.html in headless Edge and saves its sprites into assets/styles/pixel/.
// Usage (game server running: python serve.py):  node tools/cutout.mjs [name,name]
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = 'http://localhost:8000/tools/cutout.html' + (process.argv[2] ? `?only=${process.argv[2]}` : '');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cutout-'));
const dom = execFileSync(EDGE, ['--headless=new', `--user-data-dir=${profile}`, '--virtual-time-budget=60000', '--dump-dom', url],
  { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const found = dom.match(/JSON:(\{.*\}):END/s);
if (!found) throw new Error('No result. Is the server running, and are the photos in art-source/?');

const { sprites, missing } = JSON.parse(found[1]);
if (missing.length) console.log('not in art-source/ yet:', missing.join(', '));
for (const [name, data] of Object.entries(sprites)) {
  const file = new URL(`../assets/styles/pixel/${name}.png`, import.meta.url);
  fs.mkdirSync(new URL('.', file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  console.log('wrote', name);
}
