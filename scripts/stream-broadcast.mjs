#!/usr/bin/env node
// The broadcaster: the stream page as it looks and sounds, out of a headless Chrome of its own and encoded once
// by ffmpeg, into a file or to every streaming target at once. It needs no screen (the laptop's can be locked or
// shut) and no OBS.
//
//   node scripts/stream-broadcast.mjs --record out.mp4 --duration 50     a recording
//   node scripts/stream-broadcast.mjs --live                             to every enabled target in var/stream-targets.json
//   node scripts/stream-broadcast.mjs --live --dry-run                   the ffmpeg command it would run, keys hidden
//   node scripts/stream-broadcast.mjs --check-targets                    which targets it would send to, keys hidden
//   node scripts/stream-broadcast.mjs --help                             every option
//
// How it's made (scripts/broadcast/):
//   chrome.mjs    its own Chrome: headless, a profile in a temporary folder, the real graphics card
//   capture.mjs   the whole tab (the WebGL scene and everything laid over it) and the tab's sound, recorded by a
//                 second tab and sent here down a socket as it's made
//   ffmpeg.mjs    the one encode: 1920×1080 at a constant 30 frames a second, H.264 (VideoToolbox) with a keyframe
//                 every 2 s and AAC; to an mp4, or through the tee muxer to each target
//   encoder.mjs   that ffmpeg, run and watched
//   config.mjs    the command line and the targets; redact.mjs keeps keys out of everything printed
//
// Stopping it (SIGINT, SIGTERM): the recording is stopped and its last piece sent, ffmpeg's input is closed so it
// finishes the file, and the Chrome it launched (and no other) is closed. Live, it mends itself: ffmpeg gone, it's
// started again on the same Chrome; Chrome or a tab gone, or the picture stopped, the whole thing is; a target
// gone, ffmpeg tries it again by itself while the others carry on. Every 30 s it prints how it's doing.
//
// Under launchd: scripts/stream-stack.sh start broadcast (never started unless asked for, and only with a target enabled).
import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, resolveTargets, hostOf, UsageError, USAGE } from './broadcast/config.mjs';
import { redactor } from './broadcast/redact.mjs';
import { ffmpegArgs, quoteArgs } from './broadcast/ffmpeg.mjs';
import { Capture } from './broadcast/capture.mjs';
import { Encoder } from './broadcast/encoder.mjs';

let config;
try {
  config = parseArgs(process.argv.slice(2), process.env);
} catch (e) {
  if (!(e instanceof UsageError)) throw e;
  console.error(`${e.message}\n\n${USAGE}`);
  process.exit(2);
}
if (config.help) {
  console.log(USAGE);
  process.exit(0);
}

const resolved = config.live || config.checkTargets ? resolveTargets(config) : { targets: [], secrets: [], problems: [], file: { targets: [], found: false } };
const redact = redactor(resolved.secrets);
const stamp = () => new Date().toISOString().replace('T', ' ').replace(/\.\d+Z$/, 'Z');
const log = (line) => console.log(`${stamp()} ${redact(line)}`);
const targets = resolved.targets;
const where = (t) => (t.name.includes(hostOf(t.url)) ? t.name : `${t.name} (${hostOf(t.url)})`);

// ------------------------------------------------------------------ the targets, and whether to go at all

if (config.checkTargets) {
  console.log(redact(`${path.relative(process.cwd(), config.targetsFile) || config.targetsFile}: ${resolved.file.found ? `${resolved.file.targets.length} listed` : 'not there'}`));
  for (const t of resolved.file.targets) console.log(redact(`  ${t.usable ? 'on ' : 'off'}  ${t.name}${t.usable ? ` → ${hostOf(t.url)}` : ` (${t.why})`}`));
  for (const t of targets.filter((x) => !resolved.file.targets.some((f) => f.url === x.url))) console.log(redact(`  on   ${where(t)}`));
  for (const p of resolved.problems) console.log(redact(`  problem: ${p}`));
  console.log(targets.length && !resolved.problems.length ? `${targets.length} to send to.` : `Nothing to send to.`);
  process.exit(targets.length && !resolved.problems.length ? 0 : 1);
}

if (config.live) {
  const refuse = resolved.problems.length ? resolved.problems.map((p) => `  ${p}`).join('\n') : targets.length ? '' : `  no target is enabled (${path.relative(process.cwd(), config.targetsFile) || config.targetsFile}; --rtmp; STREAM_RTMP)`;
  if (refuse) {
    console.error(redact(`Not going live:\n${refuse}`));
    // Under launchd a refusal is a clean exit: it's left stopped, not started again every half minute.
    process.exit(config.service ? 0 : 1);
  }
}

