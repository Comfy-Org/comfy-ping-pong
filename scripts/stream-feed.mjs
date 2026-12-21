#!/usr/bin/env node
/**
 * Writes what the stream shows of what's been built (src/stream/Overlay.js): public/stream/feed.json,
 * the pictures it names in public/stream/img/, and public/stream/approved.json.
 *
 *   node scripts/stream-feed.mjs            # then commit public/stream (a stream that's running picks it up in a minute)
 *   node scripts/stream-feed.mjs --count=6 --out=/somewhere/else
 *   node scripts/stream-feed.mjs --why      # and says which builds it left out, and what for
 *
 * It reads two things of Codex's, and changes neither:
 *
 *   the git log of feat/mocap-walk   what was built, and when (merges left out)
 *   the galleries in outputs/*.html  a before-and-after picture of it, where there is one
 *
 * A gallery is a page of pictures, each with a heading and a caption. Only the before-and-after
 * ones are used: those are the game before and the game after, from the same spot. They're named
 * "…-change.jpg" in the older galleries and "…-before.jpg" in the newer; in the newest they're
 * named for what they show ("pier-nine56-approach.jpg") and it's the picture's own description
 * that says which they are ("Before and After"). The others set the game beside a reference
 * photograph, and photographs of real streets (cars, number plates, people, the photographer's
 * name under them) don't belong on a screen nobody is watching over. Captions aren't copied either.
 *
 * A picture is paired with the commit it shows by the words they share (a picture of the hydrant
 * goes with the commit about the hydrant; its page's title counts too), among the commits made in
 * the hour before the picture was. Each commit gets one picture at most, and a commit with no picture isn't in the feed. The
 * newest few are kept, and their pictures copied; pictures the feed no longer names are removed
 * from public/stream/img/.
 *
 * Two things never go into the feed. Each build is checked twice, by rules written apart from each
 * other: the stream's own (src/stream/Discreet.js, which the page applies again to whatever feed
 * it's given), then a strict list of what's never said (scripts/building/safe.mjs: any room or
 * furniture of the office, the way up, whose building it is, any number that isn't a pier's). A
 * build goes in only if both pass it, its picture's heading and caption included:
 *
 *   upstairs   The stream keeps to the lobby and the street, so a build of the office isn't in it:
 *              the 17th floor, the ping pong room, the inside of the elevator, the roof. A commit is
 *              one of those if it touched a file the street isn't built from (world/Lobby.js's
 *              imports, and theirs, stopping at the elevator), or anything of the office's, or
 *              says so in words. Its picture goes with it.
 *   addresses  What was done is written without a building's number: "the 201 Spear lobby" is
 *              "the lobby". (The pictures are the game as it's played, though, signs and all. Look
 *              at them before committing: one of the entrance can have the number over the door in it.)
 *
 * Each build has two dates. `time` is when the change was committed: the "after". `previous` is
 * when what it changed was last built before that: the commit before it that touched any of the
 * same files (its parent, if none did). That's the date under the "before".
 *
 * Each picture is one image with the two views side by side, on a page of its own with a heading
 * and a note. The two views are found in it (with macOS's `sips` to read the pixels), the feed says
 * where each is, and the stream shows just those, as two pictures. A picture they can't be found in
 * is left out: shown whole, it would have the page's own words on the screen with it.
 *
 * approved.json is the "Approved" list of the idea queue (~/codex-watch/idea-queue.md), for an
 * "Up next" line. Only Matt adds to that list. While it's empty, so is the file.
 */
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discreet, addressed, upstairs, numbered } from '../src/stream/Discreet.js';
import { second, blocked } from './building/safe.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const home = (p) => p.replace(/^~(?=\/|$)/, os.homedir());

const CODEX = home(arg('codex', '~/Documents/Codex/2026-12-12/in-x20'));
const REPO = home(arg('repo', path.join(CODEX, 'work/one-market/game')));
const BRANCH = arg('branch', 'feat/mocap-walk');
const GALLERIES = home(arg('galleries', path.join(CODEX, 'outputs')));
const QUEUE = home(arg('queue', '~/codex-watch/idea-queue.md'));
const OUT = path.resolve(home(arg('out', path.join(HERE, '../public/stream'))));
const COUNT = Math.max(1, Math.min(10, Math.round(+arg('count', 9)) || 9)); // (nine: three times round "Recently changed", three at a time)

