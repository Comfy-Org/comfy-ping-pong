#!/usr/bin/env node
/**
 * The Norfolk stream, sent out directly over RTMP to YouTube and/or X Live Studio (no Restream).
 *
 *   node scripts/norfolk-broadcast.mjs --check        which targets are ready (keys never printed)
 *   node scripts/norfolk-broadcast.mjs --dry-run      the ffmpeg command it would run (keys hidden), and stop
 *   node scripts/norfolk-broadcast.mjs                go live, to every target whose key is filled in
 *   node scripts/norfolk-broadcast.mjs --record var/norfolk-broadcast/check.mp4 --duration 20
 *                                                     a local recording instead (no target needed)
 *
 * It captures the Norfolk preview (http://127.0.0.1:5182/?city=norfolk&stream=1 unless NORFOLK_STREAM_URL says
 * otherwise) and encodes once; ffmpeg's tee muxer sends that one encode to one or two targets
 * (scripts/stream-broadcast.mjs, which does the work).
 *
 * The keys come from the environment, or from .env.norfolk in this folder (chmod 600, never committed;
 * scripts/norfolk-stream.env.example is the shape of it). What's already in the environment wins.
 *
 *   NORFOLK_YT_STREAM_KEY    YouTube: sent to rtmps://a.rtmp.youtube.com/live2/<key> (NORFOLK_YT_RTMP_URL to change the server)
 *   NORFOLK_X_RTMP_URL       X Live Studio: the source's RTMP or RTMPS URL
 *   NORFOLK_X_STREAM_KEY     X Live Studio: the source's stream key, sent to <NORFOLK_X_RTMP_URL>/<key>
 *
 * The keys are handed to the broadcaster in its environment (STREAM_RTMP), never on a command line, where
 * any process on the machine could read them.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV_FILE = path.resolve(process.env.NORFOLK_ENV_FILE || path.join(ROOT, '.env.norfolk'));
export const YT_DEFAULT = 'rtmps://a.rtmp.youtube.com/live2';
export const PAGE = 'http://127.0.0.1:5182/?city=norfolk&stream=1';

/** KEY=value lines; # comments; optional quotes; an optional `export`. */
export function parseEnv(text) {
  const out = {};
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let v = m[2].trim();
    const q = /^(['"])(.*)\1$/.exec(v);
    v = q ? q[2] : v.replace(/\s+#.*$/, '');
    out[m[1]] = v;
  }
  return out;
}

const placeholder = (v) => !v || /^your[-_ ]|^paste|stream[-_ ]?key$|^changeme$|^x+$|^<.*>$/i.test(v);
const join = (url, key) => `${String(url).replace(/\/+$/, '')}/${key}`;

/** The targets the settings give: { targets: [{ name, url }], problems: [], notes: [], secrets: [] }. */
export function norfolkTargets(env) {
  const targets = [], problems = [], notes = [], secrets = [];
  const ytKey = (env.NORFOLK_YT_STREAM_KEY ?? '').trim();
  if (!placeholder(ytKey)) {
    const base = (env.NORFOLK_YT_RTMP_URL ?? '').trim() || YT_DEFAULT;
    if (!/^rtmps?:\/\//.test(base)) problems.push('NORFOLK_YT_RTMP_URL isn\'t an rtmp:// or rtmps:// address');
    else targets.push({ name: 'YouTube', url: join(base, ytKey) });
    secrets.push(ytKey);
  } else notes.push('YouTube: no key (NORFOLK_YT_STREAM_KEY)');
  const xUrl = (env.NORFOLK_X_RTMP_URL ?? '').trim();
  const xKey = (env.NORFOLK_X_STREAM_KEY ?? '').trim();
  if (!placeholder(xKey) || xUrl) {
    if (placeholder(xKey) && !/\/[^/]+\/[^/]+/.test(xUrl.replace(/^rtmps?:\/\//, ''))) problems.push('X: NORFOLK_X_RTMP_URL is given but NORFOLK_X_STREAM_KEY isn\'t');
    else if (!xUrl) problems.push('X: NORFOLK_X_STREAM_KEY is given but NORFOLK_X_RTMP_URL isn\'t');
    else if (!/^rtmps?:\/\//.test(xUrl)) problems.push('X: NORFOLK_X_RTMP_URL isn\'t an rtmp:// or rtmps:// address');
    else targets.push({ name: 'X', url: placeholder(xKey) ? xUrl : join(xUrl, xKey) });
    if (xKey) secrets.push(xKey);
  } else notes.push('X: no key (NORFOLK_X_RTMP_URL, NORFOLK_X_STREAM_KEY)');
  return { targets, problems, notes, secrets };
}

function loadEnv() {
  const env = { ...process.env };
  if (!existsSync(ENV_FILE)) return { env, file: null, mode: null };
  const mode = statSync(ENV_FILE).mode & 0o777;
  const fromFile = parseEnv(readFileSync(ENV_FILE, 'utf8'));
  for (const [k, v] of Object.entries(fromFile)) if (!env[k]) env[k] = v;
  return { env, file: ENV_FILE, mode };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const { env, file, mode } = loadEnv();
  const where = file ? `${path.relative(ROOT, file) || file}` : 'no .env.norfolk (environment only)';
  if (file && (mode & 0o077)) console.error(`Warning: ${where} can be read by others (mode ${mode.toString(8)}); chmod 600 ${where}`);
  const { targets, problems, notes, secrets } = norfolkTargets(env);
  const hide = (s) => secrets.reduce((t, k) => (k ? t.split(k).join('<key>') : t), String(s));
  if (check) {
    console.log(`Keys from: ${where}${file ? ` (mode ${mode.toString(8)})` : ''}`);
    for (const t of targets) console.log(`  on   ${t.name} → ${t.url.replace(/\/[^/]*$/, '/<key>')}`);
    for (const n of notes) console.log(`  off  ${n}`);
    for (const p of problems) console.log(`  problem: ${p}`);
    console.log(targets.length && !problems.length ? `${targets.length} to send to.` : 'Nothing to send to yet.');
    process.exit(targets.length && !problems.length ? 0 : 1);
  }
  if (problems.length) {
    console.error(hide(`Not going live:\n  ${problems.join('\n  ')}`));
    process.exit(1);
  }
  const rest = args.filter((a) => a !== '--check');
  const recordingOnly = rest.includes('--record') && !rest.includes('--live');
  if (!targets.length && !recordingOnly) {
    console.error(`Not going live: no Norfolk target has its key yet (${where}). See scripts/norfolk-stream.env.example.`);
    // Under launchd a refusal is a clean exit, so it isn't started again every half minute.
    process.exit(rest.includes('--service') ? 0 : 1);
  }
  const url = env.NORFOLK_STREAM_URL || PAGE;
  const pass = ['--url', url, ...rest.filter((a) => a !== '--live')];
  if (!recordingOnly) pass.push('--live');
  // Its own targets file, so a var/stream-targets.json meant for something else is never picked up.
  pass.push('--targets', path.join(ROOT, 'var', 'norfolk-broadcast', 'targets.json'));
  const child = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'stream-broadcast.mjs'), ...pass], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...env, STREAM_RTMP: recordingOnly ? '' : targets.map((t) => t.url).join(' '), STREAM_URL: url },
  });
  process.exit(child.status ?? 1);
}