if (config.dryRun) {
  if (config.live) console.log(`Live, to ${targets.length}: ${targets.map(where).join(', ')}${config.record ? `; and recorded to ${config.record}` : ''}`);
  else console.log(`A recording: ${config.record}${config.duration ? ` (${config.duration} s)` : ''}`);
  console.log(`The page: ${config.url}, captured at ${config.width}×${config.height}, ${config.captureFps} frames a second`);
  // (Each argument has its keys taken out before the command's put together: quoting can't then hide a piece of one.)
  console.log(quoteArgs(config.ffmpeg, ffmpegArgs(config, targets).map(redact)));
  process.exit(0);
}

if (!existsSync(config.chrome)) {
  console.error(`Chrome isn't at ${config.chrome} (--chrome, or CHROME_PATH)`);
  process.exit(1);
}
const version = spawnSync(config.ffmpeg, ['-hide_banner', '-encoders'], { encoding: 'utf8' });
if (version.error || !/h264_videotoolbox/.test(version.stdout) || !/aac_at/.test(version.stdout)) {
  console.error(version.error ? `ffmpeg wouldn't run (${version.error.message}; --ffmpeg, or FFMPEG_PATH)` : `This ffmpeg has no h264_videotoolbox or no aac_at encoder.`);
  process.exit(1);
}
if (config.record) mkdirSync(path.dirname(config.record), { recursive: true });

// ------------------------------------------------------------------ running

const live = config.live;
// While it's live the machine isn't to fall asleep for want of anyone touching it. (Gone when this process is.)
const awake = live && config.caffeinate && existsSync('/usr/bin/caffeinate') ? spawn('/usr/bin/caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' }) : null;
awake?.on('error', () => {});
let capture = null;
let encoder = null;
let stopping = false;
let wake = () => {};
/** Sleeps `ms`, or until something happens that the loop should look at. */
const pause = (ms) => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms);
  wake = () => {
    clearTimeout(timer);
    resolve();
  };
});

function stop(why) {
  if (stopping) {
    // Asked twice: at once, then.
    log(`[broadcast] ${why} again: stopping at once`);
    hardStop();
    process.exit(1);
  }
  stopping = true;
  log(`[broadcast] ${why}: stopping`);
  wake();
}
function hardStop() {
  encoder?.kill('SIGKILL');
  capture?.closeNow();
  awake?.kill();
}
process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
process.on('SIGHUP', () => stop('SIGHUP'));
process.on('exit', hardStop);
process.on('uncaughtException', (e) => {
  log(`[broadcast] ${e.stack ?? e}`);
  hardStop();
  process.exit(1);
});
process.on('unhandledRejection', (e) => {
  log(`[broadcast] ${e?.stack ?? e}`);
  hardStop();
  process.exit(1);
});

const clock = (s) => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
const upSince = Date.now();
const total = { encoders: 0, captures: 0 };

/**
 * One ffmpeg on the capture as it stands, until something ends it. Gives back why:
 * 'done' (it was asked to stop, or its time was up), 'encoder' (ffmpeg went by itself), 'capture' (the picture did).
 */
