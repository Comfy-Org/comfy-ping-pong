#!/usr/bin/env node
/**
 * Keeps two things on the stream up to date by themselves, from what Codex is doing:
 *
 *   "Building now"       the place Codex is building at, written into dist/stream/sidebar.json
 *                        ("Pier 9 Embarcadero entrance", "Ferry Building west facade"), with a line
 *                        under it ("Codex is building this right now"). Only "label" and "status"
 *                        inside "building" are changed: the support card, the notice and
 *                        everything else in the file are left exactly as they were.
 *   "Recently changed"   the feed and its before-and-after pictures, made again from Codex's
 *                        newest commits (scripts/stream-feed.mjs) and put into public/stream and
 *                        dist/stream.
 *
 *   node scripts/stream-building-status.mjs            # runs for good (launchd keeps it: scripts/stream-stack.sh)
 *   node scripts/stream-building-status.mjs --once     # once, and says what it did
 *   node scripts/stream-building-status.mjs --once --dry-run     # … and writes nothing
 *   node scripts/stream-building-status.mjs --health   # is the one that's running keeping up? (exit 0 if so)
 *
 *   --every=45         seconds between looks at what Codex is doing
 *   --feed-every=600   seconds between makings of the feed (it's also made two minutes after a new commit)
 *   --sidebar=…        the settings file (dist/stream/sidebar.json)
 *   --feed-to=a,b      where the feed is put (public/stream,dist/stream)
 *   --repo= --branch= --codex= --sessions= --tmux=     where Codex is (scripts/building/codex.mjs has the usual places)
 *   --galleries= --queue= --count=                     passed on to scripts/stream-feed.mjs
 *   --state=…          where it keeps its own notes (var/building)
 *   --no-feed --no-model --no-tmux
 *
 * What it reads of Codex's, and changes none of: the end of its session file (is it working, and
 * what does it say it's working on), the git log of its branch, and whether its terminal is busy.
 *
 * WHAT IT NEVER DOES is put anything Codex wrote on the stream. What Codex wrote is read for the
 * names of public places, and the line is made of those names as this repo writes them
 * (scripts/building/places.mjs). A line of Codex's with an address in it, or anything of upstairs,
 * isn't read at all. And what comes of it is checked twice before it's written, by two sets of
 * rules written apart (scripts/building/safe.mjs: the stream's own, then a strict list), and a third
 * time by the local model if it's answering. Whatever fails is replaced with "Embarcadero
 * waterfront details". So the stream never says "201 Spear", or any door's number, or anything
 * about the office: not the floor, not the elevator, not a desk.
 *
 * To say by hand what's building, put "auto": false in "building" (this leaves it alone), or give
 * it a "title" (the page shows that first: src/stream/Sidebar.js).
 *
 * What it last did is in var/building/status.json (no word of Codex's in it).
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODEX, home, commits, session, terminal } from './building/codex.mjs';
import { decide, settle } from './building/status.mjs';
import { write, read } from './building/sidebar.mjs';
import { refresh } from './building/feed.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);
const seconds = (name, fallback, least) => Math.max(least, Number(arg(name, fallback)) || fallback);

const ONCE = has('once');
const DRY = has('dry-run');
const EVERY = seconds('every', 45, 5);
const FEED_EVERY = seconds('feed-every', 600, 30);
/** A new commit's pictures are saved a moment after it: the feed is made this long after one is seen (s). */
const FEED_AFTER = 120;
const SIDEBAR = path.resolve(home(arg('sidebar', path.join(ROOT, 'dist/stream/sidebar.json'))));
const FEED_TO = arg('feed-to', `${path.join(ROOT, 'public/stream')},${path.join(ROOT, 'dist/stream')}`).split(',').filter(Boolean).map((d) => path.resolve(home(d)));
const STATE = path.resolve(home(arg('state', path.join(ROOT, 'var/building'))));
const HEALTH = path.join(STATE, 'status.json');
const where = { repo: arg('repo', CODEX.repo), branch: arg('branch', CODEX.branch), dir: arg('codex', CODEX.dir), sessions: arg('sessions', CODEX.sessions), tmux: has('no-tmux') ? '' : arg('tmux', CODEX.tmux) };

const stamp = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const say = (line) => console.log(`${stamp()} ${line}`);

// ------------------------------------------------------------------ --health

if (has('health')) {
  let h = null;
  try {
    h = JSON.parse(await fs.readFile(HEALTH, 'utf8'));
  } catch {}
  const age = h ? (Date.now() - Date.parse(h.updated)) / 1000 : Infinity;
  const fresh = age < Math.max(180, 4 * (h?.every ?? EVERY));
  if (!h) console.log('no report yet (var/building/status.json)');
  else console.log(`${fresh ? 'keeping up' : 'NOT keeping up'}: "${h.label}" · ${h.status} (${h.mode}; looked ${Math.round(age)} s ago; sidebar ${h.wrote}; model ${h.model}; feed ${h.feed ? `${h.feed.ok ? `${h.feed.entries} builds, newest ${h.feed.newest}` : `not made: ${h.feed.why}`}` : 'not made yet'})`);
  process.exit(fresh ? 0 : 1);
}

// ------------------------------------------------------------------ the model, if it's there