// Norfolk (--city=norfolk, or STREAM_CITY=norfolk): its feed is made from its pictures of each pass
// (scripts/building/norfolk-feed.mjs), into --out, which is public/stream/norfolk unless --out says otherwise.
const CITY = arg('city', process.env.STREAM_CITY ?? 'sf').toLowerCase();
if (CITY === 'norfolk') {
  const { norfolkFeed } = await import('./building/norfolk-feed.mjs');
  const repo = home(arg('repo', path.join(HERE, '..')));
  await norfolkFeed({
    repo,
    branch: arg('branch', 'feat/norfolk-city'),
    timelapse: home(arg('timelapse', path.join(repo, 'timelapse/norfolk'))),
    out: home(arg('out', path.join(HERE, '../public/stream/norfolk'))),
    count: COUNT,
    why: process.argv.includes('--why'),
  });
  // The world stats (scripts/stream-stats.mjs), counted again from Norfolk's repo and branch whenever the feed is remade.
  try {
    execFileSync(process.execPath, [path.join(HERE, 'stream-stats.mjs'), `--repo=${repo}`, `--branch=${arg('branch', 'feat/norfolk-city')}`, '--city=norfolk'], { stdio: 'ignore', timeout: 120000 });
  } catch {}
  process.exit(0);
}

/** A commit can be this long before its picture (ms), or this long after. */
const BEFORE = 60 * 60e3;
const AFTER = 5 * 60e3;
/** The least a picture and a commit must have in common to be paired. */
const LEAST = 2.2;

// ------------------------------------------------------------------ words

const DULL = new Set('a an and are as at by for from in into is it its of on or over the their them to under with'.split(' '));
/** The words of a line that say what it's about: small, plain, without their endings. */
function stems(text) {
  const out = new Set();
  for (let w of text.toLowerCase().replace(/[’']s\b/g, '').split(/[^a-z0-9]+/)) {
    if (w.length < 3 || DULL.has(w)) continue;
    w = w.replace(/(ings?|ed|es|s)$/, (end, _e, at) => (at >= 3 ? '' : end));
    out.add(w);
  }
  return out;
}

// ------------------------------------------------------------------ what was built

// (--no-optional-locks: nothing at all is written in Codex's repo, not even a refreshed index.)
const git = (...args) => execFileSync('git', ['--no-optional-locks', '-C', REPO, ...args], { encoding: 'utf8', maxBuffer: 16 << 20 });

function commits() {
  const out = git('log', BRANCH, '--no-merges', '--no-renames', '-n', '800', '--name-only', '--format=%x1e%h%x1f%cI%x1f%s');
  return out
    .split('\x1e')
    .filter((record) => record.trim())
    .map((record) => {
      const [head, ...files] = record.split('\n');
      const [id, time, text] = head.split('\x1f');
      return { id, time, at: Date.parse(time), text: (text ?? '').trim(), stems: stems(text ?? ''), files: files.map((f) => f.trim()).filter(Boolean) };
    })
    .filter((c) => c.text && Number.isFinite(c.at));
}

/**
 * The files the street is built from: world/Lobby.js, what it imports, and what they import. Not
 * the elevator, though the lobby has its doors: that file and everything past it is the way upstairs.
 */
function streetFiles() {
  const at = 'src/world/';
  const imports = new Map();
  let lines = '';
  try {
    lines = git('grep', '-E', "(from|import\\()[[:space:]]*['\"]\\./[^'\"]+['\"]", BRANCH, '--', `${at}*.js`);
  } catch {
    return null;
  }
  for (const line of lines.split('\n')) {
    const m = /^[^:]+:([^:]+):(.*)$/.exec(line);
    if (!m) continue;
    const list = imports.get(m[1]) ?? imports.set(m[1], []).get(m[1]);
    for (const [, name] of m[2].matchAll(/['"]\.\/([^'"]+)['"]/g)) list.push(path.posix.join(path.posix.dirname(m[1]), name));
  }
  const street = new Set();
  const todo = [`${at}Lobby.js`];
  while (todo.length) {
    const f = todo.pop();
    if (street.has(f) || f === `${at}Elevator.js`) continue;
    street.add(f);
    todo.push(...(imports.get(f) ?? []));
  }
  return street.size > 1 ? street : null;
}

/** Why a commit is upstairs ('' if it isn't): something it touched, or something it says. */
function isUpstairs(commit, street) {
  for (const f of commit.files) {
    if (/office|elevator|rooftop|ping-?pong/i.test(f)) return f;
    if (/^src\/(physics|entities|chess|computer)\//.test(f) || f === 'src/game/Match.js') return f; // (the games that are played up there)
    if (street && /^src\/world\/[^/]+\.js$/.test(f) && !street.has(f)) return f;
  }
  return upstairs(commit.text);
}

/** When what a commit changed was last built before it: { id, time } of the commit before it that touched any of the same files (its parent, if none did). */
function previous(id) {
  try {
    const files = git('show', '--no-renames', '--name-only', '--format=', id).split('\n').filter(Boolean);
    const line = (files.length ? git('log', '-n', '1', '--no-merges', '--format=%h%x1f%cI', `${id}^`, '--', ...files) : '').trim() || git('log', '-n', '1', '--format=%h%x1f%cI', `${id}^`).trim();
    const [was, time] = line.split('\x1f');
    return was && Number.isFinite(Date.parse(time)) ? { id: was, time } : null;
  } catch {
    return null;
  }
}

/** A before-and-after picture, by its name: a plain name beside the page (nothing is followed anywhere else). */
const PICTURE = /^(?=[\w.-]+$).*-(?:change|before)\.jpe?g$/i;
/** Or by what the page says it is: "Before and After", "Before · detail from Pier 7 and After · same camera and lens". (Not "… photograph and Game …": that's a photograph of the real street.) */
const PLAIN_NAME = /^[\w.-]+\.jpe?g$/i;
const BOTH = /^\s*before\b(?:(?!photo)[^"])*\band\s+after\b(?:(?!photo)[^"])*$/i;
const isPicture = (name, alt) => PICTURE.test(name) || (PLAIN_NAME.test(name) && BOTH.test(alt));

/** Every before-and-after picture in the galleries: { file, name, at, stems }. */
async function pictures() {
  const out = new Map();
  let pages;
  try {
    pages = (await fs.readdir(GALLERIES)).filter((f) => f.endsWith('.html'));
  } catch {
    return [];
  }
  const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;|&#\d+;/g, ' ').replace(/\s+/g, ' ').trim();
  for (const page of pages) {
    const html = await fs.readFile(path.join(GALLERIES, page), 'utf8').catch(() => '');
    // (What the whole page is about: its name and its title. A picture headed "From the promenade" is of the page's clock.)
    const about = stems(`${page.replace(/\.html$/, '').replace(/-/g, ' ')} ${text(/<title\b[^>]*>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '')} ${text(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '')}`);
    for (const [, body] of html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/g)) {
      const img = /<img\b[^>]*>/.exec(body)?.[0] ?? '';
      const name = /\bsrc="([^"]+)"/.exec(img)?.[1] ?? '';
      if (!isPicture(name, /\balt="([^"]*)"/.exec(img)?.[1] ?? '') || out.has(name)) continue;
      const file = path.join(GALLERIES, name);
      const stat = await fs.stat(file).catch(() => null);
      if (!stat?.isFile()) continue;
      const heading = text(/<h2\b[^>]*>([\s\S]*?)<\/h2>/.exec(body)?.[1] ?? '');
      const caption = text(/<p\b[^>]*>([\s\S]*?)<\/p>/.exec(body)?.[1] ?? '');
      const subject = name.replace(/(?:-(?:change|before))?\.jpe?g$/i, '').split('-').slice(-1)[0];
      out.set(name, { file, name, at: stat.mtimeMs, heading: stems(`${heading} ${subject}`), caption: stems(caption), about, said: `${heading}. ${caption}` });
    }
  }
  return [...out.values()];
}

