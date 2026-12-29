// The broadcaster (scripts/stream-broadcast.mjs, scripts/broadcast/): a page captured whole out of a headless Chrome
// (the WebGL picture, what's laid over it, and its sound) and encoded once by ffmpeg, into an mp4 or out to every
// streaming target at once. Stream keys are never printed. Nothing here goes anywhere but this machine: the "live"
// part sends to listeners on 127.0.0.1 that this file starts itself, and the broadcaster is told --local-only.
//
//   node tests/broadcast-test.mjs [--skip=config,targets,redact,tee,pacer,cli,stack,smoke,sigint,live,heal] [--keep]
//
// [config] the command line. [targets] the targets file: what's used and what's refused. [redact] keys kept out of
// what's printed. [tee] the string ffmpeg's tee muxer is given, and that ffmpeg reads it as meant (awkward names
// included). [pacer] 60 frames a second brought down to 30: the rule in JavaScript, and ffmpeg's two expressions
// held to it. [cli] --dry-run, --check-targets, refusing to go live. [stack] scripts/stream-stack.sh refusing to
// start the broadcaster with no target. Then, with Chrome and an ffmpeg that has VideoToolbox (skipped if either's
// missing): [smoke] eight seconds of a test page recorded and looked at with ffprobe; [sigint] a recording stopped
// by SIGINT, whole and with nothing left running; [live] two local listeners and one that isn't there; [heal] its
// ffmpeg killed, then its Chrome, and it carries on by itself.
// Everything it writes goes in a temporary folder (--keep leaves it).
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createServer as createTcp } from 'node:net';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, readTargets, resolveTargets, publishUrl, isPlaceholder, isLocal, bits, UsageError, DEFAULTS, DEFAULT_URL } from '../scripts/broadcast/config.mjs';
import { redactor, redact, MASK } from '../scripts/broadcast/redact.mjs';
import { teeEscape, teeSlave, teeString, RTMP_OPTIONS, pace, paceExpressions, PACE, ffmpegArgs, quoteArgs, videoFilter, Progress, Packets } from '../scripts/broadcast/ffmpeg.mjs';
import { chromeArgs, sweepProfiles, PROFILE_PREFIX } from '../scripts/broadcast/chrome.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BROADCAST = path.join(ROOT, 'scripts/stream-broadcast.mjs');
const skip = (process.argv.find((a) => a.startsWith('--skip='))?.slice(7) ?? '').split(',');
const KEEP = process.argv.includes('--keep');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
let failed = 0;
let skipped = 0;
const check = (name, ok, detail = '') => {
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  return !!ok;
};
const pass = (name, why) => {
  skipped++;
  console.log(`SKIP ${name} — ${why}`);
};
const J = (x) => JSON.stringify(x);
const tmp = mkdtempSync(path.join(tmpdir(), 'broadcast-test-'));
const throws = (f, kind = Error) => {
  try {
    f();
  } catch (e) {
    return e instanceof kind ? e.message || true : false;
  }
  return false;
};
const FFMPEG = process.env.FFMPEG_PATH ?? 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH ?? 'ffprobe';
const encoders = spawnSync(FFMPEG, ['-hide_banner', '-encoders'], { encoding: 'utf8' });
const hasFfmpeg = !encoders.error && encoders.status === 0 && !spawnSync(FFPROBE, ['-version']).error;
const hasEncoders = hasFfmpeg && /h264_videotoolbox/.test(encoders.stdout) && /aac_at/.test(encoders.stdout);
const hasChrome = existsSync(process.env.CHROME_PATH ?? DEFAULTS.chrome);
const real = hasEncoders && hasChrome ? '' : !hasChrome ? `no Chrome at ${process.env.CHROME_PATH ?? DEFAULTS.chrome}` : !hasFfmpeg ? 'no ffmpeg and ffprobe' : 'this ffmpeg has no h264_videotoolbox or aac_at';

// ------------------------------------------------------------------ the command line

if (!skip.includes('config')) {
  const c = parseArgs(['--record', 'out/a.mp4']);
  check(`[config] --record alone: the stream page at 1920×1080, 30 frames a second, 6000k, a keyframe every 2 s, sound at 160k; captured at 60`, c.url === DEFAULT_URL && c.url === 'http://100.91.164.68:5181/?stream=1' && c.width === 1920 && c.height === 1080 && c.fps === 30 && c.videoBitrate === 6e6 && c.keyint === 2 && c.audioBitrate === 160e3 && c.captureFps === 60 && !c.live && c.record === path.resolve('out/a.mp4') && c.duration === 0, J({ url: c.url, fps: c.fps, capture: c.captureFps }));
  const d = parseArgs(['--record=b.mp4', '--duration=50', '--url', 'http://127.0.0.1:1/x?y=1', '--video-bitrate', '4500k', '--fps=25', '--status-every', '5'], {});
  check(`[config] "--name value" and "--name=value" both, with numbers and bitrates read`, d.duration === 50 && d.url === 'http://127.0.0.1:1/x?y=1' && d.videoBitrate === 4.5e6 && d.fps === 25 && d.statusEvery === 5 && d.bufsize === 9e6 && d.maxrate === 0, J({ duration: d.duration, bitrate: d.videoBitrate, bufsize: d.bufsize }));
  check(`[config] a bitrate as 6000k, 6M or 6000000`, bits('6000k') === 6e6 && bits('6M') === 6e6 && bits('6000000') === 6e6 && bits('2.5m') === 2.5e6 && !!throws(() => bits('fast'), UsageError) && !!throws(() => bits('0'), UsageError));
  const l = parseArgs(['--rtmp', 'rtmp://127.0.0.1/live/a', '--rtmp=rtmp://127.0.0.1/live/b'], { STREAM_RTMP: 'rtmp://127.0.0.1/live/c', STREAM_URL: 'http://127.0.0.1:9/' });
  check(`[config] --rtmp (as often as wanted) means live; STREAM_URL and STREAM_RTMP are taken from the environment`, l.live && l.rtmp.length === 2 && l.envTargets.includes('/live/c') && l.url === 'http://127.0.0.1:9/' && !l.record);
  const wrong = [[], ['--record', 'a.mov'], ['--record'], ['--live', '--fps', '0'], ['--record', 'a.mp4', '--width', '1921'], ['--record', 'a.mp4', '--nonsense'], ['--record', 'a.mp4', '--url', 'ftp://x/'], ['stray'], ['--live=yes'], ['--record', 'a.mp4', '--duration', 'soon'], ['--record', 'a.mp4', '--maxrate', '1000k'], ['--record', '--live']];
  const told = wrong.map((a) => throws(() => parseArgs(a, {}), UsageError));
  check(`[config] what makes no sense is refused, and said why: nothing to do, a file that isn't .mp4, a missing value, an odd width, an unknown option…`, told.every(Boolean), J(told.map((t) => String(t).slice(0, 40))));
  check(`[config] --live --record together: both; --service, --dry-run, --local-only, --verbose are switches`, (() => { const x = parseArgs(['--live', '--record', 'a.mp4', '--service', '--dry-run', '--local-only', '--verbose'], {}); return x.live && !!x.record && x.service && x.dryRun && x.localOnly && x.verbose; })());
  const args = chromeArgs({ profile: '/tmp/p', width: 1920, height: 1080, token: 'tok' });
  check(`[config] Chrome is its own: headless, a profile of its own, the debugging pipe (no port), the graphics card, sound without a click, and the tab picked by title`, args.includes('--headless=new') && args.includes('--user-data-dir=/tmp/p') && args.includes('--remote-debugging-pipe') && !args.some((a) => a.startsWith('--remote-debugging-port')) && args.includes('--enable-gpu') && args.includes('--autoplay-policy=no-user-gesture-required') && args.includes('--auto-select-tab-capture-source-by-title=tok') && args.includes('--force-device-scale-factor=1') && !args.includes('--mute-audio'), '');
  // A profile left by a broadcaster that was killed outright is cleared away by the next one; one in use isn't.
  const profiles = path.join(tmp, 'profiles');
  const [left, fresh, used, other] = [`${PROFILE_PREFIX}left01`, `${PROFILE_PREFIX}fresh1`, `${PROFILE_PREFIX}used01`, 'someone-elses'].map((n) => path.join(profiles, n));
  for (const d of [left, fresh, used, other]) mkdirSync(path.join(d, 'Default'), { recursive: true });
  const before = new Date(Date.now() - 10 * 60_000);
  for (const d of [left, used, other]) utimesSync(d, before, before);
  const user = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)', '--', `--user-data-dir=${used}`], { stdio: 'ignore' });
  await sleep(500);
  const inUse = user.exitCode === null;
  const swept = sweepProfiles(profiles);
  user.kill();
  check(`[config] a profile left behind by a broadcaster that was killed outright is cleared away by the next; one still in use, one just made, and anyone else's folder are left`, inUse && swept === 1 && !existsSync(left) && existsSync(fresh) && existsSync(used) && existsSync(other), J({ swept, inUse }));
}

