#!/usr/bin/env node
/**
 * Writes the stream's world stats (src/stream/Overlay.js: the "World stats" card): stats.json, beside
 * the stream's other files.
 *
 *   node scripts/stream-stats.mjs --repo=<the city's repo> --branch=<its branch> [--city=sf|norfolk] [--since=<ISO time>]
 *
 * Everything in it is counted, not typed:
 *   builds    commits on the city's branch that built the city (merges, and commits to the stream itself, left out)
 *   lines     lines of code the city is built from (src/world and src/stream for San Francisco, src/cities too for another)
 *   files     how many files those are
 *   since     when the stream began (the broadcast's first start), for the day it's on
 *
 * By default it's written into public/stream and dist/stream (dist/stream/<city> for another city).
 * The feed script (scripts/stream-feed.mjs) runs it too whenever it remakes the feed, so the stats
 * keep up with new builds without anything being restarted. Nothing is written in the city's repo
 * but these files (--no-optional-locks).
 */
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const CITY = arg('city', 'sf') === 'norfolk' ? 'norfolk' : 'sf';
const REPO = path.resolve((arg('repo', ROOT)).replace(/^~(?=\/|$)/, process.env.HOME ?? ''));
const BRANCH = arg('branch', CITY === 'norfolk' ? 'feat/norfolk-city' : 'feat/mocap-walk');
const FOLDER = CITY === 'norfolk' ? path.join('stream', 'norfolk') : 'stream';
const TO = arg('to', [path.join(ROOT, 'public', FOLDER), path.join(ROOT, 'dist', FOLDER)].join(','))
  .split(',')
  .filter(Boolean)
  .map((d) => path.resolve(d));
/** When each stream began: its broadcaster's first start. */
const SINCE = { sf: '2026-12-17T20:27:06-08:00', norfolk: '2026-12-18T20:10:37-08:00' };

const git = (...args) => execFileSync('git', ['--no-optional-locks', '-C', REPO, ...args], { encoding: 'utf8', maxBuffer: 64 << 20 });

export function count({ repo = REPO, branch = BRANCH, city = CITY } = {}) {
  const run = (...args) => execFileSync('git', ['--no-optional-locks', '-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const where = city === 'norfolk' ? ['src/cities'] : ['src/world'];
  const subjects = run('log', branch, '--no-merges', '--format=%s', '--', ...where).split('\n').filter((s) => s.trim());
  const builds = subjects.filter((s) => !/^stream\b/i.test(s.trim())).length;
  const dirs = city === 'norfolk' ? ['src/cities', 'src/world', 'src/stream'] : ['src/world', 'src/stream'];
  const files = run('ls-tree', '-r', '--name-only', branch, ...dirs).split('\n').filter((f) => /\.(js|mjs)$/.test(f));
  let lines = 0;
  for (const f of files) lines += run('show', branch + ':' + f).split('\n').length - 1;
  const head = run('rev-parse', '--short', branch).trim();
  return { city, builds, lines, files: files.length, head };
}

async function main() {
  let stats;
  try {
    stats = count();
  } catch (e) {
    console.error('stats: not counted (' + (e?.message ?? e).split('\n')[0] + ')');
    process.exit(1);
  }
  const out = { ...stats, since: arg('since', SINCE[CITY]), updated: new Date().toISOString().replace(/\.\d+Z$/, 'Z') };
  for (const dir of TO) {
    await fs.mkdir(dir, { recursive: true });
    // (Unchanged figures aren't written again, so the file's time says when they last changed.)
    let had = null;
    try {
      had = JSON.parse(await fs.readFile(path.join(dir, 'stats.json'), 'utf8'));
    } catch {}
    if (had && ['builds', 'lines', 'files', 'since', 'city'].every((k) => had[k] === out[k])) continue;
    const tmp = path.join(dir, '.stats.' + process.pid + '.tmp');
    await fs.writeFile(tmp, JSON.stringify(out, null, 2) + '\n');
    await fs.rename(tmp, path.join(dir, 'stats.json'));
  }
  console.log('stats: ' + out.builds + ' builds, ' + out.lines + ' lines in ' + out.files + ' files (' + BRANCH + ' at ' + out.head + ')');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
