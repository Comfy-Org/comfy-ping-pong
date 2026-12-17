// One run of ffmpeg (scripts/stream-broadcast.mjs): fed the tab's Matroska stream on its stdin, watched while it
// works, and ended in a way that leaves an mp4 whole. What it's asked to do is scripts/broadcast/ffmpeg.mjs.
//
// Nothing ffmpeg says is printed as it is: every line goes through the redactor first, since its messages name
// the addresses it's sending to, keys and all.
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { ffmpegArgs, Progress, Packets } from './ffmpeg.mjs';
import { sleep } from './chrome.mjs';

/** The same complaint isn't printed again for this long (a target that's away is tried every few seconds). */
const REPEAT = 60000;

export class Encoder extends EventEmitter {
  /**
   * `targets`: `[{ name, url }]` (none: a recording only). `log(line)` must redact.
   * Emits 'exit' (`{ code, signal }`) once, when ffmpeg has gone.
   */
  constructor(config, targets, log = () => {}) {
    super();
    this.config = config;
    this.log = log;
    this.targets = targets.map((t) => ({ name: t.name, url: t.url, down: 0, why: '', fifo: null, drops: 0 }));
    this.began = Date.now();
    this.in = 0; // bytes given to ffmpeg
    this.progress = { frame: 0, dup: 0, drop: 0, speed: NaN, time: 0, at: 0 };
    this.video = { packets: 0, bytes: 0, keys: 0, lastKey: -1, widestKeyGap: 0 };
    this.said = new Map();
    this.gone = false;
    this.exit = null;
  }

  start() {
    const { config } = this;
    // A group of its own, as Chrome has: a Ctrl-C reaches the broadcaster first, and ffmpeg is ended in order.
    this.child = spawn(config.ffmpeg, ffmpegArgs(config, this.targets), { stdio: ['pipe', 'pipe', 'pipe', 'pipe'], detached: true });
    this.pid = this.child.pid;
    this.exited = new Promise((resolve) => {
      const done = (code, signal) => {
        if (this.gone) return;
        this.gone = true;
        this.exit = { code, signal };
        this.emit('exit', this.exit);
        resolve(this.exit);
      };
      this.child.once('error', (e) => {
        this.log(`[ffmpeg] wouldn't start: ${e.message}`);
        done(127, null);
      });
      this.child.once('exit', done);
    });
    this.child.stdin.on('error', () => {}); // (ffmpeg going first is found out by its exit)
    const progress = new Progress();
    this.child.stdout.setEncoding('utf8').on('data', (d) => {
      for (const p of progress.feed(d)) {
        if (p.frame > this.progress.frame) this.progress.at = Date.now();
        Object.assign(this.progress, { frame: p.frame || this.progress.frame, dup: p.dup || 0, drop: p.drop || 0, speed: p.speed, time: p.time || this.progress.time });
      }
    });
    const packets = new Packets();
    this.child.stdio[3].setEncoding('utf8').on('data', (d) => {
      for (const p of packets.feed(d)) {
        const v = this.video;
        v.packets++;
        v.bytes += p.size;
        if (p.key) {
          v.keys++;
          if (v.lastKey >= 0) v.widestKeyGap = Math.max(v.widestKeyGap, p.n - v.lastKey);
          v.lastKey = p.n;
        }
      }
    });
    let rest = '';
    this.child.stderr.setEncoding('utf8').on('data', (d) => {
      const lines = (rest + d).split(/\r?\n|\r/);
      rest = lines.pop();
      for (const l of lines) if (l.trim()) this._said(l.trimEnd());
    });
    return this;
  }

  /** A line from ffmpeg: what it means for the targets, and whether it's worth printing. */
  _said(line) {
    const fifo = /\[fifo @ (0x[0-9a-f]+)\]/.exec(line)?.[1];
    if (fifo) {
      let t = this.targets.find((x) => x.fifo === fifo);
      const named = this.targets.find((x) => line.includes(x.url));
      if (named) (t = named).fifo = fifo;
      if (t && /Recovery successful/.test(line)) {
        this.log(`[target] ${t.name}: back after ${Math.round((Date.now() - t.down) / 1000)} s`);
        [t.down, t.why] = [0, ''];
      } else if (t && /Error opening|Recovery failed|error|failed/i.test(line)) {
        if (!t.down) {
          t.down = Date.now();
          t.drops++;
        }
        t.why = /:\s*([^:]+)$/.exec(line)?.[1]?.trim().slice(0, 60) ?? t.why;
      }
    }
    const level = /\[(panic|fatal|error|warning|info|verbose|debug|trace)\]/.exec(line)?.[1] ?? 'info';
    const early = Date.now() - this.began < 8000;
    if (!this.config.verbose && level === 'info' && !(early && /^\[info\]\s+(Input|Output|\s*Stream) #/.test(line.replace(/^\[[^\]]*@[^\]]*\]\s*/, '')))) return;
    if (/^\[(verbose|debug|trace)\]/.test(line)) return;
    // The same thing said again and again is said once a minute, with how many times it was.
    const what = line.replace(/0x[0-9a-f]+/g, '').replace(/\d+/g, '#');
    const s = this.said.get(what) ?? { at: 0, more: 0 };
    this.said.set(what, s);
    if (Date.now() - s.at < REPEAT) return void s.more++;
    this.log(`[ffmpeg] ${line}${s.more ? ` (and ${s.more} more like it)` : ''}`);
    [s.at, s.more] = [Date.now(), 0];
    if (this.said.size > 500) this.said.clear();
  }

  /** More of the stream. */
  write(chunk) {
    if (this.gone || this.ending) return;
    this.in += chunk.length;
    this.child.stdin.write(chunk);
  }

  /** How much is waiting to be read by ffmpeg (bytes): it grows only if ffmpeg has stopped taking it. */
  get backlog() {
    return this.child?.stdin.writableLength ?? 0;
  }

  /**
   * No more to come: stdin is closed, which is ffmpeg's cue to finish what it has and write the file's index.
   * If it hasn't gone in `grace` ms it's asked (SIGTERM: it still finishes the file), and then made to.
   */
  async finish(grace = 20000) {
    if (!this.child) return { code: null, signal: null };
    this.ending = true;
    try {
      this.child.stdin.end();
    } catch {}
    await Promise.race([this.exited, sleep(grace)]);
    if (!this.gone) {
      this.log(`[ffmpeg] still going ${grace / 1000} s after its input ended: asking it to stop`);
      this.kill('SIGTERM');
      await Promise.race([this.exited, sleep(8000)]);
    }
    if (!this.gone) {
      this.kill('SIGKILL');
      await Promise.race([this.exited, sleep(2000)]);
    }
    return this.exit ?? { code: null, signal: 'SIGKILL' };
  }

  kill(signal = 'SIGKILL') {
    if (!this.pid || this.gone) return;
    try {
      process.kill(-this.pid, signal);
    } catch {}
    try {
      this.child.kill(signal);
    } catch {}
  }
}