async function encode() {
  const enc = (encoder = new Encoder(config, targets, log).start());
  total.encoders++;
  let ended = false; // the recording has: nothing more will come
  let lastChunk = Date.now();
  const kept = config.keepCapture ? createWriteStream(config.keepCapture) : null;
  const { mime } = await capture.record(
    (chunk) => {
      lastChunk = Date.now();
      enc.write(chunk);
      kept?.write(chunk);
    },
    () => {
      ended = true;
      wake();
    },
  );
  enc.on('exit', () => wake());
  log(`[broadcast] recording the tab as ${mime}; ffmpeg is pid ${enc.pid}`);

  // Watching it, once a second; and every five (sooner, if the status line's wanted often), asking the capturing
  // tab how it's doing.
  const lookEvery = Math.min(5000, config.statusEvery * 500);
  const fail = (kind, message) => (log(`[broadcast] ${message}`), kind);
  const secs = (ms) => Math.round(ms / 1000);
  const began = Date.now();
  const looks = []; // { at, delivered, frame }: the last minute's
  let why = '';
  let before = null;
  let lastStatus = began;
  let lastLook = 0;
  let unanswered = 0;
  let still = 0; // when the picture was first seen not to be changing
  while (!why) {
    await pause(1000);
    const now = Date.now();
    if (stopping) why = 'done';
    else if (enc.gone) why = enc.exit.code === 0 && config.duration ? 'done' : 'encoder';
    else if (capture.dead) why = 'capture';
    else if (ended) why = fail('capture', `the recording ended by itself`);
    else if (config.duration && now - began > (config.duration + 90) * 1000) why = fail('done', `${config.duration} s was asked for and ffmpeg hasn't finished: stopping it`);
    else if (enc.backlog > 256 << 20) why = fail('encoder', `ffmpeg has stopped taking its input (${enc.backlog >> 20} MB waiting)`);
    if (why || now - lastLook < lookEvery) continue;
    lastLook = now;
    let d, w;
    try {
      [d, w] = await Promise.all([capture.describe(), capture.where()]);
      unanswered = 0;
    } catch (e) {
      if (!capture.dead && !stopping && ++unanswered >= 3) why = fail('capture', `the capturing tab isn't answering (${e.message})`);
      continue;
    }
    for (const e of d.errors ?? []) log(`the capturing tab: ${e}`);
    if (d.ended || d.video?.state !== 'live') why = fail('capture', `the tab's capture has ended`);
    else if (d.recorder !== 'recording') why = fail('capture', `the recorder has stopped (${d.recorder})`);
    else if (/^chrome-error:/.test(w.href)) {
      log(`[broadcast] the page couldn't be reached: asking for it again`);
      await capture.again().catch(() => {});
    } else if (w.width !== config.width || w.height !== config.height) {
      log(`[broadcast] the page has become ${w.width}×${w.height}: putting it back to ${config.width}×${config.height}`);
      await capture.fit().catch(() => {});
    }
    if (why) break;

    // Is the picture coming, and is each stage passing it on? (A picture that isn't changing sends no frames,
    // and that by itself is nothing wrong; frames coming and not going on is.)
    looks.push({ at: now, delivered: d.video.delivered, frame: enc.progress.frame });
    while (looks[0].at < now - 60000) looks.shift();
    const ago = looks.find((l) => l.at >= now - 21000 && l.at <= now - 19000) ?? (now - looks[0].at >= 19000 ? looks[0] : null);
    const coming = ago ? d.video.delivered - ago.delivered : -1;
    if (coming > 100 && now - lastChunk > 15000) why = fail('capture', `frames are coming from the tab and nothing's been recorded for ${secs(now - lastChunk)} s`);
    else if (coming > 100 && enc.progress.frame === ago.frame && now - began > 30000) why = fail('encoder', `frames are coming from the tab and ffmpeg has made none of them for ${secs(now - ago.at)} s`);
    else if (coming === 0) {
      still ||= ago.at;
      if (now - still > 300000) why = fail('capture', `the picture hasn't changed for ${secs(now - still)} s`);
      else if (now - still > 30000 && now - still < 36000) log(`[broadcast] the picture hasn't changed for ${secs(now - still)} s (a page that's standing still sends no frames)`);
    } else if (coming > 0) still = 0;
    if (why) break;

    const s = { at: now, delivered: d.video.delivered, discarded: d.video.discarded, in: enc.in, frame: enc.progress.frame, dup: enc.progress.dup, drop: enc.progress.drop, bytes: enc.video.bytes };
    before ??= s;
    if (now - lastStatus >= config.statusEvery * 1000 - lookEvery / 2 && s !== before) {
      log(statusLine(before, s, enc, d));
      [before, lastStatus] = [s, now];
    }
  }

  // However it ended: the recording's stopped (its last piece sent), then ffmpeg's input closed so it finishes.
  if (!capture.dead) await capture.stop();
  kept?.end();
  const exit = await enc.finish(why === 'done' ? 30000 + (config.record ? 30000 : 0) : 8000);
  const p = enc.progress;
  log(`[broadcast] ffmpeg ended (${exit.signal ?? `exit ${exit.code}`}) after ${clock((Date.now() - began) / 1000)}: ${p.frame} frames, ${p.dup} repeated, ${p.drop} dropped, a keyframe every ${enc.video.widestKeyGap || '?'} frames at most`);
  encoder = null;
  return { why, exit, frames: p.frame };
}

