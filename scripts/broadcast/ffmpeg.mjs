// The one encode (scripts/stream-broadcast.mjs): what ffmpeg is asked to do with the tab's picture and sound,
// and where it sends the result.
//
// In: one Matroska stream on stdin, as Chrome's MediaRecorder writes it (H.264 at about twice the output's frame
// rate, and PCM sound). Out: H.264 from VideoToolbox at a constant frame rate with a keyframe every two seconds,
// and AAC; into an mp4, or through the tee muxer to every target at once, each behind its own queue so that one
// that's slow or gone doesn't hold the others up and is tried again by itself.
//
// The frame rate. Chrome's tab capturer, asked for 30 frames a second, leaves gaps (about one slot in seven had
// no frame of its own when measured); asked for 60 it gives nearly all of them, evenly. So the tab is captured at
// 60 and brought down to 30 here by a pacer: one frame for each thirtieth of a second, chosen to keep the cadence
// it has (every other frame, the same ones), stepping across only when a frame's missing or the two clocks have
// drifted a quarter of a frame apart. It's two filter expressions (`select`, `setpts`) that keep a little state;
// `pace()` below is the same thing in JavaScript, which the checks hold the expressions to.

/** For a file name or address inside a tee string: `\`, `'` and `|` mean something there. */
export function teeEscape(text) {
  return String(text)
    .replace(/([\\'|])/g, '\\$1')
    .replace(/^\s|\s$/g, (c) => `\\${c}`);
}

const PLAIN = /^[\w+.,=-]+$/;

/**
 * One output of the tee muxer: `[f=flv:onfail=ignore]rtmp://…`. An option's value may itself be a list of
 * options (`fifo_options`), given here as an object: its colons are escaped once more, as tee wants.
 */
export function teeSlave(url, options = {}) {
  const opts = Object.entries(options).map(([k, v]) => {
    const value = v && typeof v === 'object' ? Object.entries(v).map(([a, b]) => `${a}=${b}`).join('\\\\:') : String(v);
    if (!PLAIN.test(k) || !PLAIN.test(value.replace(/\\\\:/g, ''))) throw new Error(`tee option ${k}: only plain values can be written here`);
    return `${k}=${value}`;
  });
  return `${opts.length ? `[${opts.join(':')}]` : ''}${teeEscape(url)}`;
}

/** How a target is sent to: FLV, behind a queue of its own that tries again by itself when the target's lost. */
export const RTMP_OPTIONS = {
  f: 'flv',
  onfail: 'ignore',
  flvflags: 'no_duration_filesize',
  fifo_options: { attempt_recovery: 1, recover_any_error: 1, recovery_wait_time: 5, drop_pkts_on_overflow: 1, restart_with_keyframe: 1, queue_size: 600 },
};
const FILE_OPTIONS = { f: 'mp4', movflags: '+faststart', onfail: 'ignore', use_fifo: 0 };

/** Local HLS copy of the same encode, for the Apple TV app. A failure here must not drop the live outputs. */
const HLS_PATH = '/Users/mattmiller/var/live-hls/norfolk/stream.m3u8';
const HLS_OPTIONS = {
  f: 'hls',
  hls_time: 2,
  hls_list_size: 6,
  hls_flags: 'delete_segments+append_list+independent_segments+temp_file',
  onfail: 'ignore',
  use_fifo: 0,
};

/** Every output as the one string the tee muxer takes. `record`: an mp4 to write as well. */
export function teeString(targets, record = null) {
  const slaves = targets.map((t) => teeSlave(t.url, RTMP_OPTIONS));
  if (record) slaves.push(teeSlave(record, FILE_OPTIONS));
  slaves.push(teeSlave(HLS_PATH, HLS_OPTIONS));
  return slaves.join('|');
}

// ------------------------------------------------------------------ the pacer

/**
 * The pacer's numbers, in output frames ("slots"). A frame is measured by how far it is from the middle of the
 * next slot wanting one. A frame that carries the cadence on (about a slot after the last one taken) is taken
 * unless it's more than EARLY too soon; one that comes half a slot after the last is taken only if the slot is
 * all but due (STEP), which is how the pacer steps back after a missing frame, and across when the clocks drift.
 * A frame LATE or more behind its slot leaves slots empty, which are filled with the frame before.
 * (None of the four is a whole number of milliseconds' worth of a slot at 30 a second: Matroska's times are
 * whole milliseconds, and a frame exactly on a threshold could fall either side of it.)
 */
export const PACE = { cadence: 0.755, early: 0.375, step: 0.125, late: 0.905 };

/**
 * The pacer in JavaScript: for frames at `times` (seconds), which output slot each is given, or -1 if it's
 * dropped. Slots only go up; none is given twice.
 */
export function pace(times, fps = 30) {
  let slot = null;
  let last = -1e9;
  return times.map((t) => {
    const u = t * fps;
    const first = slot === null;
    if (first) slot = Math.round(u) - 1;
    const e = u - slot - 1;
    if (!first && e < (u - last >= PACE.cadence ? -PACE.early : -PACE.step)) return -1;
    slot += 1 + (e >= PACE.late ? Math.floor(e + 0.5) : 0);
    last = u;
    return slot;
  });
}

/**
 * The pacer as ffmpeg expressions. `select` chooses the frames (its variables: 0 the last slot given, 1 when the
 * last frame taken was, 2 whether it's begun, 3 this frame's time in slots, 4 how far that is from the next
 * slot, 5 whether it's taken). `setpts` then gives each chosen frame the time of its slot, working the slot out
 * again the same way (0 the last slot given, 1 whether it's begun, 2 this frame's time in slots).
 */
export function paceExpressions(fps = 30) {
  const P = PACE;
  const select = [
    `st(3,t*${fps})`,
    `st(5,not(ld(2)))`,
    `if(ld(5),st(2,1)+st(0,round(ld(3))-1)+st(1,-1e9),0)`,
    `st(4,ld(3)-ld(0)-1)`,
    `st(5,max(ld(5),gte(ld(4),if(gte(ld(3)-ld(1),${P.cadence}),${-P.early},${-P.step}))))`,
    `if(ld(5),st(0,ld(0)+1+if(gte(ld(4),${P.late}),floor(ld(4)+0.5),0))+st(1,ld(3)),0)`,
    `ld(5)`,
  ].join(';');
  const setpts = [
    `st(2,T*${fps})`,
    `if(ld(1),st(0,ld(0)+1+if(gte(ld(2)-ld(0)-1,${P.late}),floor(ld(2)-ld(0)-0.5),0)),st(1,1)+st(0,round(ld(2))))`,
    `ld(0)/(${fps}*TB)`,
  ].join(';');
  return { select, setpts };
}

/** The picture's filters: the pacer, then the size and the pixel format the encoder's given. */
export function videoFilter({ fps, width, height }) {
  const { select, setpts } = paceExpressions(fps);
  return [`select='${select}'`, `setpts='${setpts}'`, `scale=${width}:${height}:flags=bicubic`, 'setsar=1', 'format=yuv420p'].join(',');
}

/** The sound's filter: 48 kHz, kept to its timestamps (stretched a hair, or padded with silence across a gap). */
export const AUDIO_FILTER = 'aresample=48000:async=1000';

// ------------------------------------------------------------------ the command

const k = (bitsPerSecond) => `${Math.round(bitsPerSecond / 1000)}k`;

/**
 * ffmpeg's arguments. `config`: scripts/broadcast/config.mjs. `targets`: where it's sent live (`[{ url }]`),
 * with their keys in: what comes back is never printed without going through the redactor first.
 * Its stdin is the Matroska stream, its stdout the progress report, and descriptor 3 a line a video packet
 * ("<frame> <bytes> <K or N>").
 */
export function ffmpegArgs(config, targets = []) {
  const { fps, width, height, videoBitrate, maxrate, bufsize, audioBitrate, keyint, record, duration } = config;
  const live = targets.length > 0;
  const args = [
    '-hide_banner', '-nostdin', '-loglevel', 'level+info', '-nostats',
    '-progress', 'pipe:1', '-stats_period', '1',
    // in: Chrome's Matroska stream, as it comes
    '-probesize', '8M', '-analyzeduration', '3M', '-thread_queue_size', '1024',
    '-f', 'matroska', '-i', 'pipe:0',
    '-map', '0:v:0', '-map', '0:a:0',
    // the picture
    '-vf', videoFilter({ fps, width, height }),
    '-r', String(fps), '-fps_mode', 'cfr',
    '-c:v', 'h264_videotoolbox', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    // A constant bitrate, as the streaming services ask for. No -maxrate unless it's asked for: VideoToolbox
    // takes one as a reason to stay well under the bitrate (measured: 6000k with a 7200k ceiling gave 5.0 Mb/s,
    // with a 6000k ceiling 4.0; with none, 6.0 with every second between 5.7 and 6.4).
    '-b:v', k(videoBitrate), '-constant_bit_rate', '1', ...(maxrate ? ['-maxrate', k(maxrate)] : []), '-bufsize', k(bufsize),
    '-g', String(Math.round(fps * keyint)), '-force_key_frames', `expr:gte(t,n_forced*${keyint})`,
    '-realtime', '1',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    // the sound
    '-af', AUDIO_FILTER,
    '-c:a', 'aac_at', '-ar', '48000', '-ac', '2', '-b:a', k(audioBitrate),
    // a line a video packet, for the status line's bitrate and keyframes
    '-stats_enc_post:v', 'pipe:3', '-stats_enc_post_fmt:v', '{n} {size} {key}',
  ];
  if (duration) args.push('-t', String(duration));
  if (live) {
    args.push('-flags', '+global_header', '-f', 'tee', '-use_fifo', '1', teeString(targets, record));
  } else {
    args.push('-movflags', '+faststart', '-f', 'mp4', '-y', record);
  }
  return args;
}

/** The command as it would be typed (for --dry-run; put it through the redactor before it's printed). */
export function quoteArgs(command, args) {
  return [command, ...args].map((a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${String(a).replace(/'/g, `'\\''`)}'`)).join(' ');
}

// ------------------------------------------------------------------ what ffmpeg says back

/**
 * ffmpeg's -progress report as it arrives in pieces: `feed(chunk)` gives back each whole report as
 * `{ frame, fps, dup, drop, speed, time, size, end }` (numbers; `time` in seconds; NaN where ffmpeg says N/A).
 */
export class Progress {
  constructor() {
    this.rest = '';
    this.now = {};
  }
  feed(chunk) {
    const out = [];
    this.rest += chunk;
    const lines = this.rest.split('\n');
    this.rest = lines.pop();
    for (const line of lines) {
      const eq = line.indexOf('=');
      if (eq < 0) continue;
      const key = line.slice(0, eq).trim();
      const value = line.slice(eq + 1).trim();
      if (key !== 'progress') {
        this.now[key] = value;
        continue;
      }
      const n = (name) => (this.now[name] === undefined || this.now[name] === 'N/A' ? NaN : parseFloat(this.now[name]));
      out.push({ frame: n('frame'), fps: n('fps'), dup: n('dup_frames'), drop: n('drop_frames'), speed: n('speed'), time: n('out_time_us') / 1e6, size: n('total_size'), end: value === 'end' });
      this.now = {};
    }
    return out;
  }
}

/** The packet lines on descriptor 3, in pieces: `feed(chunk)` gives back `[{ n, size, key }]`. */
export class Packets {
  constructor() {
    this.rest = '';
  }
  feed(chunk) {
    const out = [];
    this.rest += chunk;
    const lines = this.rest.split('\n');
    this.rest = lines.pop();
    for (const line of lines) {
      const m = /^(\d+) (\d+) (\w)/.exec(line.trim());
      if (m) out.push({ n: Number(m[1]), size: Number(m[2]), key: m[3] === 'K' });
    }
    return out;
  }
}
