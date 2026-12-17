// What the broadcaster (scripts/stream-broadcast.mjs) is told: its command line, and where it's to send the stream.
//
// Where it sends is a list of targets, each a server and a key. They come from a file that's never committed
// (var/stream-targets.json; scripts/stream-targets.example.json is the shape of it), from --rtmp on the command
// line, and from STREAM_RTMP in the environment. A target in the file is used only if it says "enabled": true and
// its key isn't still the placeholder.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The stream page as launchd's preview serves it (scripts/launchd/com.mattmiller.sf-stream.preview.plist). */
export const DEFAULT_URL = 'http://100.91.164.68:5181/?stream=1';
export const DEFAULT_TARGETS = path.join(ROOT, 'var', 'stream-targets.json');
export const DEFAULT_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/**
 * When the page is ready to be shown. Any page: it's loaded. The stream page (?stream=1): its loading card is
 * gone too and the walk has begun (what tests/stream-test.mjs waits for).
 */
export const DEFAULT_WAIT = `document.readyState === 'complete' && (!/[?&]stream=1\\b/.test(location.search) || !!(window.stream && window.game && !game.curtain && stream.stop && stream.state !== 'starting' && stream.state !== 'cut'))`;

export const DEFAULTS = {
  url: DEFAULT_URL,
  width: 1920,
  height: 1080,
  fps: 30,
  /** What the tab is captured at. Twice the output rate: asked for 30, Chrome's capturer leaves gaps (see the report). */
  captureFps: 60,
  /** The picture between Chrome and ffmpeg (bits a second): high enough that encoding twice doesn't show. */
  captureBitrate: 12_000_000,
  videoBitrate: 6_000_000,
  /** No ceiling besides: the bitrate is constant, and VideoToolbox undershoots badly when given one (ffmpeg.mjs). */
  maxrate: 0,
  bufsize: 12_000_000,
  audioBitrate: 160_000,
  /** Seconds between keyframes. */
  keyint: 2,
  waitFor: DEFAULT_WAIT,
  waitTimeout: 120,
  /** Seconds the page is given after it's ready, before it's shown: it's still fetching and compiling for a moment. */
  settle: 3,
  statusEvery: 30,
  targetsFile: DEFAULT_TARGETS,
  chrome: DEFAULT_CHROME,
  ffmpeg: 'ffmpeg',
};

export const USAGE = `The stream page, captured whole from a headless Chrome and encoded once by ffmpeg.

  node scripts/stream-broadcast.mjs --record <file.mp4> [--duration <s>]     a local recording
  node scripts/stream-broadcast.mjs --live [--rtmp <url> ...]               to every enabled target, from one encode
  node scripts/stream-broadcast.mjs --live --dry-run                        print the ffmpeg command (keys hidden) and stop
  node scripts/stream-broadcast.mjs --check-targets                         which targets would be used (keys hidden)

  --url <url>            the page (default ${DEFAULT_URL}, or STREAM_URL)
  --record <file.mp4>    record to a file (with --live as well: the file is one more output of the same encode)
  --duration <s>         stop after this long (otherwise: until SIGINT or SIGTERM)
  --live                 send to the targets in --targets that are enabled, to --rtmp, and to STREAM_RTMP
  --rtmp <url>           one more target, key and all (rtmp:// or rtmps://); may be given more than once; means --live
  --targets <file.json>  the targets file (default var/stream-targets.json, or STREAM_TARGETS)
  --local-only           refuse any target that isn't on this machine (for trying it out)
  --dry-run              print the ffmpeg command with keys hidden, and start nothing
  --service              under launchd: with no enabled target, say so and exit 0 (so it isn't started again)
  --fps 30  --width 1920  --height 1080  --video-bitrate 6000k (constant)  --bufsize 12000k
  --maxrate <rate>       a ceiling as well (none by default: VideoToolbox stays well under the bitrate when given one)
  --audio-bitrate 160k  --keyint 2  --capture-fps 60  --capture-bitrate 12000k
  --wait-for <js>        what must be true of the page before it's shown (default: loaded, and the walk begun)
  --wait-timeout <s>     how long to wait for that (default 120) before going ahead anyway
  --settle <s>           and how long to give it after that (default 3)
  --status-every <s>     how often the status line is printed (default 30)
  --chrome <path>  --ffmpeg <path>      (or CHROME_PATH, FFMPEG_PATH)
  --verbose              Chrome's own complaints and the page's console too
  --keep-capture <file.mkv>   keep what the tab sent as well, before ffmpeg has touched it (for looking into a bad encode)

Targets: var/stream-targets.json (never committed), in the shape of scripts/stream-targets.example.json.`;