function statusLine(a, b, enc, d) {
  const dt = (b.at - a.at) / 1000;
  const per = (x, y) => (y - x) / dt;
  const made = b.frame - a.frame;
  const dup = b.dup - a.dup;
  const parts = [
    `up ${clock((b.at - upSince) / 1000)}`,
    `tab ${per(a.delivered, b.delivered).toFixed(1)} fps (${b.discarded - a.discarded} discarded) ${(per(a.in, b.in) * 8 / 1e6).toFixed(1)} Mb/s`,
    `out ${per(a.frame, b.frame).toFixed(2)} fps, ${dup} repeated (${made ? ((100 * dup) / made).toFixed(1) : '0.0'}%), ${b.drop - a.drop} dropped`,
    `video ${Math.round((per(a.bytes, b.bytes) * 8) / 1000)} kb/s`,
    `speed ${Number.isNaN(enc.progress.speed) ? '?' : enc.progress.speed.toFixed(2)}×`,
    `frames ${b.frame}`,
  ];
  if (enc.targets.length) parts.push(`targets ${enc.targets.filter((t) => !t.down).length}/${enc.targets.length} up${enc.targets.filter((t) => t.down).map((t) => `; ${t.name} down ${Math.round((b.at - t.down) / 1000)} s${t.why ? ` (${t.why})` : ''}`).join('')}`);
  if (d.waiting > 8 << 20) parts.push(`${d.waiting >> 20} MB waiting in the tab`);
  if (total.encoders > 1 || total.captures > 1) parts.push(`restarts: ffmpeg ${total.encoders - 1}, Chrome ${total.captures - 1}`);
  return `[status] ${parts.join(' | ')}`;
}

/** Chrome and the capture, then ffmpeg on it for as long as it lasts. Gives back whether it ended as it was meant to. */
async function session() {
  capture = new Capture(config, log);
  total.captures++;
  capture.on('died', (why) => {
    log(`[broadcast] ${why}`);
    wake();
  });
  try {
    log(`[broadcast] starting Chrome for ${config.url}`);
    const got = await capture.open();
    log(`[broadcast] capturing the tab: ${got.video.width}×${got.video.height} at ${got.video.fps} frames a second, sound ${got.audio.silent ? 'none' : `${got.audio.rate} Hz × ${got.audio.channels}`}; Chrome is pid ${capture.chrome.pid}`);
    for (let again = 0; ; again++) {
      if (stopping) return true;
      const began = Date.now();
      const { why, exit } = await encode();
      if (why === 'done') return stopping || exit.code === 0;
      if (!live || why === 'capture' || capture.dead) return false;
      // ffmpeg went by itself and the capture's fine: another ffmpeg on the same Chrome, after a moment
      // (longer if the last one didn't last).
      const wait = Date.now() - began > 60000 ? 1000 : Math.min(30000, 2000 * 2 ** Math.min(again, 4));
      log(`[broadcast] starting ffmpeg again in ${wait / 1000} s`);
      await pause(wait);
    }
  } finally {
    encoder?.kill('SIGKILL');
    await capture.close();
    capture = null;
  }
}

let ok = false;
if (!live) {
  log(`[broadcast] recording ${config.record}${config.duration ? ` for ${config.duration} s` : ' until stopped'}`);
  try {
    ok = await session();
  } catch (e) {
    log(`[broadcast] ${e.message}`);
  }
  if (ok && existsSync(config.record)) log(`[broadcast] wrote ${config.record} (${(statSync(config.record).size / 1e6).toFixed(1)} MB)`);
  else ok = false;
} else {
  log(`[broadcast] live to ${targets.length}: ${targets.map(where).join(', ')}${config.record ? `; and recording ${config.record}` : ''}`);
  for (let failures = 0; !stopping; ) {
    const began = Date.now();
    let fine = false;
    try {
      fine = await session();
    } catch (e) {
      log(`[broadcast] ${e.message}`);
    }
    if (stopping || (fine && config.duration)) {
      ok = true;
      break;
    }
    // It ended and wasn't meant to: all of it again, sooner if it had been going a while.
    failures = Date.now() - began > 120000 ? 0 : failures + 1;
    const wait = Math.min(60000, 2000 * 2 ** Math.min(failures, 5));
    log(`[broadcast] starting again in ${wait / 1000} s`);
    await pause(wait);
  }
  ok = ok || stopping;
}
awake?.kill();
log(`[broadcast] stopped${ok ? '' : ' (it did not end well)'}`);
process.exit(ok ? 0 : 1);