/** Each picture with the commit it shows: [{ commit, picture }], newest first. */
function pair(all, pics) {
  // A word that's in every other commit ("Spear", "match") says little; one that's in a few says a lot.
  const seen = new Map();
  for (const c of all) for (const w of c.stems) seen.set(w, (seen.get(w) ?? 0) + 1);
  const weight = (w) => Math.log(all.length / (seen.get(w) ?? 0.5)) / Math.log(all.length);
  const pairs = [];
  for (const p of pics) {
    for (const c of all) {
      if (c.at < p.at - BEFORE || c.at > p.at + AFTER) continue;
      let score = 0;
      for (const w of c.stems) score += p.heading.has(w) ? 2 * weight(w) : p.caption.has(w) || p.about.has(w) ? weight(w) : 0;
      if (score >= LEAST) pairs.push({ commit: c, picture: p, score });
    }
  }
  // The surest pairs first; a commit and a picture are each used once.
  pairs.sort((a, b) => b.score - a.score);
  const used = new Set();
  const out = [];
  for (const p of pairs) {
    if (used.has(p.commit.id) || used.has(p.picture.name)) continue;
    used.add(p.commit.id).add(p.picture.name);
    out.push(p);
  }
  return out.sort((a, b) => b.commit.at - a.commit.at || b.score - a.score);
}

// ------------------------------------------------------------------ the two views in a picture

