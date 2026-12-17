// The broadcaster's own Chrome (scripts/stream-broadcast.mjs): launched headless with a profile of its own in a
// temporary folder, spoken to over a pipe, and killed when the broadcaster's done with it. No other Chrome is
// looked for, spoken to or stopped.
//
// The pipe (--remote-debugging-pipe) is the DevTools protocol with nothing listening on any port: messages are
// JSON with a zero byte after each, written to Chrome's descriptor 3 and read from its descriptor 4. When the
// broadcaster goes, however it goes, the pipe closes and Chrome takes that as its cue to quit.
import { spawn, spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** What the profile folder's name begins with: how a Chrome of the broadcaster's is told from any other. */
export const PROFILE_PREFIX = 'sf-broadcast-';

/**
 * Profiles left behind by a broadcaster that was killed outright (it clears up after itself otherwise): any of
 * ours in the temporary folder that's a minute old and that no running program names. Gives back how many went.
 */
export function sweepProfiles(dir = tmpdir()) {
  let gone = 0;
  try {
    const old = readdirSync(dir).filter((n) => n.startsWith(PROFILE_PREFIX)).map((n) => path.join(dir, n)).filter((f) => {
      try {
        const s = statSync(f);
        return s.isDirectory() && Date.now() - s.mtimeMs > 60_000;
      } catch {
        return false;
      }
    });
    if (!old.length) return 0;
    const running = spawnSync('ps', ['-axo', 'command='], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (running.status !== 0) return 0;
    for (const f of old) {
      if (running.stdout.includes(path.basename(f))) continue;
      rmSync(f, { recursive: true, force: true, maxRetries: 2 });
      gone++;
    }
  } catch {}
  return gone;
}

/**
 * Chrome's arguments. `token`: the title a tab is given for the moment it's to be captured
 * (--auto-select-tab-capture-source-by-title answers the "which tab?" question nobody's there to answer).
 */
export function chromeArgs({ profile, width, height, token }) {
  return [
    '--headless=new',
    '--remote-debugging-pipe',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${width},${height + 200}`,
    '--force-device-scale-factor=1',
    '--hide-scrollbars',
    // the real graphics card: the page is a WebGL scene
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    // sound with nobody there to click
    '--autoplay-policy=no-user-gesture-required',
    // the tab's captured by a page asking for it (getDisplayMedia), and this picks the tab
    `--auto-select-tab-capture-source-by-title=${token}`,
    // a window nobody's looking at is still to be drawn at full speed
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--disable-features=Translate,MediaRouter,OptimizationHints,CalculateNativeWinOcclusion',
    // and nothing of Chrome's own going on beside it
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-default-apps',
    '--disable-extensions',
    '--disable-component-extensions-with-background-pages',
    '--no-service-autorun',
    '--metrics-recording-only',
    '--disable-breakpad',
    '--use-mock-keychain',
    '--password-store=basic',
    'about:blank',
  ];
}

export class Chrome extends EventEmitter {
  /**
   * Launches it. `{ chrome, width, height, verbose }`; `log(line)` is given Chrome's own complaints if `verbose`.
   * Emits 'event' (every protocol event: `{ method, params, sessionId }`) and 'exit' (`code`, `signal`).
   */
  static launch({ chrome, width, height, verbose = false }, log = () => {}) {
    const c = new Chrome();
    c.token = `${PROFILE_PREFIX}${Math.random().toString(36).slice(2, 12)}`;
    sweepProfiles();
    c.profile = mkdtempSync(path.join(tmpdir(), PROFILE_PREFIX));
    // A process group of its own: a Ctrl-C at the terminal reaches the broadcaster, which then stops things in order.
    c.child = spawn(chrome, chromeArgs({ profile: c.profile, width, height, token: c.token }), { stdio: ['ignore', 'ignore', verbose ? 'pipe' : 'ignore', 'pipe', 'pipe'], detached: true });
    c.pid = c.child.pid;
    c.exited = new Promise((resolve) => {
      c.child.once('error', (e) => {
        c.gone = true;
        c._fail(new Error(`Chrome wouldn't start: ${e.message}`));
        c.emit('exit', null, null);
        resolve();
      });
      c.child.once('exit', (code, signal) => {
        c.gone = true;
        c._fail(new Error(`Chrome has gone (${signal ?? `exit ${code}`})`));
        c.emit('exit', code, signal);
        resolve();
      });
    });
    if (verbose) {
      let rest = '';
      c.child.stderr.on('data', (d) => {
        const lines = (rest + d).split('\n');
        rest = lines.pop();
        for (const l of lines) if (l.trim() && !/CVDisplayLink|allocator multiple|sandbox_extension|crashpad|chrome\/updater/.test(l)) log(`[chrome] ${l.trim().slice(0, 300)}`);
      });
    }
    c.child.stdio[3].on('error', () => {});
    let held = [];
    c.child.stdio[4].on('data', (d) => {
      let from = 0;
      for (let i = d.indexOf(0); i >= 0; i = d.indexOf(0, from)) {
        held.push(d.subarray(from, i));
        from = i + 1;
        let m;
        try {
          m = JSON.parse(Buffer.concat(held).toString('utf8'));
        } catch {
          m = null;
        }
        held = [];
        if (m) c._got(m);
      }
      if (from < d.length) held.push(d.subarray(from));
    });
    return c;
  }

  constructor() {
    super();
    this.n = 0;
    this.waiting = new Map();
    this.gone = false;
  }

  _got(m) {
    if (m.id === undefined) return void this.emit('event', m);
    const w = this.waiting.get(m.id);
    if (!w) return;
    this.waiting.delete(m.id);
    clearTimeout(w.timer);
    if (m.error) w.reject(new Error(`${w.method}: ${m.error.message}`));
    else w.resolve(m.result);
  }

  _fail(error) {
    for (const w of this.waiting.values()) {
      clearTimeout(w.timer);
      w.reject(error);
    }
    this.waiting.clear();
  }

  /** One protocol command. `sessionId`: the tab it's for (none: the browser). Rejects if there's no answer in `timeout` ms. */
  send(method, params = {}, sessionId = undefined, timeout = 30000) {
    return new Promise((resolve, reject) => {
      if (this.gone) return reject(new Error(`${method}: Chrome has gone`));
      const id = ++this.n;
      const timer = setTimeout(() => {
        this.waiting.delete(id);
        reject(new Error(`${method}: no answer from Chrome in ${timeout / 1000} s`));
      }, timeout);
      this.waiting.set(id, { resolve, reject, method, timer });
      this.child.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });
  }

  /** Runs `expression` in a tab and gives back its value (a promise's, once it's settled). Throws what the page throws. */
  async evaluate(sessionId, expression, { gesture = false, timeout = 30000 } = {}) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: gesture }, sessionId, timeout);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] ?? r.exceptionDetails.text ?? 'the page threw');
    return r.result?.value;
  }

  /** The whole process group, now. */
  killNow(signal = 'SIGKILL') {
    if (!this.pid) return;
    try {
      process.kill(-this.pid, signal);
    } catch {}
    try {
      this.child.kill(signal);
    } catch {}
  }

  /** Asks it to quit, makes sure it has, and takes its profile folder away. */
  async close() {
    if (!this.gone) {
      this.send('Browser.close', {}, undefined, 3000).catch(() => {});
      await Promise.race([this.exited, sleep(3000)]);
    }
    if (!this.gone) {
      this.killNow('SIGTERM');
      await Promise.race([this.exited, sleep(2000)]);
    }
    // Whatever's left of its group (a helper that outlived it).
    this.killNow('SIGKILL');
    await Promise.race([this.exited, sleep(1000)]);
    this.removeProfile();
  }

  removeProfile() {
    try {
      rmSync(this.profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch {}
  }
}
