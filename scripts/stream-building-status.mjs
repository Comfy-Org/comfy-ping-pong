#!/usr/bin/env node
/**
 * Keeps "Building now", "Building next" (queue), and "Recently changed" up to date on the stream
 * from what Codex is doing. City-aware for both San Francisco ('sf') and Norfolk ('norfolk').
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODEX, home, commits, session, terminal } from './building/codex.mjs';
import { decide, settle } from './building/status.mjs';
import { normalizeCity } from './building/places.mjs';
import { write, read, readQueue } from './building/sidebar.mjs';
import { refresh } from './building/feed.mjs';
import { ensureQueue } from './stream-next-queue.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);
const seconds = (name, fallback, least) => Math.max(least, Number(arg(name, fallback)) || fallback);

const CITY = normalizeCity(arg('city', process.env.STREAM_CITY ?? 'sf'));
const ONCE = has('once');
const DRY = has('dry-run');
const EVERY = seconds('every', 45, 5);
const FEED_EVERY = seconds('feed-every', 600, 30);
const QUEUE_EVERY = seconds('queue-every', 300, 30);
/** A new commit's pictures are saved a moment after it: the feed is made this long after one is seen (s). */
const FEED_AFTER = 120;
const SIDEBAR = path.resolve(home(arg('sidebar', path.join(ROOT, CITY === 'norfolk' ? 'dist/stream/norfolk/sidebar.json' : 'dist/stream/sidebar.json'))));
const FEED_TO = arg('feed-to', CITY === 'norfolk' ? `${path.join(ROOT, 'public/stream/norfolk')},${path.join(ROOT, 'dist/stream/norfolk')}` : `${path.join(ROOT, 'public/stream')},${path.join(ROOT, 'dist/stream')}`).split(',').filter(Boolean).map((d) => path.resolve(home(d)));
const STATE = path.resolve(home(arg('state', path.join(ROOT, CITY === 'norfolk' ? 'var/norfolk-building' : 'var/building'))));
const HEALTH = path.join(STATE, 'status.json');
const where = {
  repo: arg('repo', CITY === 'norfolk' ? ROOT : CODEX.repo),
  branch: arg('branch', CITY === 'norfolk' ? 'feat/norfolk-city' : CODEX.branch),
  dir: arg('codex', CODEX.dir),
  sessions: arg('sessions', CODEX.sessions),
  tmux: has('no-tmux') ? '' : arg('tmux', CITY === 'norfolk' ? 'norfolk-codex' : CODEX.tmux),
};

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

const report = { updated: '', pid: process.pid, city: CITY, every: EVERY, sidebar: SIDEBAR, label: '', status: '', mode: '', why: '', wrote: '', model: 'off', sources: {}, feed: null, queue: null };
let pending = { key: '', n: 0 };
let lastSaid = '';
let newest = '';
let feedDue = 0;
let queueDue = 0;

async function look() {
  const now = Date.now();
  const [sess, log, term] = await Promise.all([
    session({ sessions: where.sessions, roots: [where.dir, where.repo], now }).catch(() => null),
    commits({ repo: where.repo, branch: where.branch }).catch(() => []),
    where.tmux ? terminal({ tmux: where.tmux }).catch(() => '') : '',
  ]);
  if (log[0] && log[0].id !== newest) {
    if (newest) feedDue = Math.min(feedDue || Infinity, now + FEED_AFTER * 1000);
    newest = log[0].id;
  }
  const want = decide({ session: sess, commits: log, terminal: term, now, city: CITY });
  const ask = await model();
  const final = await settle(want, ask, { city: CITY });
  const was = await read(SIDEBAR);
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

// ------------------------------------------------------------------ perpetual Building Next queue

async function refreshQueue() {
  if (DRY || has('no-queue')) return null;
  const q = await readQueue(SIDEBAR);
  if (Array.isArray(q) && q.length >= 4 && Date.now() < queueDue) return null;
  queueDue = Date.now() + QUEUE_EVERY * 1000;
  const res = await ensureQueue({
    city: CITY,
    sidebar: SIDEBAR,
    repo: where.repo,
    branch: where.branch,
    noModel: has('no-model'),
  }).catch((e) => ({ error: e?.code ?? e?.message ?? String(e) }));
  if (res?.error) {
    say(`queue: refill failed (${res.error})`);
    report.queue = { at: stamp(), ok: false, error: res.error };
  } else if (res) {
    report.queue = { at: stamp(), ok: true, count: res.titles.length, sidebar: res.sidebar, titles: res.titles };
    if (res.added > 0 || res.sidebar === 'written') say(`queue: ${res.titles.length} items (${res.added} generated; sidebar ${res.sidebar})`);
  }
  return res;
}

// ------------------------------------------------------------------ what's recently changed

async function feed() {
  if (has('no-feed')) return null;
  const made = await refresh({
    script: path.join(ROOT, 'scripts/stream-feed.mjs'),
    staged: path.join(STATE, 'feed'),
    to: DRY ? [] : FEED_TO,
    args: [`--city=${CITY}`, `--repo=${home(where.repo)}`, `--branch=${where.branch}`, `--codex=${home(where.dir)}`, ...['timelapse'].filter((n) => arg(n, '')).map((n) => `--${n}=${arg(n, '')}`), ...['galleries', 'queue', 'count'].filter((n) => arg(n, '')).map((n) => `--${n}=${arg(n, '')}`)],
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
  if (has('refill-queue')) await refreshQueue();
  await keep();
  process.exit(0);
}

say(`building status [${CITY}]: looking every ${EVERY} s, the feed every ${FEED_EVERY} s; writing "building" in ${path.relative(ROOT, SIDEBAR)}${has('no-feed') ? '' : ` and the feed into ${FEED_TO.map((d) => path.relative(ROOT, d)).join(', ')}`}`);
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
    await refreshQueue();
    await keep();
  } catch (e) {
    say(`a look failed: ${e?.code ?? e?.message ?? e}`);
  }
  await sleep(EVERY * 1000);
}