// ------------------------------------------------------------------ the targets file

const KEY = 'k3y-AbCd-1234-efgh-5678';
const targetsFile = (name, data) => {
  const f = path.join(tmp, name);
  writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data));
  return f;
};
if (!skip.includes('targets')) {
  const example = JSON.parse(readFileSync(path.join(ROOT, 'scripts/stream-targets.example.json'), 'utf8'));
  const names = example.targets.map((t) => t.name);
  check(`[targets] the example lists YouTube, Twitch, Restream, Kick and X, each with a name, an address, a placeholder for a key, and "enabled": false`, ['YouTube', 'Twitch', 'Restream', 'Kick', 'X'].every((n) => names.includes(n)) && example.targets.every((t) => t.enabled === false && /^rtmps?:\/\//.test(t.url) && isPlaceholder(t.key) && t.name), J(names));
  const asIs = readTargets(path.join(ROOT, 'scripts/stream-targets.example.json'));
  check(`[targets] as it stands the example sends nowhere, and that's no problem`, asIs.found && asIs.targets.length === 5 && asIs.targets.every((t) => !t.usable && !t.enabled) && asIs.problems.length === 0, J(asIs.problems));
  const on = readTargets(targetsFile('on.json', { targets: example.targets.map((t) => ({ ...t, enabled: true })) }));
  check(`[targets] switched on with its placeholders still in, every one is refused: a placeholder is never sent as a key`, on.targets.every((t) => t.enabled && !t.usable && /placeholder/.test(t.why)) && on.problems.length === 5, J(on.targets.map((t) => t.why)));
  const mixed = readTargets(targetsFile('mixed.json', { targets: [
    { name: 'One', url: 'rtmps://a.rtmps.youtube.com/live2', key: KEY, enabled: true },
    { name: 'Two', url: 'rtmp://live.example.net/app/', key: 'second-key-0000', enabled: true },
    { name: 'Off', url: 'rtmp://live.example.net/app', key: 'off-key-9999', enabled: false },
    { name: 'InUrl', url: 'rtmp://live.example.net/app/key-in-the-address', enabled: true },
    { name: 'Web', url: 'https://example.net/app', key: 'abcd1234', enabled: true },
    { name: 'NoKey', url: 'rtmp://live.example.net/app', enabled: true },
    { name: 'Maybe', url: 'rtmp://live.example.net/app', key: 'abcd1234', enabled: 'yes' },
  ] }));
  const by = Object.fromEntries(mixed.targets.map((t) => [t.name, t]));
  check(`[targets] an enabled target is its address and its key joined with one slash; a key already in the address is left there`, by.One.usable && by.One.url === `rtmps://a.rtmps.youtube.com/live2/${KEY}` && by.Two.url === 'rtmp://live.example.net/app/second-key-0000' && by.InUrl.usable && by.InUrl.url === 'rtmp://live.example.net/app/key-in-the-address', J([by.One.url.replace(KEY, '…'), by.Two.url]));
  check(`[targets] one that's off is left out; an address that isn't rtmp, no key at all, or "enabled" that isn't true or false: refused, and said`, !by.Off.usable && !by.Web.usable && !by.NoKey.usable && !by.Maybe.usable && mixed.problems.length === 2 && mixed.problems.some((p) => /Web/.test(p)) && mixed.problems.some((p) => /NoKey/.test(p)), J(mixed.problems));
  check(`[targets] every key in the file is a secret, used or not`, mixed.targets.flatMap((t) => t.secrets).includes('off-key-9999') && mixed.targets.flatMap((t) => t.secrets).includes(KEY));
  check(`[targets] no file is no targets; a file that isn't JSON, or has no list, is a problem`, !readTargets(path.join(tmp, 'none.json')).found && readTargets(targetsFile('bad.json', '{ nope')).problems.length === 1 && readTargets(targetsFile('odd.json', { target: [] })).problems.length === 1);
  const all = resolveTargets({ targetsFile: targetsFile('two.json', [{ name: 'File', url: 'rtmp://127.0.0.1:1935/live', key: KEY, enabled: true }]), rtmp: ['rtmp://127.0.0.1:1936/live/from-flag', `rtmp://127.0.0.1:1935/live/${KEY}`], envTargets: 'rtmp://localhost/live/from-env, http://nope/x', localOnly: true });
  check(`[targets] the file's, then --rtmp, then STREAM_RTMP; the same address twice is sent to once; a bad one is a problem`, all.targets.length === 3 && all.targets[0].name === 'File' && /--rtmp/.test(all.targets[1].name) && /STREAM_RTMP/.test(all.targets[2].name) && all.problems.length === 1 && /STREAM_RTMP/.test(all.problems[0]), J([all.targets.map((t) => t.name), all.problems]));
  const away = resolveTargets({ targetsFile: path.join(tmp, 'none.json'), rtmp: ['rtmp://live.example.net/app/abcd'], envTargets: '', localOnly: true });
  check(`[targets] --local-only: anything not on this machine is refused`, away.problems.length === 1 && /local-only/.test(away.problems[0]) && isLocal('rtmp://127.0.0.1:1935/a/b') && isLocal('rtmps://localhost/a') && isLocal('rtmp://[::1]:1935/a') && !isLocal('rtmp://live.example.net/a') && !isLocal('rtmp://127.0.0.1.example.net/a'));
  check(`[targets] an address with a space in it, or no server, isn't one`, !!throws(() => publishUrl('rtmp://a/b c', 'k')) && !!throws(() => publishUrl('rtmp:///app', 'k')) && !!throws(() => publishUrl('rtmp://a/b', 'k k')) && publishUrl('rtmps://a/b///', 'k') === 'rtmps://a/b/k');
  check(`[targets] var/stream-targets.json is never committed`, spawnSync('git', ['check-ignore', '-q', 'var/stream-targets.json'], { cwd: ROOT }).status === 0 && spawnSync('git', ['ls-files', '--error-unmatch', 'var/stream-targets.json'], { cwd: ROOT }).status !== 0);
}

// ------------------------------------------------------------------ keys kept out of what's printed

if (!skip.includes('redact')) {
  const url = `rtmps://a.rtmps.youtube.com/live2/${KEY}`;
  const r = redactor([KEY, url]);
  const lines = [
    `[fifo @ 0x78bac24c80] [error] Error opening ${url}: Connection refused`,
    `[info] Output #0, tee, to '[f=flv:onfail=ignore]${url}|[f=flv]rtmp://live.example.net/app/${KEY}':`,
    `playpath=${KEY} app=live2`,
    `key is ${KEY}.`,
  ];
  const out = lines.map(r);
  check(`[redact] a key that's known is taken out wherever it is: in an address, in ffmpeg's own messages, by itself`, out.every((l) => !l.includes(KEY) && l.includes(MASK)) && out[0].includes('a.rtmps.youtube.com/live2/') && out[0].includes('Connection refused'), out[0]);
  const unknown = ['rtmp://live.example.net/app/not-told-about-this-one', 'rtmps://user:hunter22@ingest.example.net:443/live/abc/def?token=zzz', `rtmp://live.example.net/app?streamkey=querykey1`, `[f=flv]rtmp://h/app/we\\|ird\\'key|[f=flv]rtmp://h2/live/other`].map(redact);
  check(`[redact] and one nobody told it about: any rtmp address is cut back to its server and first folder, name, password and query gone`, unknown[0] === `rtmp://live.example.net/app/${MASK}` && unknown[1] === `rtmps://${MASK}@ingest.example.net:443/live/${MASK}` && unknown[2] === `rtmp://live.example.net/app?${MASK}` && unknown[3] === `[f=flv]rtmp://h/app/${MASK}|[f=flv]rtmp://h2/live/${MASK}`, J(unknown));
  const odd = `we|ird'k\\ey`;
  check(`[redact] a key with |, ' or \\ in it, as it's written inside the tee string and inside a URL`, !redactor([odd])(`${teeEscape(odd)} ${encodeURIComponent(odd)} ${odd}`).includes('ird'), redactor([odd])(`${teeEscape(odd)} ${encodeURIComponent(odd)} ${odd}`));
  check(`[redact] a Twitch key by its shape, and key=…, token=… by their names`, redact('live_123456789_AbCdEfGhIjKlMnOpQrStUv ok') === `${MASK} ok` && redact('https://x/y?key=abc123&token=def456&z=1') === `https://x/y?key=${MASK}&token=${MASK}&z=1`);
  check(`[redact] what isn't secret is left alone, an address with no key too; doing it twice changes nothing`, redact('frame=  720 fps= 31 bitrate=N/A speed=1.02x') === 'frame=  720 fps= 31 bitrate=N/A speed=1.02x' && redact('rtmp://live.example.net/app') === 'rtmp://live.example.net/app' && r(r(lines[1])) === r(lines[1]) && redactor(['', 'ab', null, 7])('ab cd') === 'ab cd');
  const config = { ...DEFAULTS, record: null, duration: 0 };
  const args = ffmpegArgs(config, [{ name: 'A', url }, { name: 'B', url: `rtmp://live.example.net/app/${odd}` }]);
  const cmd = quoteArgs('ffmpeg', args.map(redactor([KEY, url, odd])));
  check(`[redact] the whole ffmpeg command, as --dry-run prints it: no key in it nor a piece of one, the servers still there`, args.join(' ').includes(KEY) && !cmd.includes(KEY) && !cmd.includes('ird') && !/k\\+ey/.test(cmd) && cmd.includes(`a.rtmps.youtube.com/live2/${MASK}|`) && cmd.includes(`live.example.net/app/${MASK}`) && !quoteArgs('ffmpeg', args.map(redact)).includes(KEY), cmd.match(/\]rtmps?:\/\/[^|']+/g)?.join(' '));
}

// ------------------------------------------------------------------ the tee string

if (!skip.includes('tee')) {
  check(`[tee] in a name or address, \\ ' and | are escaped (they mean something to tee), and nothing else is touched`, teeEscape(`a|b'c\\d`) === `a\\|b\\'c\\\\d` && teeEscape('rtmps://h:443/app/key-1_2?x=y&z') === 'rtmps://h:443/app/key-1_2?x=y&z' && teeEscape(' a ') === '\\ a\\ ');
  const one = teeSlave('rtmp://h/app/k', RTMP_OPTIONS);
  check(`[tee] a target: FLV, a failure of its own ignored, and a queue of its own that tries again by itself`, one.startsWith('[f=flv:onfail=ignore:flvflags=no_duration_filesize:fifo_options=attempt_recovery=1\\\\:recover_any_error=1\\\\:') && one.endsWith(']rtmp://h/app/k') && /drop_pkts_on_overflow=1/.test(one) && /restart_with_keyframe=1/.test(one), one);
  const s = teeString([{ url: 'rtmp://h1/app/k1' }, { url: 'rtmps://h2:443/live/k|2' }], '/tmp/a b.mp4');
  check(`[tee] every output in one string, a | between them: each target, then the mp4 (written straight, no queue)`, s.split(/(?<!\\)\|/).length === 4 && s.includes(']rtmp://h1/app/k1|[') && s.includes(']rtmps://h2:443/live/k\\|2|[') && s.includes('[f=mp4:movflags=+faststart:onfail=ignore:use_fifo=0]/tmp/a b.mp4|') && s.endsWith('[f=hls:hls_time=2:hls_list_size=6:hls_flags=delete_segments+append_list+independent_segments+temp_file:onfail=ignore:use_fifo=0]/Users/mattmiller/var/live-hls/norfolk/stream.m3u8'), s.replace(/fifo_options=[^\]]+/g, 'fifo_options=…'));
  check(`[tee] an option that would need escaping isn't written at all`, !!throws(() => teeSlave('x', { f: 'fl|v' })) && !!throws(() => teeSlave('x', { 'a]b': 1 })));
  const live = ffmpegArgs({ ...DEFAULTS, record: null, duration: 0 }, [{ url: 'rtmp://h1/app/k1' }, { url: 'rtmp://h2/app/k2' }]);
  const rec = ffmpegArgs({ ...DEFAULTS, record: '/tmp/x.mp4', duration: 50 }, []);
  const has = (a, ...seq) => a.some((_, i) => seq.every((v, j) => a[i + j] === v));
  check(`[tee] live: one encode (one -c:v, one -c:a) into the tee muxer, global headers for FLV, every target in the one string`, live.filter((a) => a === '-c:v').length === 1 && live.filter((a) => a === '-c:a').length === 1 && has(live, '-f', 'tee') && has(live, '-use_fifo', '1') && has(live, '-flags', '+global_header') && live.at(-1).split(/(?<!\\)\|/).length === 3 && !live.includes('-movflags'));
  check(`[tee] the encode itself: VideoToolbox H.264 high, 4:2:0, 6000k constant, a keyframe every 60 frames, 30 a second and constant; AAC from AudioToolbox, 48 kHz stereo, 160k`, [rec, live].every((a) => has(a, '-c:v', 'h264_videotoolbox') && has(a, '-profile:v', 'high') && has(a, '-pix_fmt', 'yuv420p') && has(a, '-b:v', '6000k') && has(a, '-constant_bit_rate', '1') && has(a, '-bufsize', '12000k') && !a.includes('-maxrate') && has(a, '-g', '60') && has(a, '-r', '30') && has(a, '-fps_mode', 'cfr') && has(a, '-c:a', 'aac_at') && has(a, '-ar', '48000') && has(a, '-ac', '2') && has(a, '-b:a', '160k') && has(a, '-f', 'matroska', '-i', 'pipe:0')));
  check(`[tee] a recording: an mp4 with its index at the front, for as long as asked`, has(rec, '-movflags', '+faststart') && has(rec, '-f', 'mp4') && has(rec, '-t', '50') && rec.at(-1) === '/tmp/x.mp4' && !rec.includes('tee'));
  check(`[tee] ffmpeg's progress report and its packet lines are read in whatever pieces they come`, (() => { const p = new Progress(); const a = p.feed('frame=30\nfps=29.9\ndup_frames=1\ndrop_fra'); const b = p.feed('mes=0\nspeed=1.01x\nout_time_us=1000000\ntotal_size=N/A\nprogress=continue\nframe=60\nprogress=end\n'); const k = new Packets(); const x = k.feed('0 9000 K\n1 30'); const y = k.feed('00 N\n'); return a.length === 0 && b.length === 2 && b[0].frame === 30 && b[0].dup === 1 && b[0].speed === 1.01 && b[0].time === 1 && Number.isNaN(b[0].size) && b[1].end && x.length === 1 && x[0].key && y[0].size === 3000 && !y[0].key; })());
  if (!hasFfmpeg) pass('[tee] ffmpeg reads the string as it is meant', 'no ffmpeg');
  else {
    // The real thing, with files where the targets would be: names with everything awkward in them, each behind
    // the same options a target gets.
    const dir = path.join(tmp, 'tee');
    mkdirSync(dir);
    const awkward = [path.join(dir, `a|b 'c'.flv`), path.join(dir, 'd[e]=f:g.flv')];
    const str = [...awkward.map((f) => teeSlave(f, RTMP_OPTIONS)), teeSlave(path.join(dir, 'h i.flv'), { f: 'flv', onfail: 'ignore', use_fifo: 0 })].join('|');
    const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '1', '-c:v', 'flv', '-c:a', 'aac', '-flags', '+global_header', '-map', '0:v', '-map', '1:a', '-f', 'tee', '-use_fifo', '1', str], { encoding: 'utf8' });
    const made = [...awkward, path.join(dir, 'h i.flv')].map((f) => existsSync(f) && statSync(f).size > 2000);
    check(`[tee] ffmpeg reads the string as it's meant: three outputs, each under its own name ("a|b 'c'.flv", "d[e]=f:g.flv", "h i.flv"), two behind a target's own options`, r.status === 0 && made.every(Boolean), `${J(made)} ${r.stderr.trim().slice(0, 200)}`);
  }
}

// ------------------------------------------------------------------ the pacer

/** Frame times: `fps` a second for `secs`, each `jitter()` ms off, without the frames `missing(i)` says are. */
const frames = (fps, secs, { jitter = () => 0, missing = () => false } = {}) => {
  const out = [];
  for (let i = 0; i < fps * secs; i++) if (!missing(i)) out.push(Math.round((i * 1000) / fps + jitter(i)) * 0.001);
  return out;
};
/** What became of them: the slots given, how many slots were left empty, and the gaps between the frames taken (ms). */
const paced = (times, fps = 30) => {
  const slots = pace(times, fps);
  const kept = slots.map((s, i) => [s, times[i]]).filter(([s]) => s >= 0);
  const steps = kept.slice(1).map(([, t], i) => Math.round((t - kept[i][1]) * 1000));
  return { slots: kept.map(([s]) => s), empty: kept.at(-1)[0] - kept[0][0] + 1 - kept.length, steps, taken: kept.length, rising: kept.every(([s], i) => i === 0 || s > kept[i - 1][0]) };
};
const wobble = (i) => Math.sin(i * 12.9898) * 2; // ±2 ms, the same every time
if (!skip.includes('pacer')) {
  let p = paced(frames(60, 20));
  check(`[pacer] 60 frames a second, even: every other frame, the same ones throughout, no slot empty`, p.taken === 600 && p.empty === 0 && p.steps.every((s) => s === 33 || s === 34) && p.rising, J({ taken: p.taken, empty: p.empty }));
  p = paced(frames(60, 60, { jitter: wobble }));
  check(`[pacer] the same with each frame up to 2 ms early or late: still every other frame, never hopping between the two sets`, p.taken === 1800 && p.empty === 0 && p.steps.every((s) => s >= 29 && s <= 38), J({ taken: p.taken, empty: p.empty, steps: [Math.min(...p.steps), Math.max(...p.steps)] }));
  p = paced(frames(60, 20, { jitter: wobble, missing: (i) => i % 61 === 30 }));
  const long = p.steps.filter((s) => s > 40).length;
  check(`[pacer] a frame missing now and then (one in 61): no slot goes empty for it; the next frame's taken a little late and the cadence picked up again`, p.empty === 0 && p.taken === 600 && long > 0 && long <= 20 && p.steps.every((s) => s <= 55), J({ taken: p.taken, empty: p.empty, longSteps: long }));
  p = paced(frames(30, 20, { jitter: wobble }));
  check(`[pacer] 30 a second already: every frame taken, each in its own slot`, p.taken === 600 && p.empty === 0);
  p = paced(frames(48, 20, { jitter: wobble }));
  check(`[pacer] 48 a second (a page that can't keep up): still one for every slot`, p.taken === 600 && p.empty === 0, J({ taken: p.taken, empty: p.empty }));
  p = paced(frames(24, 20));
  check(`[pacer] 24 a second: every frame taken, and one slot in five left for the frame before (there's nothing else to put there)`, p.taken === 480 && p.empty >= 115 && p.empty <= 121 && p.rising, J({ taken: p.taken, empty: p.empty }));
  p = paced([...frames(60, 5), ...frames(60, 5).map((t) => t + 6.3)]);
  check(`[pacer] the picture stops for 1.3 s and comes back: the slots it missed are left empty (${39}) and it carries on in step with the clock`, p.empty === 39 && p.rising && Math.abs(p.slots.at(-1) - Math.round((6.3 + 5 - 1 / 60) * 30)) <= 1, J({ empty: p.empty, last: p.slots.at(-1) }));
  // Two clocks that don't agree: the tab's "60 a second" a little fast or slow against ffmpeg's 30.
  for (const hz of [59.94, 60.06]) {
    const t = Array.from({ length: Math.round(hz * 600) }, (_, i) => Math.round((i * 1000) / hz + wobble(i)) * 0.001);
    p = paced(t);
    const odd = p.steps.filter((s) => s < 25 || s > 42).length;
    const slips = Math.round(Math.abs(hz - 60) * 600); // the tab's frames gained or lost in ten minutes, each of them half a slot
    check(`[pacer] ten minutes at ${hz} a second: it steps across to the other set of frames once for each frame the clocks slip (${slips}), never back and forth; no slot empty`, p.empty === 0 && odd >= slips - 2 && odd <= slips + 2 && p.taken === 18000, J({ steps: odd, empty: p.empty, taken: p.taken }));
  }
  check(`[pacer] no slot is given twice and none goes backwards, whatever comes (frames at random, some on top of each other)`, (() => { let t = 0; const times = Array.from({ length: 5000 }, (_, i) => (t += ((i * 7919) % 97) / 1000)); const q = paced(times); return q.rising && pace([1, 1, 1, 1.001]).filter((s) => s >= 0).length === 1; })());
  // (Times are whole milliseconds. The cadence is a difference of two; the others are a time less a whole slot.)
  const offGrid = (x, slots) => slots.every((n) => Math.abs(((n + x) * 1000) / 30 - Math.round(((n + x) * 1000) / 30)) > 0.1);
  check(`[pacer] none of its thresholds can be landed on exactly by a time in whole milliseconds (which could then fall either side)`, offGrid(PACE.cadence, [0]) && [-PACE.early, -PACE.step, PACE.late].every((x) => offGrid(x, [...Array(60).keys()].map((n) => n + 1))), J(PACE));
  const vf = videoFilter({ fps: 30, width: 1920, height: 1080 });
  check(`[pacer] the filter: chosen, timed, then the size and 4:2:0`, /^select='[^']+',setpts='[^']+',scale=1920:1080:flags=bicubic,setsar=1,format=yuv420p$/.test(vf) && !/[\n"]/.test(vf));
  if (!hasFfmpeg) pass(`[pacer] ffmpeg's expressions do what the JavaScript does`, 'no ffmpeg');
  else {
    // A clip with awkward timing (60 a second with a wobble, frames missing, a gap, a stretch at 40), then
    // ffmpeg's own account of which frames it kept and where it put them.
    const clip = path.join(tmp, 'pace.mkv');
    const make = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=60:duration=12', '-vf', `settb=1/1000,setpts='round(N*1000/60)+round(2*sin(N*12.9898))+if(gte(N,400),if(lt(N,520),(N-400)*8,960),0)',select='not(eq(mod(n,37),11))*not(between(n,150,163))'`, '-fps_mode', 'passthrough', '-enc_time_base', '1:1000', '-c:v', 'mpeg4', '-q:v', '20', '-y', clip], { encoding: 'utf8' });
    const pts = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts', '-of', 'csv=p=0', clip], { encoding: 'utf8' }).stdout.split('\n').map((l) => parseInt(l, 10)).filter((n) => !Number.isNaN(n));
    const { select, setpts } = paceExpressions(30);
    const run = spawnSync(FFMPEG, ['-v', 'error', '-i', clip, '-vf', `select='${select}',setpts='${setpts}'`, '-fps_mode', 'passthrough', '-f', 'framecrc', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const tb = /#tb 0: (\d+)\/(\d+)/.exec(run.stdout);
    const got = run.stdout.split('\n').filter((l) => /^0,/.test(l)).map((l) => Math.round((Number(l.split(',')[2]) * tb[1] * 30) / tb[2]));
    const want = pace(pts.map((ms) => ms * 0.001), 30).filter((s) => s >= 0);
    const spacings = new Set(pts.slice(1).map((t, i) => t - pts[i]));
    check(`[pacer] ffmpeg's two expressions keep the frames the JavaScript keeps and put them in the same slots (${pts.length} frames with a wobble, some missing, a gap, a slow stretch: ${spacings.size} different spacings)`, make.status === 0 && pts.length > 650 && spacings.size > 8 && want.length > 300 && want.length === got.length && want.every((s, i) => s === got[i]), `${want.length} kept; ffmpeg ${got.length}; ${make.stderr.trim().slice(0, 150)}${run.stderr.trim().slice(0, 150)}`);
    const cfr = spawnSync(FFMPEG, ['-v', 'error', '-i', clip, '-vf', videoFilter({ fps: 30, width: 160, height: 90 }), '-r', '30', '-fps_mode', 'cfr', '-f', 'framecrc', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const out = cfr.stdout.split('\n').filter((l) => /^0,/.test(l)).map((l) => Number(l.split(',')[2]));
    check(`[pacer] and after it the frame rate is constant: every thirtieth of a second from the first slot to the last has exactly one frame`, out.length === want.at(-1) - want[0] + 1 && out.every((t, i) => i === 0 || t === out[i - 1] + 1), `${out.length} frames for ${want.at(-1) - want[0] + 1} slots`);
  }
}

// ------------------------------------------------------------------ the command, run

const run = (args, env = {}, timeout = 20000) => spawnSync(process.execPath, [BROADCAST, ...args], { encoding: 'utf8', env: { ...process.env, STREAM_RTMP: '', STREAM_TARGETS: path.join(tmp, 'none.json'), STREAM_URL: '', ...env }, timeout });
if (!skip.includes('cli')) {
  let r = run(['--live', '--rtmp', `rtmp://127.0.0.1:1/live/${KEY}`, '--rtmp', 'rtmp://127.0.0.1:2/app/another-key-77', '--dry-run', '--local-only']);
  check(`[cli] --live --dry-run prints the ffmpeg command and starts nothing: the tee string with both targets, and no key`, r.status === 0 && /h264_videotoolbox/.test(r.stdout) && /-f tee/.test(r.stdout) && r.stdout.includes(`rtmp://127.0.0.1:1/live/${MASK}`) && r.stdout.includes(`rtmp://127.0.0.1:2/app/${MASK}`) && !r.stdout.includes(KEY) && !r.stdout.includes('another-key-77') && !r.stderr.includes(KEY), r.stdout.split('\n')[0]);
  r = run(['--record', path.join(tmp, 'never.mp4'), '--duration', '5', '--dry-run']);
  check(`[cli] --record --dry-run: the same for a recording, and no file made`, r.status === 0 && /-movflags \+faststart -f mp4/.test(r.stdout) && /-t 5 /.test(r.stdout) && !existsSync(path.join(tmp, 'never.mp4')));
  r = run(['--live']);
  const s = run(['--live', '--service']);
  check(`[cli] --live with no target enabled: it doesn't go, and says so (exit 1; under launchd, --service, exit 0 so it's left stopped)`, r.status === 1 && /Not going live/.test(r.stderr) && /no target is enabled/.test(r.stderr) && s.status === 0 && /Not going live/.test(s.stderr), r.stderr.trim().split('\n').join(' / '));
  const placeholders = path.join(tmp, 'on.json');
  if (!existsSync(placeholders)) writeFileSync(placeholders, JSON.stringify({ targets: JSON.parse(readFileSync(path.join(ROOT, 'scripts/stream-targets.example.json'), 'utf8')).targets.map((t) => ({ ...t, enabled: true })) }));
  r = run(['--live', '--targets', placeholders]);
  check(`[cli] nor with a target switched on and its key still the placeholder`, r.status === 1 && /placeholder/.test(r.stderr), r.stderr.trim().split('\n').slice(0, 2).join(' / '));
  r = run(['--live', '--rtmp', 'rtmp://live.example.net/app/abcd1234', '--local-only']);
  check(`[cli] nor to anywhere off this machine when --local-only is asked for`, r.status === 1 && /local-only/.test(r.stderr) && !r.stderr.includes('abcd1234'), r.stderr.trim().split('\n').join(' / '));
  const mine = targetsFile('mine.json', { targets: [{ name: 'Here', url: 'rtmp://127.0.0.1:1935/live', key: KEY, enabled: true }, { name: 'Not yet', url: 'rtmp://live.example.net/app', key: 'YOUR-STREAM-KEY', enabled: false }] });
  r = run(['--check-targets', '--targets', mine]);
  const none = run(['--check-targets']);
  check(`[cli] --check-targets: which would be sent to and which not, by name and server, no key; exit 0 only if there's somewhere to send`, r.status === 0 && /on\s+Here → 127\.0\.0\.1:1935/.test(r.stdout) && /off\s+Not yet \(not enabled\)/.test(r.stdout) && !r.stdout.includes(KEY) && none.status === 1 && /Nothing to send to/.test(none.stdout), r.stdout.trim().split('\n').join(' / '));
  r = run(['--nonsense']);
  const h = run(['--help']);
  check(`[cli] an option it doesn't know: exit 2 and how it's used; --help: the same, exit 0`, r.status === 2 && /no such option/.test(r.stderr) && /--record <file\.mp4>/.test(r.stderr) && h.status === 0 && /--rtmp <url>/.test(h.stdout));
}

if (!skip.includes('stack')) {
  const stack = (args, env) => spawnSync('sh', [path.join(ROOT, 'scripts/stream-stack.sh'), ...args], { encoding: 'utf8', env: { ...process.env, STREAM_RTMP: '', ...env }, timeout: 30000 });
  const agent = path.join(process.env.HOME ?? '', 'Library/LaunchAgents/com.mattmiller.sf-stream.broadcast.plist');
  const was = existsSync(agent);
  const none = stack(['start', 'broadcast'], { STREAM_TARGETS: path.join(tmp, 'none.json') });
  const off = stack(['start', 'broadcast'], { STREAM_TARGETS: path.join(ROOT, 'scripts/stream-targets.example.json') });
  const again = stack(['restart', 'broadcast'], { STREAM_TARGETS: path.join(tmp, 'none.json') });
  check(`[stack] stream-stack.sh start broadcast (and restart) with no target enabled: refused, nothing installed, nothing started`, none.status === 1 && off.status === 1 && again.status === 1 && /Not starting the broadcaster/.test(none.stderr) && /Not starting the broadcaster/.test(off.stderr) && existsSync(agent) === was, `${none.status} ${off.status} ${again.status}`);
  const sh = readFileSync(path.join(ROOT, 'scripts/stream-stack.sh'), 'utf8');
  check(`[stack] and it isn't one of the pieces install, start, stop and restart handle when no name is given`, /echo "jev chat preview building-status"/.test(sh) && !/echo "[^"\n]*\bbroadcast\b[^"\n]*"; fi; }/.test(sh) && /"start broadcast"\)\n\s+may_broadcast \|\| exit 1/.test(sh));
  const plist = readFileSync(path.join(ROOT, 'scripts/launchd/com.mattmiller.sf-stream.broadcast.plist'), 'utf8');
  check(`[stack] its agent: the broadcaster, --live --service, started again only if it falls over, logged with the others; no key and no address in it`, /<string>--live<\/string>\s*<string>--service<\/string>/.test(plist) && /scripts\/stream-broadcast\.mjs/.test(plist) && /<key>SuccessfulExit<\/key><false\/>/.test(plist) && /var\/log\/com\.mattmiller\.sf-stream\.broadcast\.log/.test(plist) && !/rtmp/i.test(plist) && spawnSync('plutil', ['-lint', path.join(ROOT, 'scripts/launchd/com.mattmiller.sf-stream.broadcast.plist')]).status === 0);
}

// ------------------------------------------------------------------ for real: Chrome, ffmpeg, a page

/** A page to capture: a WebGL picture that changes every frame, something laid over it, and a tone. */
const CARD = `<!doctype html><meta charset="utf-8"><title>broadcast test card</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}canvas{position:absolute;inset:0;width:100%;height:100%}
#over{position:absolute;right:100px;bottom:100px;width:300px;height:200px;background:#f0f}</style>
<canvas id="c"></canvas><div id="over"></div>
<script>
const c = document.getElementById('c'); c.width = innerWidth; c.height = innerHeight;
const gl = c.getContext('webgl'); let n = 0;
(function frame() {
  n++;
  gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0.25, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor((n * 8) % c.width, 400, 100, 300); gl.clearColor(1, 1, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.scissor(100, c.height - 300, 200, 200); gl.clearColor(0, 1, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  requestAnimationFrame(frame);
})();
const a = new AudioContext(), o = a.createOscillator(), v = a.createGain();
v.gain.value = 0.1; o.frequency.value = 440; o.connect(v).connect(a.destination); o.start();
window.ready = true;
</script>`;

const probe = (file, entries, stream = null) => JSON.parse(spawnSync(FFPROBE, ['-v', 'error', ...(stream ? ['-select_streams', stream] : []), '-show_entries', entries, '-of', 'json', file], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || '{}');
/** The order of an mp4's top-level boxes: "ftyp moov mdat" has its index at the front. */
const boxes = (file) => {
  const b = readFileSync(file);
  const out = [];
  for (let at = 0; at + 8 <= b.length; ) {
    let size = b.readUInt32BE(at);
    out.push(b.toString('latin1', at + 4, at + 8));
    if (size === 1) size = Number(b.readBigUInt64BE(at + 8));
    if (size < 8) break;
    at += size;
  }
  return out;
};
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
/** Whether anything is left of a broadcaster's run: the Chrome and the ffmpeg its log named, or anything in their groups. */
const leftovers = (log) => {
  const pids = [...log.matchAll(/(?:Chrome|ffmpeg) is pid (\d+)/g)].map((m) => Number(m[1]));
  const groups = spawnSync('ps', ['-axo', 'pid=,pgid='], { encoding: 'utf8' }).stdout.split('\n').map((l) => l.trim().split(/\s+/).map(Number));
  return { pids, left: [...pids.filter(alive), ...groups.filter(([pid, pgid]) => pids.includes(pgid) && pid !== pgid).map(([pid]) => pid)] };
};
/** The broadcaster, running: its output as it comes, `until(regex)`, and its end. */
const start = (args, env = {}) => {
  const child = spawn(process.execPath, [BROADCAST, ...args], { env: { ...process.env, STREAM_RTMP: '', STREAM_TARGETS: path.join(tmp, 'none.json'), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  const b = { child, log: '', code: undefined };
  child.stdout.on('data', (d) => (b.log += d));
  child.stderr.on('data', (d) => (b.log += d));
  b.done = new Promise((resolve) => child.once('exit', (code, signal) => resolve((b.code = code ?? signal))));
  b.until = async (re, ms) => {
    for (const end = Date.now() + ms; Date.now() < end && b.code === undefined && !re.test(b.log); await sleep(100));
    return re.test(b.log);
  };
  b.within = (ms) => Promise.race([b.done, sleep(ms).then(() => (b.code === undefined && child.kill('SIGKILL'), 'timed out'))]);
  return b;
};
const freePort = () => new Promise((resolve) => {
  const s = createTcp().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});

let site = null;
let pageUrl = '';
if (!real && ['smoke', 'sigint', 'live', 'heal'].some((s) => !skip.includes(s))) {
  site = createServer((req, res) => res.writeHead(200, { 'content-type': 'text/html' }).end(CARD));
  await new Promise((resolve) => site.listen(0, '127.0.0.1', resolve));
  pageUrl = `http://127.0.0.1:${site.address().port}/`;
}

if (!skip.includes('smoke')) {
  if (real) pass('[smoke] a real recording', real);
  else {
    const file = path.join(tmp, 'smoke.mp4');
    const b = start(['--record', file, '--duration', '8', '--url', pageUrl, '--wait-for', 'window.ready === true', '--settle', '1', '--status-every', '4']);
    const code = await b.within(90000);
    check(`[smoke] eight seconds of a test page recorded, start to finish, and it says so`, code === 0 && existsSync(file) && /capturing the tab: 1920×1080 at 60 frames a second, sound \d+ Hz × 2/.test(b.log) && /wrote .*smoke\.mp4/.test(b.log), b.log.trim().split('\n').slice(-3).join(' / ').slice(0, 400));
    if (code === 0 && existsSync(file)) {
      const v = probe(file, 'stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,duration,bit_rate,has_b_frames,color_space,color_range', 'v:0').streams?.[0] ?? {};
      const a = probe(file, 'stream=codec_name,profile,sample_rate,channels,bit_rate,duration', 'a:0').streams?.[0] ?? {};
      const f = probe(file, 'format=duration,size,bit_rate,format_name').format ?? {};
      check(`[smoke] the picture: H.264 high, 1920×1080, 4:2:0, exactly 30 frames a second (${v.nb_frames} frames in ${Number(v.duration).toFixed(2)} s)`, v.codec_name === 'h264' && v.profile === 'High' && v.width === 1920 && v.height === 1080 && v.pix_fmt === 'yuv420p' && v.r_frame_rate === '30/1' && v.avg_frame_rate === '30/1' && Math.abs(v.nb_frames - 240) <= 1 && Math.abs(v.duration - 8) < 0.1 && v.color_space === 'bt709' && v.color_range === 'tv', J(v));
      check(`[smoke] the sound: AAC, 48 kHz, stereo, 160k`, a.codec_name === 'aac' && a.sample_rate === '48000' && a.channels === 2 && Math.abs(a.bit_rate - 160000) < 16000 && Math.abs(a.duration - 8) < 0.15, J(a));
      check(`[smoke] an mp4 with its index at the front (faststart), eight seconds long`, boxes(file).join(' ').startsWith('ftyp moov') && boxes(file).includes('mdat') && Math.abs(f.duration - 8) < 0.15 && /mp4/.test(f.format_name), `${boxes(file).join(' ')}; ${(f.size / 1e6).toFixed(1)} MB, ${Math.round(f.bit_rate / 1000)} kb/s`);
      const packets = probe(file, 'packet=pts_time,flags', 'v:0').packets ?? [];
      const keys = packets.filter((p) => p.flags.includes('K')).map((p) => Number(p.pts_time));
      check(`[smoke] a keyframe every two seconds, to the frame`, keys.length === 4 && keys.every((t, i) => Math.abs(t - keys[0] - 2 * i) < 0.001) && packets.every((p, i) => i === 0 || Math.abs(Number(p.pts_time) - Number(packets[i - 1].pts_time) - 1 / 30) < 0.001), J(keys));
      const vol = spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
      const mean = Number(/mean_volume: (-?[\d.]+) dB/.exec(vol)?.[1]);
      check(`[smoke] the page's sound is in it (its 440 Hz tone at a tenth of full: about -23 dB)`, mean > -30 && mean < -17, `mean ${mean} dB, max ${/max_volume: (-?[\d.]+) dB/.exec(vol)?.[1]} dB`);
      const still = spawnSync(FFMPEG, ['-v', 'error', '-ss', '4', '-i', file, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 }).stdout;
      const at = (x, y) => [...still.subarray((y * 1920 + x) * 3, (y * 1920 + x) * 3 + 3)];
      const near = (p, q) => p.length === 3 && p.every((c, i) => Math.abs(c - q[i]) < 60);
      const [square, over, ground] = [at(200, 200), at(1670, 880), at(960, 100)];
      check(`[smoke] the whole tab: the WebGL picture (its green square top left, its blue ground) and what's laid over it in the page (the magenta box bottom right)`, still.length === 1920 * 1080 * 3 && near(square, [0, 255, 0]) && near(over, [255, 0, 255]) && near(ground, [0, 64, 255]), J({ square, over, ground }));
      const moved = spawnSync(FFMPEG, ['-v', 'error', '-i', file, '-an', '-vf', 'mpdecimate', '-fps_mode', 'vfr', '-f', 'framecrc', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\n').filter((l) => /^0,/.test(l)).length;
      const repeated = Number(/(\d+) frames, (\d+) repeated/.exec(b.log)?.[2]);
      check(`[smoke] and it moves: of ${v.nb_frames} frames ${moved} are new pictures (the page changes every frame), ${repeated} had to be repeated`, moved >= 0.95 * v.nb_frames && repeated <= 6, `${moved}/${v.nb_frames}`);
      check(`[smoke] every 4 s it says how it's doing: the tab's frame rate, its own, frames repeated and dropped, the bitrate`, /\[status\] up \d\d:\d\d:\d\d \| tab [\d.]+ fps \(\d+ discarded\) [\d.]+ Mb\/s \| out [\d.]+ fps, \d+ repeated \([\d.]+%\), \d+ dropped \| video \d+ kb\/s \| speed [\d.]+× \| frames \d+/.test(b.log), b.log.split('\n').find((l) => l.includes('[status]'))?.slice(21) ?? 'no status line');
      await sleep(500);
      const l = leftovers(b.log);
      check(`[smoke] afterwards nothing's left running: not its Chrome, not its ffmpeg, nor anything they started`, l.pids.length === 2 && l.left.length === 0, J(l));
    }
  }
}

if (!skip.includes('sigint')) {
  if (real) pass('[sigint] a recording stopped by a signal', real);
  else {
    for (const signal of ['SIGINT', 'SIGTERM']) {
      const file = path.join(tmp, `${signal}.mp4`);
      const b = start(['--record', file, '--url', pageUrl, '--wait-for', 'window.ready === true', '--settle', '0']);
      const going = await b.until(/recording the tab as/, 60000);
      await sleep(5000);
      b.child.kill(signal);
      const code = await b.within(45000);
      const f = existsSync(file) ? probe(file, 'format=duration').format ?? {} : {};
      const v = existsSync(file) ? probe(file, 'stream=nb_frames,avg_frame_rate', 'v:0').streams?.[0] ?? {} : {};
      await sleep(500);
      const l = leftovers(b.log);
      check(`[sigint] ${signal} in the middle of a recording: it stops in order (exit 0) and the mp4 is whole, as long as it had been going (${Number(f.duration).toFixed(1)} s, ${v.nb_frames} frames at 30), index at the front`, going && code === 0 && f.duration > 3.5 && f.duration < 9 && v.avg_frame_rate === '30/1' && boxes(file).join(' ').startsWith('ftyp moov'), `exit ${code}; ${b.log.trim().split('\n').slice(-2).join(' / ').slice(0, 300)}`);
      check(`[sigint] and nothing's left running after ${signal}`, l.pids.length === 2 && l.left.length === 0, J(l));
    }
  }
}

if (!skip.includes('live')) {
  if (real) pass('[live] to listeners on this machine', real);
  else {
    // Two listeners here (ffmpeg, taking rtmp and writing what it's sent to a file) and a third address nobody's at.
    const [p1, p2, p3] = [await freePort(), await freePort(), await freePort()];
    const keys = ['first-key-AAAA1111', 'second-key-BBBB2222', 'third-key-CCCC3333'];
    const got = [path.join(tmp, 'got1.flv'), path.join(tmp, 'got2.flv')];
    const listeners = [p1, p2].map((p, i) => spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-f', 'flv', '-listen', '1', '-i', `rtmp://127.0.0.1:${p}/live/${keys[i]}`, '-c', 'copy', '-y', got[i]], { stdio: 'ignore' }));
    await sleep(1500);
    const file = path.join(tmp, 'live.mp4');
    const b = start(['--live', '--local-only', '--rtmp', `rtmp://127.0.0.1:${p1}/live/${keys[0]}`, '--rtmp', `rtmp://127.0.0.1:${p3}/live/${keys[2]}`, '--record', file, '--duration', '10', '--url', pageUrl, '--wait-for', 'window.ready === true', '--settle', '0', '--status-every', '4', '--no-caffeinate'], { STREAM_RTMP: `rtmp://127.0.0.1:${p2}/live/${keys[1]}` });
    const code = await b.within(120000);
    await sleep(1500);
    for (const l of listeners) l.kill('SIGTERM');
    await sleep(500);
    const streams = got.map((f) => (existsSync(f) ? probe(f, 'stream=codec_name,width,height,avg_frame_rate,sample_rate:format=duration') : {}));
    const fine = (s) => s.streams?.some((x) => x.codec_name === 'h264' && x.width === 1920 && x.height === 1080 && x.avg_frame_rate === '30/1') && s.streams?.some((x) => x.codec_name === 'aac' && x.sample_rate === '48000') && s.format?.duration > 7;
    check(`[live] one encode to two listeners on this machine at once (one from --rtmp, one from STREAM_RTMP): each gets 1080p H.264 at 30 with AAC, though a third target isn't there at all`, code === 0 && fine(streams[0]) && fine(streams[1]), `exit ${code}; ${J(streams.map((s) => [s.format?.duration, s.streams?.map((x) => x.codec_name)]))} ${code === 0 ? '' : b.log.trim().split('\n').slice(-4).join(' / ').slice(0, 500)}`);
    check(`[live] and the recording asked for alongside is one more output of the same encode`, existsSync(file) && Math.abs((probe(file, 'format=duration').format?.duration ?? 0) - 10) < 0.2 && boxes(file).join(' ').startsWith('ftyp moov'), existsSync(file) ? `${probe(file, 'format=duration').format?.duration} s` : 'no file');
    check(`[live] the target that isn't there is said to be down, by name, and tried again; the others weren't held up`, /targets 2\/3 up; --rtmp 2 \(127\.0\.0\.1:\d+\) down \d+ s/.test(b.log) && /Connection refused/.test(b.log), b.log.split('\n').filter((l) => l.includes('[status]')).at(-1)?.slice(21) ?? 'no status line');
    check(`[live] no key is in anything it printed: not in its own lines, not in ffmpeg's`, keys.every((k) => !b.log.includes(k)) && b.log.includes(`/live/${MASK}`), b.log.split('\n').find((l) => l.includes(MASK))?.slice(21, 200) ?? '');
    const l = leftovers(b.log);
    check(`[live] afterwards nothing's left running`, l.pids.length === 2 && l.left.length === 0, J(l));
  }
}

if (!skip.includes('heal')) {
  if (real) pass('[heal] carrying on by itself', real);
  else {
    // Live, to an address on this machine where nobody is (the target's down, the encode runs all the same).
    const key = 'heal-key-DDDD4444';
    const b = start(['--live', '--local-only', '--rtmp', `rtmp://127.0.0.1:${await freePort()}/live/${key}`, '--url', pageUrl, '--wait-for', 'window.ready === true', '--settle', '0', '--no-caffeinate']);
    const pids = (what) => [...b.log.matchAll(new RegExp(`${what} is pid (\\d+)`, 'g'))].map((m) => Number(m[1]));
    const count = async (what, n, ms) => {
      for (const end = Date.now() + ms; Date.now() < end && b.code === undefined && pids(what).length < n; await sleep(100));
      return pids(what).length >= n;
    };
    const going = await count('ffmpeg', 1, 60000);
    await sleep(4000);
    const [chrome1] = pids('Chrome');
    const [ffmpeg1] = pids('ffmpeg');
    if (going) process.kill(ffmpeg1, 'SIGKILL');
    const t1 = Date.now();
    const second = going && (await count('ffmpeg', 2, 30000));
    const took1 = (Date.now() - t1) / 1000;
    await sleep(4000);
    check(`[heal] its ffmpeg killed: another is started on the same capture (Chrome is left as it is), and it's encoding again`, second && pids('Chrome').length === 1 && alive(chrome1) && alive(pids('ffmpeg')[1]) && !alive(ffmpeg1) && /starting ffmpeg again/.test(b.log), `${took1.toFixed(1)} s; ${J({ chrome: pids('Chrome'), ffmpeg: pids('ffmpeg') })}`);
    if (second) process.kill(chrome1, 'SIGKILL');
    const t2 = Date.now();
    const third = second && (await count('Chrome', 2, 90000)) && (await count('ffmpeg', 3, 60000));
    const took2 = (Date.now() - t2) / 1000;
    await sleep(4000);
    check(`[heal] its Chrome killed: all of it is started again (a new Chrome, the page, a new ffmpeg), and it's encoding again`, third && alive(pids('Chrome')[1]) && alive(pids('ffmpeg')[2]) && !alive(pids('ffmpeg')[1]) && /Chrome has gone/.test(b.log) && /starting again in/.test(b.log), `${took2.toFixed(1)} s; ${J({ chrome: pids('Chrome'), ffmpeg: pids('ffmpeg') })}`);
    b.child.kill('SIGINT');
    const code = await b.within(45000);
    await sleep(500);
    const l = leftovers(b.log);
    check(`[heal] then stopped: in order, nothing left running of any of them, and no key in what was printed`, code === 0 && l.pids.length === 5 && l.left.length === 0 && !b.log.includes(key), `exit ${code}; ${J(l)}`);
  }
}

site?.close();
if (!KEEP) rmSync(tmp, { recursive: true, force: true });
else console.log(`\n(kept: ${tmp})`);
console.log(`\n${passed} passed, ${failed} failed${skipped ? `, ${skipped} skipped` : ''}`);
process.exit(failed ? 1 : 0);
