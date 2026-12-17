// The whole tab, picture and sound, out of a headless Chrome (scripts/stream-broadcast.mjs).
//
// Two tabs, each in a window of its own. One is the page being shown, loaded as it would be anywhere: nothing is
// added to it and nothing in it is changed. The other is a small page of the broadcaster's own, served from this
// machine, which asks Chrome for the first tab (getDisplayMedia: the tab as it's composited, so the WebGL scene and
// everything laid over it, and the tab's sound), records it with MediaRecorder, and sends what's recorded down a
// WebSocket as it's made. Because the capture belongs to the second tab, the first can load itself again (as the
// stream page does when a new build is served) and the recording carries on through it.
//
// The order things are done in matters:
//  - The tab is captured while it's still blank, and only then sent to the page. From its first sound the tab's
//    audio is being taken, and Chrome doesn't also play what it's capturing ("suppressLocalAudioPlayback"), so
//    nothing comes out of this machine's speakers.
//  - Capturing puts a bar across the top of the captured tab's window ("sharing this tab"), which nobody sees
//    but which takes its height off the page. So the window is made taller by whatever's missing until the page
//    has exactly the size asked for, after the bar has arrived and before the page is loaded.
import { EventEmitter } from 'node:events';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Chrome, sleep } from './chrome.mjs';

/** What MediaRecorder is asked for, best first: H.264 from the hardware encoder with uncompressed sound. */
export const RECORDER_TYPES = [
  'video/x-matroska;codecs=avc1.64002A,pcm',
  'video/x-matroska;codecs=avc1.640028,pcm',
  'video/x-matroska;codecs=avc1,pcm',
  'video/x-matroska;codecs=avc1.64002A,opus',
  'video/x-matroska;codecs=avc1,opus',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
];

/** The capturing tab's page. Everything it does is asked of it from here, through `__bcast`. */
const CAPTURER = `<!doctype html><meta charset="utf-8"><title>capturer</title><script>
'use strict';
const B = (window.__bcast = { stream: null, rec: null, ws: null, mime: '', bytes: 0, chunks: 0, ended: false, silent: false, errors: [] });
B.describe = () => {
  const v = B.stream?.getVideoTracks()[0], a = B.stream?.getAudioTracks()[0];
  const s = v?.getSettings() ?? {}, n = v?.stats;
  return {
    video: v ? { state: v.readyState, muted: v.muted, width: s.width, height: s.height, fps: s.frameRate, surface: s.displaySurface, delivered: n?.deliveredFrames ?? -1, discarded: n?.discardedFrames ?? -1, total: n?.totalFrames ?? -1 } : null,
    audio: a ? { state: a.readyState, label: a.label, rate: a.getSettings().sampleRate, channels: a.getSettings().channelCount, local: a.getSettings().suppressLocalAudioPlayback === false, silent: B.silent } : null,
    recorder: B.rec?.state ?? 'none', mime: B.mime, bytes: B.bytes, chunks: B.chunks, waiting: B.ws?.bufferedAmount ?? 0, ended: B.ended, errors: B.errors.splice(0),
  };
};
B.capture = async ({ width, height, fps }) => {
  const s = await navigator.mediaDevices.getDisplayMedia({
    video: { width, height, frameRate: fps },
    audio: { suppressLocalAudioPlayback: true, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    systemAudio: 'exclude', surfaceSwitching: 'exclude', selfBrowserSurface: 'exclude', monitorTypeSurfaces: 'exclude',
  });
  if (!s.getAudioTracks().length) {
    // No sound came with the tab: a silent track stands in, so what's recorded always has both.
    const ctx = new AudioContext({ sampleRate: 48000 }), out = ctx.createMediaStreamDestination(), osc = ctx.createOscillator(), gain = ctx.createGain();
    gain.gain.value = 0; osc.connect(gain).connect(out); osc.start();
    s.addTrack(out.stream.getAudioTracks()[0]); B.silent = true; B.ctx = ctx;
  }
  for (const t of s.getTracks()) t.addEventListener('ended', () => { B.ended = true; });
  B.stream = s; B.ended = false;
  return B.describe();
};
B.record = ({ url, types, videoBitsPerSecond, audioBitsPerSecond, timeslice }) => new Promise((resolve, reject) => {
  const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!mimeType) return reject(new Error('MediaRecorder has none of the formats asked for'));
  if (!B.stream || B.ended) return reject(new Error('there is no capture to record'));
  const ws = new WebSocket(url);
  ws.onerror = () => reject(new Error('the socket to the encoder would not open'));
  ws.onopen = () => {
    try {
      const rec = new MediaRecorder(B.stream, { mimeType, videoBitsPerSecond, audioBitsPerSecond });
      rec.ondataavailable = (e) => { if (e.data.size && ws.readyState === 1) { ws.send(e.data); B.bytes += e.data.size; B.chunks++; } };
      rec.onerror = (e) => { B.errors.push('recorder: ' + (e.error?.message ?? e.error?.name ?? 'error')); };
      rec.start(timeslice);
      B.rec = rec; B.ws = ws; B.mime = rec.mimeType; B.bytes = 0; B.chunks = 0;
      resolve({ mime: rec.mimeType });
    } catch (e) { ws.close(); reject(e); }
  };
});
B.stop = () => new Promise((resolve) => {
  const rec = B.rec, ws = B.ws; B.rec = null; B.ws = null;
  const shut = () => { try { ws?.close(1000); } catch {} };
  if (!rec || rec.state === 'inactive') { shut(); return resolve(false); }
  // The last of it comes in a final 'dataavailable' before 'stop'; the socket is closed behind it.
  rec.addEventListener('stop', () => setTimeout(() => { shut(); resolve(true); }, 0), { once: true });
  rec.stop();
});
</script>`;

