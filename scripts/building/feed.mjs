/**
 * Keeping "Recently changed" up to date by itself (scripts/stream-building-status.mjs): the feed
 * and its before-and-after pictures, made again from Codex's newest commits every few minutes and
 * put where the stream reads them.
 *
 * scripts/stream-feed.mjs does the making, as it does by hand, but into a folder of its own
 * (var/building/feed) and not onto the stream. What it made is then checked once more here, build
 * by build, before any of it is shown:
 *
 *   - the line is one both checks pass (safe.mjs: the stream's own rules, and the strict list),
 *     and the model, if it's answering, doesn't take it for an address or the inside of a building
 *   - it's of the street or the lobby, it has its picture, and the picture is a plain file beside it
 *
 * A build that fails is left out, picture and all. Then the pictures are copied to each place the
 * stream is served from (public/stream for the next build of the game, dist/stream for the one
 * that's live), and feed.json is moved into place whole: a page that's reading sees the old feed
 * or the new, never half of one. Pictures the old feed named and the new one doesn't are removed.
 *
 * If the making fails, or nothing passes, what's on the stream stays as it is.
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { agentLabel } from '../../src/stream/AgentLabel.js';
import { checked, blocked, opinion } from './safe.mjs';

/** The ideas that have been approved, as the feed script read them: only the ones both checks pass are passed on. */
export const vetApproved = (list) => (Array.isArray(list) ? list.filter((i) => isObject(i) && typeof i.id === 'string' && /^SF-\d+$/.test(i.id) && typeof i.title === 'string' && checked(i.title).ok).map((i) => ({ id: i.id, title: i.title })) : null);
import { showable } from '../../src/stream/Discreet.js';

const PICTURE = /^img\/[\w.-]+\.jpe?g$/i;
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const box = (b) => Array.isArray(b) && b.length === 4 && b.every((n) => Number.isFinite(n) && n >= 0);

/**
 * The builds of a feed that may be shown: [entries, left] (`left`: [{ id, why }], for the log:
 * never the line itself). `ask`: the model (server/chat/jev.mjs's decide), or null.
 */
export async function vetFeed(feed, { ask = null, has = async () => true, city = 'sf' } = {}) {
  const entries = [];
  const left = [];
  for (const entry of Array.isArray(feed?.entries) ? feed.entries : []) {
    const e = city === 'norfolk' && isObject(entry) ? { ...entry, text: agentLabel(entry.text) } : entry;
    const id = typeof e?.id === 'string' && /^[0-9a-f]{6,40}$/.test(e.id) ? e.id : '';
    const out = (why) => left.push({ id: id || '?', why });
    if (!isObject(e) || !id) out('not a build');
    else if (typeof e.text !== 'string' || !Number.isFinite(Date.parse(e.time))) out('no line, or no date');
    else if (!showable(e)) out("the stream's own rules");
    else if (!checked(e.text).ok) out(`the ${checked(e.text).by} check: ${checked(e.text).why}`);
    else if (typeof e.image !== 'string' || !PICTURE.test(e.image) || blocked(e.image.replace(/[-_.]/g, ' '))) out('its picture is not a plain file, or is named for something never shown');
    else if (!Array.isArray(e.size) || !box(e.before) || !box(e.after)) out("its picture's two views are not marked");
    else if (!(await has(e.image))) out('its picture is not there');
    else {
      const o = await opinion(e.text, ask);
      if (!o.ok) out(o.why);
      else entries.push(e);
    }
  }
  return [entries, left];
}

const same = async (a, b) => {
  try {
    const [x, y] = await Promise.all([fs.readFile(a), fs.readFile(b)]);
    return x.equals(y);
  } catch {
    return false;
  }
};

