// The stream's update screen ("Updating San Francisco. Be right back": src/stream/Brb.js), put up or taken down from
// somewhere else, with no reload of the page. Put it up before something bigger than the page picks up as it walks (a
// build that reloads the scene), do the work behind it, and take it down when the walk is back: the broadcast never
// stops, so it stays one broadcast.
//
//   node scripts/stream-maintenance.mjs on                               up, with a second's fade, on every page showing the stream
//   node scripts/stream-maintenance.mjs on --headline "Rebuilding Pier 39" --detail "A new boardwalk is going in."
//                                                                        …with these words instead of the screen's own
//   node scripts/stream-maintenance.mjs on --status "Counting sea lions" --status "Rolling the fog back in"
//                                                                        …and these lines taking turns along its foot
//   node scripts/stream-maintenance.mjs off                              down again, with the same fade
//   node scripts/stream-maintenance.mjs status                           what the files say now; nothing's written
//
//   --reset          the words back to the screen's own (with on or off): without it, words given before are kept
//   --headline ""    that one back to the screen's own (and --detail "")
//   --root=<folder>  somewhere else that has a public/stream (and a dist/stream): for trying it
//
// It writes public/stream/maintenance.json and, if there's a build, dist/stream/maintenance.json: that's the one the
// stream is served from (`vite preview`), and the page reads it every couple of seconds. Each is written whole to a file
// beside it and moved into place, so the page never reads half of one. `npm run build` leaves dist's as it is
// (vite.config.js: LIVE_FILES), so a build made while the screen's up doesn't take it down.
//
// Words are checked here as the page checks them (src/stream/Maintenance.js: no address, no number but a pier's,
// nothing of indoors). A line that wouldn't be shown isn't written: this says which, and why, and changes nothing.
//
// To look at the screen without putting it up for anybody: add &brb=1 to the stream page's address.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMaintenance, shown, headlineOf, BRB_MOST, BRB_WORDS } from '../src/stream/Maintenance.js';
import { checked } from './building/safe.mjs';

const args = process.argv.slice(2);
const what = args[0];
/** Every value given for --name: `--name value` or `--name=value`. */
const given = (name) => {
  const out = [];
  args.forEach((a, i) => {
    if (a === `--${name}` && args[i + 1] !== undefined) out.push(args[i + 1]);
    else if (a.startsWith(`--${name}=`)) out.push(a.slice(name.length + 3));
  });
  return out;
};
const ROOT = path.resolve(given('root').at(-1) ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
/** The build's first: it's the one being watched. */
const DIRS = [path.join(ROOT, 'dist/stream'), path.join(ROOT, 'public/stream')].filter((d) => existsSync(d));
const file = (dir) => path.join(dir, 'maintenance.json');
const name = (dir) => path.relative(ROOT, file(dir));
const usage = (why) => {
  if (why) console.error(why);
  console.error('usage: node scripts/stream-maintenance.mjs on | off | status   [--headline "…"] [--detail "…"] [--status "…" …] [--reset] [--root=<folder>]');
  process.exit(1);
};
/** What a file says, as it is: an object, or null if there isn't one that can be read. */
const raw = (dir) => {
  try {
    const now = JSON.parse(readFileSync(file(dir), 'utf8'));
    return now && typeof now === 'object' && !Array.isArray(now) ? now : null;
  } catch {
    return null;
  }
};
/** What the screen would say for a file, in a few lines. */
const said = (now) => {
  const read = readMaintenance(now) ?? { active: false, headline: '', detail: '', status: [] };
  const head = headlineOf(read.headline || BRB_WORDS.headline);
  const own = (mine) => (mine ? '' : "  (the screen's own)");
  return [
    `update screen: ${read.active ? 'ON' : 'off'}`,
    `  headline  ${[head.top, head.big].filter(Boolean).join(' / ')}${own(read.headline)}`,
    `  detail    ${read.detail || BRB_WORDS.detail}${own(read.detail)}`,
    `  status    ${read.status.length ? read.status.map((s) => `${s}…`).join('  |  ') : `${BRB_WORDS.status.length} lines taking turns${own(false)}`}`,
  ].join('\n');
};

if (!DIRS.length) usage(`no public/stream folder in ${ROOT}`);
if (!['on', 'off', 'status'].includes(what)) usage();

if (what === 'status') {
  const each = DIRS.map((d) => [name(d), raw(d)]);
  console.log(said(each[0][1]));
  for (const [n, now] of each) console.log(`${n}: ${now ? JSON.stringify(now) : 'no file (off)'}`);
  if (each.length > 1 && JSON.stringify(each[0][1]) !== JSON.stringify(each[1][1])) console.log(`(the two differ: the stream is served from ${each[0][0]})`);
  process.exit(0);
}

// What's there now (the build's, if there's a build), and what's asked for on top of it.
const before = raw(DIRS[0]) ?? raw(DIRS.at(-1)) ?? {};
const next = args.includes('--reset') ? {} : { ...before };
const refused = [];
/** One of the words, as it'll be written: checked as the page checks it. '' takes it out. */
const word = (key, value, most) => {
  const t = String(value).replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const ok = shown(t, most);
  if (!ok) refused.push(`--${key} "${t}": ${t.length > most ? `longer than ${most} characters` : checked(t.replace(/\s*(?:…|\.{3})$/, ''), { most }).why || 'not a line that can be shown'}`);
  return ok;
};
for (const key of ['headline', 'detail']) {
  const v = given(key).at(-1);
  if (v === undefined) continue;
  const t = word(key, v, BRB_MOST[key]);
  if (t) next[key] = t;
  else delete next[key];
}
const lines = given('status');
if (lines.length) {
  const kept = [...new Set(lines.map((l) => word('status', l, BRB_MOST.status)).filter(Boolean))];
  if (kept.length > BRB_MOST.lines) refused.push(`--status: ${kept.length} lines, and the screen takes ${BRB_MOST.lines}`);
  if (kept.length) next.status = kept;
  else delete next.status;
}
if (refused.length) {
  console.error(`Not written: ${refused.length === 1 ? 'this would not be shown' : 'these would not be shown'} (the stream says nothing with an address, a number that isn't a pier's, or anything of indoors).`);
  for (const r of refused) console.error(`  ${r}`);
  process.exit(1);
}
// (`active` first, and nothing in the file that isn't one of its own four.)
const body = { active: what === 'on' };
for (const key of ['headline', 'detail', 'status']) if (next[key] !== undefined && (typeof next[key] === 'string' ? next[key].trim() : Array.isArray(next[key]) && next[key].length)) body[key] = next[key];
const text = `${JSON.stringify(body, null, 2)}\n`;
for (const d of DIRS) {
  const tmp = `${file(d)}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file(d));
}
console.log(said(body));
console.log(`written: ${DIRS.map(name).join(', ')}`);
if (DIRS.length === 1) console.log('(no build here: dist/stream is where the stream is served from)');
const leftovers = ['headline', 'detail', 'status'].filter((k) => body[k] !== undefined && !given(k).length);
if (leftovers.length) console.log(`(${leftovers.join(', ')} kept from before: --reset puts the screen's own words back)`);