export class Capture extends EventEmitter {
  /** `config`: scripts/broadcast/config.mjs. `log(line)`. Emits 'died' (why) when Chrome or one of the two tabs is lost. */
  constructor(config, log = () => {}) {
    super();
    this.config = config;
    this.log = log;
    this.secret = randomBytes(12).toString('hex');
    this.sink = null;
    this.dead = false;
  }

  _died(why) {
    if (this.dead || this.closing) return;
    this.dead = true;
    this.emit('died', why);
  }

  /** The capturing tab's page and its socket, on this machine only, at an address nobody else is told. */
  async _serve() {
    this.http = createServer((req, res) => {
      if (req.url !== `/${this.secret}/`) return void res.writeHead(404).end();
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(CAPTURER);
    });
    this.wss = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 256 << 20 });
    this.http.on('upgrade', (req, socket, head) => {
      if (req.url !== `/${this.secret}/chunks` || req.headers.origin !== this.origin) return void socket.destroy();
      this.wss.handleUpgrade(req, socket, head, (ws) => {
        const sink = this.sink;
        this.sink = null;
        if (!sink) return void ws.close();
        this.socket = ws;
        ws.on('message', (data, binary) => binary && sink.chunk(data));
        ws.on('error', () => {});
        ws.on('close', () => {
          if (this.socket === ws) this.socket = null;
          sink.end();
        });
      });
    });
    await new Promise((resolve, reject) => this.http.once('error', reject).listen(0, '127.0.0.1', resolve));
    this.origin = `http://127.0.0.1:${this.http.address().port}`;
  }

  /** The page's size as it is now: [innerWidth, innerHeight, devicePixelRatio]. */
  _inner() {
    return this.chrome.evaluate(this.page, '[innerWidth, innerHeight, devicePixelRatio]', { timeout: 5000 });
  }

  /** Makes the window whatever size gives the page exactly the size asked for. True if it got there. */
  async fit() {
    const { width, height } = this.config;
    for (let i = 0; i < 10; i++) {
      const [w, h] = await this._inner();
      if (w === width && h === height) return true;
      const { windowId, bounds } = await this.chrome.send('Browser.getWindowForTarget', { targetId: this.pageTarget });
      await this.chrome.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + width - w, height: bounds.height + height - h } });
      await sleep(150);
    }
    return false;
  }

  /** Waits until the page has been the same size for half a second (the bar across the top slides in). */
  async _still(limit = 5000) {
    let was = '';
    let since = Date.now();
    for (const until = Date.now() + limit; Date.now() < until; await sleep(100)) {
      const now = String(await this._inner());
      if (now !== was) [was, since] = [now, Date.now()];
      else if (Date.now() - since >= 500) return;
    }
  }

  async _tab(url, size) {
    const { targetId } = await this.chrome.send('Target.createTarget', { url, newWindow: true, ...size });
    const { sessionId } = await this.chrome.send('Target.attachToTarget', { targetId, flatten: true });
    await this.chrome.send('Runtime.enable', {}, sessionId);
    await this.chrome.send('Inspector.enable', {}, sessionId).catch(() => {});
    return { targetId, sessionId };
  }

  /**
   * Chrome, the two tabs, the capture begun, the page loaded at its size and ready to be shown.
   * Gives back what's being captured (`describe()` of the capturing page).
   */
  async open() {
    const { config, log } = this;
    const { width, height } = config;
    await this._serve();
    this.chrome = Chrome.launch(config, log);
    this.chrome.on('exit', (code, signal) => this._died(`Chrome has gone (${signal ?? `exit ${code}`})`));
    this.chrome.on('event', (m) => this._event(m));

    const page = await this._tab('about:blank', { width, height: height + 200 });
    [this.pageTarget, this.page] = [page.targetId, page.sessionId];
    await this.chrome.send('Page.enable', {}, this.page);
    const capturer = await this._tab(`${this.origin}/${this.secret}/`, { width: 640, height: 480 });
    [this.capturerTarget, this.capturer] = [capturer.targetId, capturer.sessionId];
    for (const until = Date.now() + 10000; !(await this.chrome.evaluate(this.capturer, 'typeof window.__bcast === "object"').catch(() => false)); await sleep(100)) {
      if (Date.now() > until) throw new Error(`the capturing page didn't load`);
    }

    // The capture, of the tab while it's blank. Its title is how Chrome is told which tab is meant.
    await this.fit();
    await this.chrome.evaluate(this.page, `document.title = ${JSON.stringify(this.chrome.token)}`);
    let got;
    try {
      got = await this.chrome.evaluate(this.capturer, `__bcast.capture(${JSON.stringify({ width, height, fps: config.captureFps })})`, { gesture: true, timeout: 20000 });
    } catch (e) {
      throw new Error(`Chrome wouldn't capture the tab (${e.message})`);
    }
    await this.chrome.evaluate(this.page, `document.title = ''`).catch(() => {});
    if (got.video?.surface !== 'browser') throw new Error(`what was captured isn't a tab (${got.video?.surface})`);
    if (got.audio?.silent) log(`[capture] no sound came with the tab: the stream will be silent`);
    else if (got.audio?.local) log(`[capture] warning: Chrome is also playing the tab's sound out of this machine`);

    // The bar's arrived: the window's made up for it, and the capture follows the page's size.
    await this._still();
    if (!(await this.fit())) log(`[capture] warning: the page couldn't be made ${width}×${height} (it's ${(await this._inner()).slice(0, 2).join('×')}); ffmpeg will scale it`);
    for (const until = Date.now() + 5000; Date.now() < until; await sleep(100)) {
      got = await this.describe();
      if (got.video.width === width && got.video.height === height) break;
    }

    // And now the page.
    const nav = await this.chrome.send('Page.navigate', { url: config.url }, this.page, 60000);
    if (nav.errorText) throw new Error(`the page wouldn't load: ${nav.errorText} (${config.url})`);
    const began = Date.now();
    let ready = false;
    for (const until = began + config.waitTimeout * 1000; Date.now() < until && !this.dead; await sleep(250)) {
      ready = await this.chrome.evaluate(this.page, `!!(${config.waitFor})`, { timeout: 10000 }).catch(() => false);
      if (ready) break;
    }
    if (this.dead) throw new Error(`Chrome was lost while the page loaded`);
    log(ready ? `[capture] the page is ready (${((Date.now() - began) / 1000).toFixed(1)} s)` : `[capture] warning: the page wasn't ready after ${config.waitTimeout} s; going ahead`);
    if (config.settle) await sleep(config.settle * 1000);
    const [w, h, dpr] = await this._inner();
    if (w !== width || h !== height || dpr !== 1) {
      log(`[capture] the page is ${w}×${h} at ${dpr}×, not ${width}×${height} at 1×: putting that right`);
      await this.fit();
    }
    return this.describe();
  }

  _event(m) {
    const mine = m.sessionId === this.page ? 'the page' : m.sessionId === this.capturer ? 'the capturing tab' : null;
    if (m.method === 'Inspector.targetCrashed' && mine) return void this._died(`${mine} crashed`);
    if (m.method === 'Target.targetCrashed') return void this._died(`a tab crashed`);
    if (m.method === 'Target.detachedFromTarget' && (m.params.sessionId === this.page || m.params.sessionId === this.capturer)) return void this._died(`a tab was closed`);
    if (!this.config.verbose || m.sessionId !== this.page) return;
    if (m.method === 'Runtime.consoleAPICalled') this.log(`[page] ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300)}`);
    if (m.method === 'Runtime.exceptionThrown') this.log(`[page] ${m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? m.params.exceptionDetails.text}`);
  }

  /** What's being captured and recorded, from the capturing tab. */
  describe() {
    return this.chrome.evaluate(this.capturer, '__bcast.describe()', { timeout: 5000 });
  }

  /** Where the page is and what size it is: `{ href, width, height }`. */
  async where() {
    const [href, w, h] = await this.chrome.evaluate(this.page, '[location.href, innerWidth, innerHeight]', { timeout: 5000 });
    return { href, width: w, height: h };
  }

  /** Sends the page to its address again (it's ended up on Chrome's own "can't be reached" page). */
  async again() {
    const nav = await this.chrome.send('Page.navigate', { url: this.config.url }, this.page, 60000);
    return !nav.errorText;
  }

  /**
   * Begins recording. `chunk(buffer)` is given the Matroska stream as it's made, in order; `end()` is called
   * once, when there'll be no more (it was stopped, or the capturing tab's gone). Gives back `{ mime }`.
   */
  async record(chunk, end) {
    const { config } = this;
    let ended = false;
    this.sink = { chunk, end: () => !ended && ((ended = true), end()) };
    const options = { url: `${this.origin.replace('http', 'ws')}/${this.secret}/chunks`, types: RECORDER_TYPES, videoBitsPerSecond: config.captureBitrate, audioBitsPerSecond: 256000, timeslice: 100 };
    try {
      return await this.chrome.evaluate(this.capturer, `__bcast.record(${JSON.stringify(options)})`, { timeout: 15000 });
    } catch (e) {
      this.sink = null;
      throw new Error(`recording wouldn't begin (${e.message})`);
    }
  }

  /** Stops recording: the last of it is sent, then `end()` is called (by the socket closing behind it). */
  async stop() {
    if (this.chrome && !this.chrome.gone) await this.chrome.evaluate(this.capturer, '__bcast.stop()', { timeout: 5000 }).catch(() => {});
    for (const until = Date.now() + 2000; this.socket && Date.now() < until; await sleep(50));
    if (this.socket) this.socket.terminate();
  }

  /** Chrome closed (only this one), its profile folder gone, the server shut. */
  async close() {
    this.closing = true;
    try {
      this.socket?.terminate();
    } catch {}
    if (this.chrome) await this.chrome.close();
    if (this.http) {
      this.http.closeAllConnections?.();
      await new Promise((resolve) => this.http.close(resolve));
    }
  }

  /** The same, at once and without waiting (the broadcaster's going down). */
  closeNow() {
    this.closing = true;
    this.chrome?.killNow();
    this.chrome?.removeProfile();
    try {
      this.http?.close();
    } catch {}
  }
}
