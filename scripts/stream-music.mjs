// The stream's music, from somewhere else: turns it off or on, or down for the microphone, with no reload of the page.
// It writes public/stream/control.json (and dist/stream/control.json, if there's a build: that's the one `vite
// preview` serves), which the stream page reads every few seconds (src/stream/Music.js).
//
//   node scripts/stream-music.mjs mute | unmute        the music off, or on again
//   node scripts/stream-music.mjs mic on | mic off     the host's microphone is live (the music's turned down), or isn't
//   node scripts/stream-music.mjs volume 0.25          how loud (0 to 1; 0.3 if it's never been said)
//   node scripts/stream-music.mjs status               what the file says now
//   node scripts/stream-music.mjs clear                the file gone: the page's own defaults
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = [path.join(ROOT, 'public/stream'), path.join(ROOT, 'dist/stream')].filter((d) => existsSync(d));
const file = (dir) => path.join(dir, 'control.json');
const read = () => {
  try {
    const now = JSON.parse(readFileSync(file(DIRS[0]), 'utf8'));
    return now && typeof now === 'object' && !Array.isArray(now) ? now : {};
  } catch {
    return {};
  }
};
const [what, value] = process.argv.slice(2);
const now = read();
const usage = () => {
  console.error('usage: node scripts/stream-music.mjs mute | unmute | mic on|off | volume 0..1 | status | clear');
  process.exit(1);
};
if (!DIRS.length) {
  console.error('no public/stream folder here');
  process.exit(1);
}
if (what === 'status') {
  console.log(JSON.stringify({ music: true, mic: false, volume: 0.3, ...now }));
  process.exit(0);
}
if (what === 'clear') {
  for (const d of DIRS) rmSync(file(d), { force: true });
  console.log('cleared');
  process.exit(0);
}
if (what === 'mute') now.music = false;
else if (what === 'unmute') now.music = true;
else if (what === 'mic' && (value === 'on' || value === 'off')) now.mic = value === 'on';
else if (what === 'volume' && value !== undefined && Number(value) >= 0 && Number(value) <= 1) now.volume = Number(value);
else usage();
now.updated = new Date().toISOString();
for (const d of DIRS) {
  mkdirSync(d, { recursive: true });
  const tmp = `${file(d)}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(now, null, 2)}\n`);
  renameSync(tmp, file(d));
}
console.log(JSON.stringify(now));