let jev = null;
let modelSaid = 'off';
let modelAt = -Infinity;
const verdicts = new Map();
/** The model's decide, or null if it isn't answering (asked again a minute later). What it's said of a line is kept: it isn't asked twice. */
async function model() {
  if (has('no-model')) return null;
  if (Date.now() - modelAt > 60e3) {
    modelAt = Date.now();
    try {
      jev ??= await import('../server/chat/jev.mjs');
      modelSaid = (await jev.health()).ok ? 'answering' : 'not answering';
    } catch {
      modelSaid = 'not answering';
    }
  }
  if (modelSaid !== 'answering') return null;
  return async (state, questions) => {
    const key = JSON.stringify(state);
    if (!verdicts.has(key)) {
      if (verdicts.size > 500) verdicts.clear();
      verdicts.set(key, await jev.decide(state, questions));
    }
    return verdicts.get(key);
  };
}

// ------------------------------------------------------------------ what's building

const report = { updated: '', pid: process.pid, every: EVERY, sidebar: SIDEBAR, label: '', status: '', mode: '', why: '', wrote: '', model: 'off', sources: {}, feed: null };
let pending = { key: '', n: 0 };
let lastSaid = '';
let newest = '';
let feedDue = 0;

async function look() {
  const now = Date.now();
  const [sess, log, term] = await Promise.all([
    session({ sessions: where.sessions, roots: [where.dir, where.repo], now }).catch(() => null),
    commits({ repo: where.repo, branch: where.branch }).catch(() => []),
    where.tmux ? terminal({ tmux: where.tmux }).catch(() => '') : '',
  ]);
  // (A commit that's new since the last look: the feed is made again shortly.)
  if (log[0] && log[0].id !== newest) {
    if (newest) feedDue = Math.min(feedDue || Infinity, now + FEED_AFTER * 1000);
    newest = log[0].id;
  }
  const want = decide({ session: sess, commits: log, terminal: term, now });
  const ask = await model();
  const final = await settle(want, ask);
  const was = await read(SIDEBAR);
  // Not written the first time it's seen: Codex names a few places in passing, and the panel isn't to flicker between them.
  // (But at once if what's there now is nothing this would have written, or this is the only look there'll be.)
  const key = `${final.label}\n${final.status}`;
  pending = pending.key === key ? { key, n: pending.n + 1 } : { key, n: 1 };
  const settled = ONCE || pending.n >= 2 || !was || was.label === '' || lastSaid === '';
  let wrote = 'waiting to be sure';
  if (DRY) wrote = 'dry run';
  else if (settled) wrote = await write(SIDEBAR, { label: final.label, status: final.status }).catch((e) => `failed (${e?.code ?? e?.message ?? e})`);
  Object.assign(report, { updated: stamp(), label: final.label, status: final.status, mode: want.mode, why: final.why || want.why, wrote, model: modelSaid, sources: { session: sess ? (sess.active ? 'a turn under way' : 'between turns') : 'none found', commits: log.length, terminal: term || (where.tmux ? 'unknown' : 'not asked') } });
  const line = `building: "${final.label}" · ${final.status} [${want.mode}; ${final.why || want.why}] → ${wrote}`;
  if (line !== lastSaid || ONCE) say(line);
  lastSaid = line;
  return final;
}

// ------------------------------------------------------------------ what's recently changed

async function feed() {
  if (has('no-feed')) return null;
  const made = await refresh({
    script: path.join(ROOT, 'scripts/stream-feed.mjs'),
    staged: path.join(STATE, 'feed'),
    to: DRY ? [] : FEED_TO,
    args: [`--repo=${home(where.repo)}`, `--branch=${where.branch}`, `--codex=${home(where.dir)}`, ...['galleries', 'queue', 'count'].filter((n) => arg(n, '')).map((n) => `--${n}=${arg(n, '')}`)],
    ask: await model(),
  }).catch((e) => ({ ok: false, why: `failed (${e?.code ?? e?.message ?? e})` }));
  report.feed = { at: stamp(), ok: made.ok, entries: made.entries ?? 0, newest: made.newest ?? '', head: made.head ?? '', ids: made.ids ?? [], left: (made.left ?? []).length, why: made.why ?? '' };
  if (!made.ok) say(`feed: not changed (${made.why})`);
  else if (made.changed || ONCE) say(`feed: ${made.entries} builds, newest ${made.newest} (branch head ${made.head}); ${(made.left ?? []).length} left out by the last check; ${made.changed ? `put into ${made.to.map((d) => path.relative(ROOT, d)).join(' and ')}` : 'already what the stream has'}`);
  return made;
}

async function keep() {
  if (DRY) return;
  await fs.mkdir(STATE, { recursive: true });
  const tmp = `${HEALTH}.${process.pid}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(report, null, 2)}\n`);
  await fs.rename(tmp, HEALTH);
}

// ------------------------------------------------------------------ go

if (ONCE) {
  await feed();
  await look();
  await keep();
  process.exit(0);
}

say(`building status: looking every ${EVERY} s, the feed every ${FEED_EVERY} s; writing "building" in ${path.relative(ROOT, SIDEBAR)}${has('no-feed') ? '' : ` and the feed into ${FEED_TO.map((d) => path.relative(ROOT, d)).join(', ')}`}`);
let stopping = false;
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => ((stopping = true), say('stopping'), setTimeout(() => process.exit(0), 200)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
while (!stopping) {
  try {
    if (Date.now() >= feedDue) {
      feedDue = Date.now() + FEED_EVERY * 1000;
      await feed();
    }
    await look();
    await keep();
  } catch (e) {
    say(`a look failed: ${e?.code ?? e?.message ?? e}`);
  }
  await sleep(EVERY * 1000);
}
