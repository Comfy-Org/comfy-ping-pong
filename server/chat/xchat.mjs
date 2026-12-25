/**
 * X Live Chat for one city, read from the file the X reader writes (a source: sources.mjs).
 *
 *   x-live-chat-reader.mjs   holds X's Activity stream once for both cities and writes each
 *                            message to ~/.config/stream-chat/x-sf.jsonl or x-norfolk.jsonl
 *   XChatSource              tails one of those files: --source=x:sf or --source=x:norfolk
 *
 * It only reads a local file. Nothing is sent to X. Messages already in the file when it starts
 * are left alone: only what's said from now on is heard.
 */
import { closeSync, existsSync, openSync, readSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NotConfigured, Source } from './sources.mjs';

export const XCHAT_DIR = process.env.X_CHAT_DIR || path.join(os.homedir(), '.config/stream-chat');

export class XChatSource extends Source {
  constructor({ city = '', file = '', log = () => {}, every = 1000 } = {}) {
    super();
    this.platform = 'x';
    this.city = String(city ?? '').trim().toLowerCase();
    this.configured = this.city === 'sf' || this.city === 'norfolk' || !!file;
    this.file = file || path.join(XCHAT_DIR, `x-${this.city}.jsonl`);
    this.log = log;
    this.every = every;
    this.state = 'idle';
    this.counts = { messages: 0, bad: 0 };
    this.offset = 0;
    this.rest = '';
    this.timer = null;
    this.stopped = false;
  }

  get name() {
    return `X live chat, ${this.city || path.basename(this.file)} (read-only)`;
  }

  get reading() {
    return this.state === 'reading';
  }

  status() {
    const c = this.counts;
    const there = existsSync(this.file) ? '' : ', file not there yet';
    return `X ${this.city}: ${this.state}${there}, ${c.messages} message${c.messages === 1 ? '' : 's'} heard`;
  }

  start(say) {
    if (!this.configured) throw new NotConfigured('X chat needs a city: --source=x:sf or --source=x:norfolk');
    this.say = say;
    this.stopped = false;
    // Begin at the end of what's already there.
    try {
      this.offset = statSync(this.file).size;
    } catch {
      this.offset = 0;
    }
    this.state = 'reading';
    this.timer = setInterval(() => this._poll(), this.every);
    this.timer.unref?.();
  }

  _poll() {
    if (this.stopped) return;
    let size;
    try {
      size = statSync(this.file).size;
    } catch {
      return;
    }
    if (size < this.offset) {
      // The file was replaced or emptied: start over from its top.
      this.offset = 0;
      this.rest = '';
    }
    if (size === this.offset) return;
    let fd;
    try {
      fd = openSync(this.file, 'r');
      const buf = Buffer.alloc(size - this.offset);
      const n = readSync(fd, buf, 0, buf.length, this.offset);
      this.offset += n;
      this.rest += buf.subarray(0, n).toString('utf8');
    } catch (e) {
      try { this.log(`X ${this.city}: couldn't read ${this.file}: ${e?.message ?? e}`); } catch {}
      return;
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
    const lines = this.rest.split('\n');
    this.rest = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      let m;
      try {
        m = JSON.parse(line);
      } catch {
        this.counts.bad++;
        continue;
      }
      if (typeof m?.text !== 'string' || !m.text || m.user === undefined || m.user === null || m.user === '') continue;
      this.counts.messages++;
      try {
        this.say?.({ platform: 'x', user: String(m.user), text: m.text, time: Date.now(), id: m.id });
      } catch (e) {
        try { this.log(`X ${this.city}: a message couldn't be dealt with: ${e?.message ?? e}`); } catch {}
      }
    }
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.state = 'stopped';
  }
}