const FLAGS = new Set(['live', 'dry-run', 'service', 'verbose', 'help', 'local-only', 'check-targets', 'no-caffeinate']);
const VALUES = new Set(['url', 'record', 'keep-capture', 'duration', 'rtmp', 'targets', 'fps', 'width', 'height', 'video-bitrate', 'maxrate', 'bufsize', 'audio-bitrate', 'keyint', 'capture-fps', 'capture-bitrate', 'wait-for', 'wait-timeout', 'settle', 'status-every', 'chrome', 'ffmpeg']);

export class UsageError extends Error {}

/** "6000k", "6M", "6000000" → bits a second. */
export function bits(text, name = 'bitrate') {
  const m = /^(\d+(?:\.\d+)?)\s*([kKmM]?)$/.exec(String(text).trim());
  if (!m) throw new UsageError(`--${name}: "${text}" isn't a bitrate (6000k, 6M, 6000000)`);
  const n = Number(m[1]) * (m[2] === '' ? 1 : /k/i.test(m[2]) ? 1e3 : 1e6);
  if (!(n > 0)) throw new UsageError(`--${name}: must be more than nothing`);
  return Math.round(n);
}

function number(text, name, { min = 0, max = Infinity, whole = false } = {}) {
  const n = Number(text);
  if (text === '' || !Number.isFinite(n) || n < min || n > max || (whole && !Number.isInteger(n))) throw new UsageError(`--${name}: "${text}" should be a ${whole ? 'whole ' : ''}number from ${min}${max < Infinity ? ` to ${max}` : ''}`);
  return n;
}

/**
 * The command line, as `--name value` or `--name=value`. Gives back what was asked for and nothing else:
 * no file is read and nothing is looked up.
 */