/** Writes `text` to `file` by way of a file beside it. False if it was that already. */
async function put(file, text) {
  if ((await fs.readFile(file, 'utf8').catch(() => null)) === text) return false;
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`);
  await fs.writeFile(tmp, text);
  await fs.rename(tmp, file);
  return true;
}

/**
 * Puts a feed that's been made in `staged` (a folder with feed.json, approved.json and img/) into
 * `to` (public/stream, dist/stream): its pictures first, then the feed. Returns whether anything
 * there changed.
 */
export async function publish(staged, to, feed, approved) {
  await fs.mkdir(path.join(to, 'img'), { recursive: true });
  let changed = false;
  const keep = new Set();
  for (const e of feed.entries) {
    const name = path.basename(e.image);
    keep.add(name);
    const [from, dest] = [path.join(staged, 'img', name), path.join(to, 'img', name)];
    if (await same(from, dest)) continue;
    const tmp = path.join(to, 'img', `.${name}.${process.pid}.tmp`);
    await fs.copyFile(from, tmp);
    await fs.rename(tmp, dest);
    changed = true;
  }
  // (What the feed that was here showed, to know which pictures were its own.)
  let had = [];
  try {
    had = (JSON.parse(await fs.readFile(path.join(to, 'feed.json'), 'utf8')).entries ?? []).map((e) => (typeof e?.image === 'string' && PICTURE.test(e.image) ? path.basename(e.image) : '')).filter(Boolean);
  } catch {}
  if (await put(path.join(to, 'feed.json'), `${JSON.stringify(feed, null, 2)}\n`)) changed = true;
  if (Array.isArray(approved) && (await put(path.join(to, 'approved.json'), `${JSON.stringify(approved, null, 2)}\n`))) changed = true;
  for (const name of had) if (!keep.has(name)) await fs.rm(path.join(to, 'img', name), { force: true });
  return changed;
}

/**
 * Makes the feed again and puts it on the stream. Resolves { ok, entries, head, left, changed,
 * newest, why }: `newest` is the newest build's id; `why` says what went wrong, if something did
 * (and then nothing on the stream was touched).
 *
 *   script   scripts/stream-feed.mjs        staged   the folder it's made in
 *   to       where it's put, each if it exists: [public/stream, dist/stream]
 *   args     more for the script: --repo=, --branch=, --codex=, --galleries=, --count=
 */
export async function refresh({ script, staged, to, args = [], city = 'sf', ask = null, node = process.execPath, timeout = 180000 }) {
  await fs.rm(staged, { recursive: true, force: true });
  await fs.mkdir(staged, { recursive: true });
  const ran = await new Promise((done) => {
    execFile(node, [script, `--out=${staged}`, ...args], { encoding: 'utf8', timeout, maxBuffer: 16 << 20 }, (err) => done(err ? (err.killed ? 'the feed script took too long' : `the feed script failed (${err.code ?? 'error'})`) : ''));
  });
  if (ran) return { ok: false, why: ran };
  let feed;
  let approved = null;
  try {
    feed = JSON.parse(await fs.readFile(path.join(staged, 'feed.json'), 'utf8'));
    approved = vetApproved(JSON.parse(await fs.readFile(path.join(staged, 'approved.json'), 'utf8').catch(() => 'null')));
  } catch {
    return { ok: false, why: 'the feed that was made could not be read' };
  }
  const has = (image) => fs.stat(path.join(staged, image)).then((s) => s.isFile() && s.size > 0, () => false);
  const [entries, left] = await vetFeed(feed, { ask, has, city });
  if (!entries.length) return { ok: false, why: 'no build passed', left };
  const out = { branch: typeof feed.branch === 'string' ? feed.branch : '', head: typeof feed.head === 'string' ? feed.head : '', entries };
  let changed = false;
  const went = [];
  for (const dir of to) {
    if (!(await fs.stat(dir).then((s) => s.isDirectory(), () => false))) continue;
    if (await publish(staged, dir, out, approved)) changed = true;
    went.push(dir);
  }
  return { ok: true, entries: entries.length, head: out.head, newest: entries[0].id, ids: entries.map((e) => e.id), left, changed, to: went, why: '' };
}