/** A picture's pixels, by way of `sips` and a BMP (which is simple enough to read here). null if that can't be done. */
async function pixels(file, tmp) {
  try {
    const bmp = path.join(tmp, 'p.bmp');
    execFileSync('/usr/bin/sips', ['-s', 'format', 'bmp', file, '--out', bmp], { stdio: 'ignore' });
    const b = await fs.readFile(bmp);
    if (b.toString('latin1', 0, 2) !== 'BM' || b.readUInt32LE(30) !== 0) return null;
    const start = b.readUInt32LE(10);
    const W = b.readInt32LE(18);
    const rows = b.readInt32LE(22);
    const H = Math.abs(rows);
    const bytes = b.readUInt16LE(28) / 8;
    if (bytes !== 3 && bytes !== 4) return null;
    const row = Math.ceil((W * bytes) / 4) * 4;
    if (start + row * H > b.length) return null;
    // (Rows are stored bottom first, unless the height's negative.)
    const at = (x, y) => start + (rows > 0 ? H - 1 - y : y) * row + x * bytes;
    return { W, H, rgb: (x, y) => [b[at(x, y) + 2], b[at(x, y) + 1], b[at(x, y)]] };
  } catch {
    return null;
  }
}

/** Where the before and the after are in a side-by-side: [[x, y, w, h], [x, y, w, h]], or null if it isn't two like pictures on plain paper. */
function views({ W, H, rgb }) {
  const paper = rgb(3, 3);
  const inked = (x, y) => {
    const c = rgb(x, y);
    // (Anything that isn't the paper, near enough: a cream wall in the game is close to it, but not it.)
    return Math.abs(c[0] - paper[0]) + Math.abs(c[1] - paper[1]) + Math.abs(c[2] - paper[2]) > 14;
  };
  /** The stretches of 0…n where `share(i)` (how much of the line at i is picture) is over `least`, each at least `min` long. */
  const runs = (n, share, least, min) => {
    const out = [];
    let from = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && share(i) > least;
      if (on && from < 0) from = i;
      if (!on && from >= 0) {
        if (i - from >= min) out.push([from, i - from]);
        from = -1;
      }
    }
    return out;
  };
  const across = runs(W, (x) => { let n = 0; for (let y = 0; y < H; y += 2) n += inked(x, y); return n / (H / 2); }, 0.4, W * 0.2);
  if (across.length !== 2) return null;
  const out = [];
  for (const [x, w] of across) {
    const down = runs(H, (y) => { let n = 0; for (let i = x; i < x + w; i += 2) n += inked(i, y); return n / (w / 2); }, 0.6, H * 0.3);
    if (down.length !== 1) return null;
    // (A hair inside the edge: no sliver of paper down one side.)
    out.push([x + 2, down[0][0] + 2, w - 4, down[0][1] - 4]);
  }
  const [a, b] = out;
  if (Math.abs(a[2] - b[2]) > 0.06 * a[2] || Math.abs(a[3] - b[3]) > 0.06 * a[3]) return null;
  return out;
}

// ------------------------------------------------------------------ the idea queue

/** The ideas under "Approved" in the queue: [{ id, title }]. Only lines of the queue's own form count ("- SF-01: What it is. Source: …"). */
async function approved() {
  const text = await fs.readFile(QUEUE, 'utf8').catch(() => '');
  const section = /^## Approved[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text)?.[1] ?? '';
  const out = [];
  for (const [, id, rest] of section.matchAll(/^- (SF-\d+): (.+)$/gm)) {
    const title = rest.replace(/\s*Source:.*$/, '').trim();
    if (title) out.push({ id, title });
  }
  return out;
}

// ------------------------------------------------------------------ go

const all = commits();
const pics = await pictures();
const street = streetFiles();
if (!street) console.warn(`(Couldn't read what the street is built from in ${BRANCH}: going by the office's own files, and by words.)`);
// Every picture goes with its commit first, the office's with the office's: then those are left out, pictures and all.
const paired = pair(all, pics);
const left = { upstairs: 0, addressed: 0, numbered: 0, whole: 0, strict: 0 };
const WHY = process.argv.includes('--why');
const out = (p, why) => WHY && console.log(`  left out  ${p.commit.id}  ${p.commit.time.slice(5, 16).replace('T', ' ')}  ${p.commit.text}  [${p.picture.name}]: ${why}`);
const chosen = [];
for (const p of paired) {
  const why = isUpstairs(p.commit, street) || upstairs(p.picture.said);
  if (why) {
    left.upstairs++;
    out(p, `upstairs (${why})`);
    continue;
  }
  // (Something with the building's number on it: the picture would have the number in it.)
  const number = numbered(p.commit.text) || numbered(p.picture.said) || numbered(p.picture.name.replace(/[-.]/g, ' '));
  if (number) {
    left.numbered++;
    out(p, `has the building's number on it ("${number}")`);
    continue;
  }
  p.text = discreet(p.commit.text);
  // (A line that still has an address in it, somehow, isn't shown either.)
  if (addressed(p.text)) {
    left.addressed++;
    continue;
  }
  // The second check, by its own list: the line that's shown and the line as Codex wrote it (strictly: no number but a pier's.
  // A build whose line had to have an address taken out of it is of that building: its picture isn't one for nobody to look at),
  // and what the picture's page says of it.
  const strict = [second(p.commit.text), second(p.text)].find((c) => !c.ok) ?? { ok: true };
  const said = strict.ok ? blocked(p.picture.said) || blocked(p.picture.name.replace(/[-_.]/g, ' ')) : null;
  if (!strict.ok || said) {
    left.strict++;
    out(p, `the second check (${strict.ok ? `its picture: ${said.what}` : strict.why})`);
    continue;
  }
  chosen.push(p);
}

