// Makes the Home Screen icons from the logo: just the ON switch, on the title screen's yellow.
// Usage:  node tools/make-icons.mjs
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const root = fileURLToPath(new URL('..', import.meta.url));
const logo = fs.readFileSync(path.join(root, 'assets/sprites/ui/title_logo.svg'), 'utf8')
  // Take out "ICE": every shape that starts right of the switch (x of 372 or more).
  .replace(/<polygon points="(37[2-9]|3[89]\d|[4-7]\d\d)[.,][^>]*\/>/g, '')
  .replace(/<rect x="(37[2-9]|3[89]\d|[4-7]\d\d)"[^>]*\/>/g, '');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
fs.mkdirSync(path.join(root, 'assets/icons'), { recursive: true });

for (const size of [180, 192, 512]) {
  // A square window onto the switch. No transparency: iPad icons need a solid background.
  const svg = logo.replace('width="700" height="260" viewBox="0 0 700 260"', `width="${size}" height="${size}" viewBox="12 -60 398 398"`);
  const page = path.join(tmp, `${size}.html`);
  fs.writeFileSync(page, `<canvas id="c" width="${size}" height="${size}"></canvas><pre id="o"></pre><script>
const i = new Image(); i.onload = () => { const g = c.getContext('2d'); g.fillStyle = '#FFD810'; g.fillRect(0, 0, ${size}, ${size});
g.drawImage(i, 0, 0, ${size}, ${size}); o.textContent = 'PNG:' + c.toDataURL('image/png') + ':END'; };
i.src = 'data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}';</script>`);
  const dom = execFileSync(EDGE, ['--headless=new', `--user-data-dir=${tmp}/profile`, '--virtual-time-budget=5000', '--dump-dom', pathToFileURL(page).href],
    { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  const found = dom.match(/PNG:data:image\/png;base64,([^:]+):END/);
  if (!found) throw new Error('icon failed: ' + size);
  fs.writeFileSync(path.join(root, `assets/icons/icon-${size}.png`), Buffer.from(found[1], 'base64'));
  console.log('wrote', `assets/icons/icon-${size}.png`);
}