export function parseArgs(argv, env = {}) {
  const raw = { rtmp: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new UsageError(`"${a}": what's this? (options begin with --)`);
    const eq = a.indexOf('=');
    const name = a.slice(2, eq < 0 ? undefined : eq);
    if (FLAGS.has(name)) {
      if (eq >= 0) throw new UsageError(`--${name} takes no value`);
      raw[name] = true;
    } else if (VALUES.has(name)) {
      const value = eq >= 0 ? a.slice(eq + 1) : argv[++i];
      if (value === undefined || (eq < 0 && value.startsWith('--'))) throw new UsageError(`--${name} needs a value`);
      if (name === 'rtmp') raw.rtmp.push(value);
      else raw[name] = value;
    } else throw new UsageError(`--${name}: no such option`);
  }
  const c = { ...DEFAULTS };
  c.help = !!raw.help;
  c.url = raw.url ?? (env.STREAM_URL || DEFAULTS.url);
  try {
    const u = new URL(c.url);
    if (!/^https?:$/.test(u.protocol)) throw new Error('not http');
  } catch {
    throw new UsageError(`--url: "${c.url}" isn't an http address`);
  }
  c.record = raw.record ? path.resolve(raw.record) : null;
  if (c.record && !/\.mp4$/i.test(c.record)) throw new UsageError(`--record: "${raw.record}" should end in .mp4`);
  c.duration = raw.duration === undefined ? 0 : number(raw.duration, 'duration', { min: 1 });
  c.keepCapture = raw['keep-capture'] ? path.resolve(raw['keep-capture']) : null;
  c.rtmp = raw.rtmp;
  c.live = !!raw.live || raw.rtmp.length > 0;
  c.dryRun = !!raw['dry-run'];
  c.service = !!raw.service;
  c.verbose = !!raw.verbose;
  c.localOnly = !!raw['local-only'] || env.STREAM_LOCAL_ONLY === '1';
  c.checkTargets = !!raw['check-targets'];
  c.caffeinate = !raw['no-caffeinate'];
  c.targetsFile = path.resolve(raw.targets ?? (env.STREAM_TARGETS || DEFAULTS.targetsFile));
  c.envTargets = env.STREAM_RTMP ?? '';
  if (raw.fps !== undefined) c.fps = number(raw.fps, 'fps', { min: 1, max: 60, whole: true });
  if (raw.width !== undefined) c.width = number(raw.width, 'width', { min: 160, max: 3840, whole: true });
  if (raw.height !== undefined) c.height = number(raw.height, 'height', { min: 90, max: 2160, whole: true });
  if (c.width % 2 || c.height % 2) throw new UsageError(`--width and --height must be even (H.264 4:2:0)`);
  c.captureFps = raw['capture-fps'] !== undefined ? number(raw['capture-fps'], 'capture-fps', { min: 1, max: 120, whole: true }) : Math.max(DEFAULTS.captureFps, c.fps);
  if (raw['video-bitrate'] !== undefined) c.videoBitrate = bits(raw['video-bitrate'], 'video-bitrate');
  c.maxrate = raw.maxrate !== undefined ? bits(raw.maxrate, 'maxrate') : 0;
  c.bufsize = raw.bufsize !== undefined ? bits(raw.bufsize, 'bufsize') : c.videoBitrate * 2;
  if (c.maxrate && c.maxrate < c.videoBitrate) throw new UsageError(`--maxrate is under --video-bitrate`);
  if (raw['audio-bitrate'] !== undefined) c.audioBitrate = bits(raw['audio-bitrate'], 'audio-bitrate');
  if (raw['capture-bitrate'] !== undefined) c.captureBitrate = bits(raw['capture-bitrate'], 'capture-bitrate');
  if (raw.keyint !== undefined) c.keyint = number(raw.keyint, 'keyint', { min: 0.5, max: 10 });
  if (raw['wait-for'] !== undefined) c.waitFor = raw['wait-for'];
  if (raw['wait-timeout'] !== undefined) c.waitTimeout = number(raw['wait-timeout'], 'wait-timeout', { min: 0 });
  if (raw.settle !== undefined) c.settle = number(raw.settle, 'settle', { min: 0, max: 600 });
  if (raw['status-every'] !== undefined) c.statusEvery = number(raw['status-every'], 'status-every', { min: 1 });
  c.chrome = raw.chrome ?? (env.CHROME_PATH || DEFAULTS.chrome);
  c.ffmpeg = raw.ffmpeg ?? (env.FFMPEG_PATH || DEFAULTS.ffmpeg);
  if (!c.help && !c.checkTargets && !c.live && !c.record) throw new UsageError(`Say what to do: --record <file.mp4>, or --live (or --rtmp <url>).`);
  return c;
}

// ------------------------------------------------------------------ targets

const SCHEME = /^rtmp(s|t|e|ts|te)?:\/\//i;
/** A key nobody's filled in: empty, or still what the example file says. */
const PLACEHOLDER = /^$|^your[-_ ]|^paste|stream[-_ ]?key|^changeme$|^x+$|^\*+$|^<.*>$|^\.{3}$/i;

export const isPlaceholder = (key) => PLACEHOLDER.test(String(key ?? '').trim());

/** Is this address on this machine? */
export function isLocal(url) {
  try {
    const host = new URL(url.replace(SCHEME, 'http://')).hostname.replace(/^\[|\]$/g, '');
    return host === 'localhost' || host === '::1' || /^127(\.\d{1,3}){3}$/.test(host);
  } catch {
    return false;
  }
}