await fs.mkdir(path.join(OUT, 'img'), { recursive: true });
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'stream-feed-'));
const entries = [];
try {
  for (const { commit, picture, score, text } of chosen) {
    if (entries.length >= COUNT) break;
    const px = await pixels(picture.file, tmp);
    const found = px ? views(px) : null;
    if (!found) {
      left.whole++;
      out({ commit, picture }, `its two views couldn't be found`);
      continue;
    }
    await fs.copyFile(picture.file, path.join(OUT, 'img', picture.name));
    const was = previous(commit.id);
    entries.push({
      id: commit.id,
      time: commit.time,
      ...(was ? { previous: was } : {}),
      text,
      // (Where it is, as far as the stream needs to know: neither is upstairs.)
      place: /\b(lobby|reception|lounge|lift|caf[eé])\b/i.test(text) ? 'lobby' : 'street',
      image: `img/${picture.name}`,
      size: [px.W, px.H],
      before: found[0],
      after: found[1],
    });
    console.log(`${commit.id}  ${commit.time.slice(5, 16).replace('T', ' ')}  ${text}${text === commit.text ? '' : `   (was: ${commit.text})`}\n         before: ${was ? `${was.id} ${was.time.slice(5, 16).replace('T', ' ')}` : 'not known'}   ${picture.name}  (${score.toFixed(1)})`);
  }
} finally {
  await fs.rm(tmp, { recursive: true, force: true });
}

// (The pictures of builds that have dropped off the end go: the ones named that way, and the ones the feed that was here named. Nothing else in the folder is touched.)
const keep = new Set(entries.map((e) => path.basename(e.image)));
const had = new Set();
try {
  for (const e of JSON.parse(await fs.readFile(path.join(OUT, 'feed.json'), 'utf8')).entries ?? []) if (typeof e?.image === 'string' && PLAIN_NAME.test(path.basename(e.image))) had.add(path.basename(e.image));
} catch {}
for (const f of await fs.readdir(path.join(OUT, 'img'))) if ((PICTURE.test(f) || had.has(f)) && !keep.has(f)) await fs.rm(path.join(OUT, 'img', f));

const ideas = await approved();
await fs.writeFile(path.join(OUT, 'feed.json'), `${JSON.stringify({ branch: BRANCH, head: all[0]?.id ?? '', entries }, null, 2)}\n`);
await fs.writeFile(path.join(OUT, 'approved.json'), `${JSON.stringify(ideas, null, 2)}\n`);
// The world stats (scripts/stream-stats.mjs), counted again from the same repo and branch whenever the feed is remade.
try {
  execFileSync(process.execPath, [path.join(HERE, 'stream-stats.mjs'), `--repo=${REPO}`, `--branch=${BRANCH}`, `--city=${/norfolk/i.test(BRANCH) ? 'norfolk' : 'sf'}`], { stdio: 'ignore', timeout: 120000 });
} catch {}

console.log(`\n${entries.length} builds (of ${all.length} commits and ${pics.length} before-and-after pictures) → ${path.join(OUT, 'feed.json')}`);
console.log(`Left out on the way to them: ${left.upstairs} of upstairs (the office, the elevator, the roof), ${left.numbered} of something with the building's number on it, ${left.strict} by the second check, ${left.whole} whose two views couldn't be found${left.addressed ? `, ${left.addressed} that still had an address in what was done` : ''}.`);
console.log(`Look at the pictures before committing: they're the game as it's played, and one of the entrance can have the door number in it.`);
console.log(`${ideas.length} approved idea${ideas.length === 1 ? '' : 's'} → ${path.join(OUT, 'approved.json')}`);