/** A server and a key as the one address ffmpeg publishes to. A key that's already in the address is left there. */
export function publishUrl(url, key = '') {
  const u = String(url ?? '').trim();
  const k = String(key ?? '').trim();
  if (!SCHEME.test(u)) throw new Error(`"${u.replace(/\/\/.*/, '//…')}" isn't an rtmp:// or rtmps:// address`);
  if (/\s/.test(u) || /\s/.test(k)) throw new Error(`there's a space in the address or the key`);
  if (u.replace(SCHEME, '').replace(/[/?#].*$/, '') === '') throw new Error(`the address has no server in it`);
  return k ? `${u.replace(/\/+$/, '')}/${k}` : u;
}

/** The server's name out of an address, for saying which target is meant without saying its key. */
export function hostOf(url) {
  try {
    return new URL(String(url).replace(SCHEME, 'http://')).host;
  } catch {
    return '?';
  }
}

/**
 * The targets file as it stands: every entry, whether it's used, and if not, why not.
 * `{ targets: [{ name, enabled, usable, why, url, secrets }], problems: [string] }`. A file that isn't there
 * is no targets and no problem; one that can't be read is a problem.
 */
export function readTargets(file) {
  const out = { targets: [], problems: [], found: false };
  if (!file || !existsSync(file)) return out;
  out.found = true;
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    out.problems.push(`${path.basename(file)} isn't JSON (${e.message.replace(/\s+/g, ' ').slice(0, 80)})`);
    return out;
  }
  const list = Array.isArray(data) ? data : data?.targets;
  if (!Array.isArray(list)) {
    out.problems.push(`${path.basename(file)} has no "targets" list`);
    return out;
  }
  list.forEach((t, i) => {
    const name = typeof t?.name === 'string' && t.name.trim() ? t.name.trim() : `target ${i + 1}`;
    const entry = { name, enabled: t?.enabled === true, usable: false, why: '', url: '', secrets: [] };
    out.targets.push(entry);
    if (!t || typeof t !== 'object') return void (entry.why = 'not an entry');
    const key = typeof t.key === 'string' ? t.key.trim() : '';
    if (key && !isPlaceholder(key)) entry.secrets.push(key);
    if (!entry.enabled) return void (entry.why = t.enabled === undefined || t.enabled === false ? 'not enabled' : '"enabled" must be true or false');
    if (typeof t.url !== 'string') return void (entry.why = 'no "url"');
    if (/paste-the-|your-/i.test(t.url)) return void (entry.why = 'its address is still the placeholder');
    if (t.key !== undefined && typeof t.key !== 'string') return void (entry.why = '"key" must be text');
    // With no "key", the address has to carry it already: a server, a folder, and the key after that.
    const parts = t.url.trim().replace(SCHEME, '').replace(/[?#].*$/, '').split('/').slice(1).filter(Boolean);
    if (key ? isPlaceholder(key) : parts.length >= 2 && isPlaceholder(parts.at(-1))) return void (entry.why = 'its key is still the placeholder');
    if (!key && parts.length < 2) return void (entry.why = 'it has no key');
    try {
      entry.url = publishUrl(t.url, key);
    } catch (e) {
      return void (entry.why = e.message);
    }
    entry.secrets.push(entry.url);
    entry.usable = true;
  });
  for (const t of out.targets) if (t.enabled && !t.usable) out.problems.push(`${t.name}: enabled, but ${t.why}`);
  return out;
}

/**
 * Everywhere the stream is to go: the file's enabled targets, then --rtmp, then STREAM_RTMP (addresses with
 * their keys, separated by spaces, commas or new lines). `{ targets: [{ name, url }], secrets, problems, file }`.
 * `secrets` is every key and address that mustn't be printed, including those of targets that aren't used.
 */
export function resolveTargets(config) {
  const file = readTargets(config.targetsFile);
  const targets = [];
  const problems = [...file.problems];
  const secrets = file.targets.flatMap((t) => t.secrets);
  for (const t of file.targets) if (t.usable) targets.push({ name: t.name, url: t.url });
  const loose = [...(config.rtmp ?? []).map((u) => [u, '--rtmp']), ...String(config.envTargets ?? '').split(/[\s,]+/).filter(Boolean).map((u) => [u, 'STREAM_RTMP'])];
  loose.forEach(([u, from], i) => {
    secrets.push(u);
    try {
      const url = publishUrl(u);
      targets.push({ name: `${from} ${i + 1} (${hostOf(url)})`, url });
    } catch (e) {
      problems.push(`${from}: ${e.message}`);
    }
  });
  const seen = new Set();
  const once = targets.filter((t) => !seen.has(t.url) && seen.add(t.url));
  if (config.localOnly) for (const t of once) if (!isLocal(t.url)) problems.push(`${t.name}: not on this machine, and --local-only was asked for`);
  return { targets: once, secrets: [...new Set(secrets)], problems, file };
}
