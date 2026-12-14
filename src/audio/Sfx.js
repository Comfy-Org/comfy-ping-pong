/**
 * Sound effects. The ping pong and footstep sounds are recorded clips (public/sfx/, made by
 * scripts/generate-sfx.mjs with ElevenLabs Sound Effects). Each clip holds several separate
 * hits or steps, which are cut apart at load time and picked at random, with a small random
 * pitch and level change, so no two in a row sound the same. Sounds with a position in the
 * world are placed in 3D around the camera (and get quieter with distance), and everything
 * goes through a little room reverb.
 *
 * The short UI blips (meter ready, point won, chess, arcade hoops) are synthesized, and the
 * synthesized versions also stand in for the clips until they have loaded.
 */

/** How to cut each clip apart: minimum time between events, and how long each one rings. */
const CLIPS = {
  paddle_hit: { gap: 0.18, len: 0.32 },
  paddle_smash: { gap: 0.3, len: 0.55 },
  table_bounce: { gap: 0.15, len: 0.26 },
  floor_bounce: { gap: 0.06, len: 0.14, rel: 0.12 },
  net: { gap: 0.3, len: 0.4 },
  steps_wood: { gap: 0.28, len: 0.4 },
  steps_carpet: { gap: 0.28, len: 0.4 },
  steps_concrete: { gap: 0.28, len: 0.4 },
};

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.clips = {}; // name -> [AudioBuffer]
    this._last = {};
    // Fetch the clips right away; decode once the browser lets audio start.
    this._raw = Object.fromEntries(
      Object.keys(CLIPS).map((n) => [n, fetch(`/sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)]),
    );
    const unlock = () => {
      if (!this.ctx) this._setup(new (window.AudioContext || window.webkitAudioContext)());
      this.ctx.resume?.();
    };
    // (A finger coming down isn't a gesture browsers start sound from; lifting it is.)
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(type, unlock);
  }

  _setup(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    // A gentle limiter so a smash next to the camera doesn't clip.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 6;
    this.master.connect(comp).connect(ctx.destination);
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = roomImpulse(ctx, 1.1);
    this.reverb.connect(this.master);
    for (const [name, raw] of Object.entries(this._raw)) {
      raw.then((ab) => ab && ctx.decodeAudioData(ab)).then((buf) => {
        if (buf) this.clips[name] = slice(ctx, buf, CLIPS[name]);
      }).catch(() => {});
    }
  }

  get _on() {
    return this.ctx && !this.muted && this.ctx.state === 'running';
  }

  /** Keep the 3D listener on the camera (called every frame). */
  setListener(camera) {
    const ctx = this.ctx;
    if (!ctx) return;
    const L = ctx.listener;
    const p = camera.position;
    const e = camera.matrixWorld.elements;
    // Camera looks down its -Z; up is its +Y.
    const f = [-e[8], -e[9], -e[10]];
    const u = [e[4], e[5], e[6]];
    if (L.positionX) {
      L.positionX.value = p.x;
      L.positionY.value = p.y;
      L.positionZ.value = p.z;
      L.forwardX.value = f[0];
      L.forwardY.value = f[1];
      L.forwardZ.value = f[2];
      L.upX.value = u[0];
      L.upY.value = u[1];
      L.upZ.value = u[2];
    } else {
      L.setPosition(p.x, p.y, p.z);
      L.setOrientation(...f, ...u);
    }
  }

  /**
   * Play one random cut of a recorded clip. Returns false if it hasn't loaded yet.
   * @param pos world position ({x, y, z}) or null for a sound at the listener
   */
  _play(name, { pos = null, gain = 1, rate = 1, wet = 0.12, near = 1.6, falloff = null, muffled = false, dull = false } = {}) {
    const list = this.clips[name];
    if (!list?.length) return false;
    if (!this._on) return true;
    const ctx = this.ctx;
    // Too far away to hear at all: don't play it.
    if (pos && falloff && this._dist(pos) > falloff.max) return true;
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this._last[name]) i = (i + 1) % list.length;
    this._last[name] = i;
    const src = ctx.createBufferSource();
    src.buffer = list[i];
    src.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.08);
    const g = ctx.createGain();
    g.gain.value = gain * (0.88 + Math.random() * 0.24);
    src.connect(g);
    let out = g;
    if (dull) {
      // Soft pile soaks up the click of a sneaker: keep the thud, roll off the top.
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      lp.Q.value = 0.5;
      out.connect(lp);
      out = lp;
    }
    if (muffled) {
      // Through a wall: duller and quieter.
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      g.gain.value *= 0.5;
      out.connect(lp);
      out = lp;
    }
    if (pos) {
      const p = ctx.createPanner();
      p.panningModel = 'HRTF';
      p.distanceModel = falloff ? 'exponential' : 'inverse';
      p.refDistance = near;
      p.rolloffFactor = falloff ? falloff.rolloff : 1.1;
      p.maxDistance = falloff ? falloff.max : 60;
      if (p.positionX) {
        p.positionX.value = pos.x;
        p.positionY.value = pos.y ?? 0;
        p.positionZ.value = pos.z;
      } else p.setPosition(pos.x, pos.y ?? 0, pos.z);
      out.connect(p);
      out = p;
    }
    out.connect(this.master);
    // Reverb is sent from after the distance fall-off, so far sounds stay roomy but quiet.
    const send = ctx.createGain();
    send.gain.value = wet;
    out.connect(send).connect(this.reverb);
    src.start();
    return true;
  }

  // ------------------------------------------------------------------ ping pong

  hit(power = 0.5, pos = null) {
    if (this._play('paddle_hit', { pos, gain: 0.55 + power * 0.5, rate: 0.96 + power * 0.08 })) return;
    this._blip(1100 + power * 500, 0.05, { type: 'triangle', gain: 0.25 + power * 0.15 });
  }
  bounce(speed = 4, pos = null) {
    const k = Math.min(1, Math.max(0.3, Math.abs(speed) / 6));
    if (this._play('table_bounce', { pos, gain: 0.35 + 0.6 * k })) return;
    this._blip(750, 0.045, { type: 'sine', gain: 0.22 });
  }
  net(pos = null) {
    if (this._play('net', { pos, gain: 0.8 })) return;
    this._blip(160, 0.12, { type: 'square', gain: 0.06, slide: 0.8 });
  }
  floor(speed = 3, pos = null) {
    const k = Math.min(1, Math.abs(speed) / 5);
    if (k < 0.08) return; // the last tiny bounces before it rolls
    if (this._play('floor_bounce', { pos, gain: 0.25 + 0.75 * k, rate: 0.95 + 0.1 * k })) return;
    this._blip(380, 0.06, { type: 'sine', gain: 0.12 * k });
  }
  /** Super smash: the recorded smash, with a low thump under it. */
  smash(pos = null) {
    this._blip(90, 0.35, { type: 'sine', gain: 0.22, slide: 0.4 });
    if (this._play('paddle_smash', { pos, gain: 1.1, wet: 0.2 })) return;
    this._blip(2200, 0.09, { type: 'square', gain: 0.12, slide: 0.5 });
  }

  // ------------------------------------------------------------------ footsteps

  /**
   * One footstep.
   * @param surface 'wood' (game room), 'carpet' (desks, lounge, meeting rooms) or 'concrete' (kitchen)
   */
  step(pos, speed = 1.4, surface = 'carpet', muffled = false) {
    const jog = Math.min(2, Math.max(0, (speed - 1.6) / 1.7)); // 0 walking, 1 jogging, 2 sprinting
    const gain = (surface === 'carpet' ? 0.12 : 0.1) * (0.75 + 0.45 * jog);
    // Steep fall-off: your own steps (about 3 m from the camera) are clear, someone across
    // the room is faint, and the far end of the office is silent.
    this._play(`steps_${surface}`, {
      pos: { x: pos.x, y: 0.05, z: pos.z }, gain, rate: 1 + 0.06 * jog, wet: 0.06,
      near: 2.5, falloff: { rolloff: 1.8, max: 15 }, muffled, dull: surface === 'carpet',
    });
  }

  /** Distance from the listener (the camera). */
  _dist(pos) {
    const L = this.ctx.listener;
    const lx = L.positionX ? L.positionX.value : 0;
    const ly = L.positionY ? L.positionY.value : 0;
    const lz = L.positionZ ? L.positionZ.value : 0;
    return Math.hypot(pos.x - lx, (pos.y ?? 0) - ly, pos.z - lz);
  }

  /** Generic hook for UI code (the work computer uses it for a filed group). */
  play(name) {
    if (name === 'hit') this._blip(1250, 0.04, { type: 'triangle', gain: 0.12, slide: 0.8 });
    else this[name]?.();
  }

  // ------------------------------------------------------------------ synthesized blips

  _blip(freq, dur, { type = 'sine', gain = 0.2, slide = 0.6 } = {}) {
    if (!this._on) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Konami code: a quick chiptune arpeggio, up for on and down for off. */
  fanfare(up = true) {
    const notes = [523, 659, 784, 1047, 1319];
    (up ? notes : [...notes].reverse()).forEach((f, i) =>
      setTimeout(() => this._blip(f, i === notes.length - 1 ? 0.35 : 0.09, { type: 'square', gain: 0.07, slide: 1 }), i * 75),
    );
  }

  /** Meter filled. */
  ready() {
    this._blip(880, 0.12, { type: 'triangle', gain: 0.12, slide: 1.5 });
  }
  /** Chess piece set down on the board: a soft wooden tock (a sharper double tock on a capture). */
  chessMove(capture = false) {
    this._blip(520, 0.05, { type: 'triangle', gain: 0.14, slide: 0.7 });
    if (capture) setTimeout(() => this._blip(380, 0.06, { type: 'triangle', gain: 0.16, slide: 0.6 }), 70);
  }
  point(won) {
    this._blip(won ? 660 : 300, 0.25, { type: 'triangle', gain: 0.15, slide: won ? 1.5 : 0.6 });
  }

  /** Short filtered noise burst (net swish). */
  _noise(dur, { gain = 0.15, freq = 3000, q = 0.8 } = {}) {
    if (!this._on) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }
  // Arcade hoops: a rubber basketball, a metal rim, a hollow backboard (no ping-pong clips).

  /** Ball through the net (`clean`: nothing but net, a fuller swish). */
  /** A squeaky-toy squeak (the office pet). `gain` 0–1 by distance, `pitch` ~1. */
  squeak(gain = 1, pitch = 1) {
    if (gain <= 0.02) return;
    const f = 950 * pitch * (0.95 + Math.random() * 0.1);
    this._blip(f, 0.07, { type: 'sine', gain: 0.16 * gain, slide: 1.5 });
    setTimeout(() => this._blip(f * 1.35, 0.09, { type: 'sine', gain: 0.13 * gain, slide: 0.75 }), 60);
  }

  swish(clean = true) {
    this._noise(0.32, { gain: clean ? 0.32 : 0.22, freq: 1800, q: 0.5 });
    this._noise(0.18, { gain: clean ? 0.12 : 0.08, freq: 4200, q: 0.9 });
  }
  /** Ball leaves your hands: a soft whoosh. */
  shoot() {
    this._noise(0.2, { gain: 0.1, freq: 600, q: 0.7 });
  }
  /** Rubber ball on the ramp: a deep, short thump (louder when it lands harder). */
  ballBounce(speed = 2) {
    const k = Math.min(1, speed / 4);
    this._blip(105, 0.14, { type: 'sine', gain: 0.12 + k * 0.22, slide: 0.55 });
    this._noise(0.06, { gain: 0.05 + k * 0.1, freq: 260, q: 1.2 });
  }
  /** Ball off the metal rim: a bright clang. */
  rim(power = 0.5) {
    this._blip(640, 0.22, { type: 'triangle', gain: 0.05 + power * 0.08, slide: 0.99 });
    this._blip(1730, 0.16, { type: 'sine', gain: 0.03 + power * 0.06, slide: 0.99 });
    this._blip(2690, 0.08, { type: 'sine', gain: 0.02 + power * 0.04, slide: 0.99 });
  }
  /** Ball off the backboard: a hollow thud with a little rattle. */
  board() {
    this._blip(120, 0.12, { type: 'sine', gain: 0.24, slide: 0.6 });
    this._noise(0.1, { gain: 0.08, freq: 900, q: 1.5 });
  }
  /** End of the round. */
  buzzer() {
    this._blip(150, 0.9, { type: 'sawtooth', gain: 0.12, slide: 0.98 });
    this._blip(154, 0.9, { type: 'square', gain: 0.06, slide: 0.98 });
  }

  // ------------------------------------------------------------------ the elevator and beyond

  /** One decaying sine partial at time `t` (seconds from now), into `dest` (default: master). */
  _partial(freq, t, dur, gain, { type = 'sine', dest = null, attack = 0.005, detune = 0 } = {}) {
    if (!this._on) return;
    const ctx = this.ctx;
    const at = ctx.currentTime + t;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(dest ?? this.master);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  /** The elevator's arrival chime: two soft bell tones (down a third when going down). */
  ding(up = true) {
    const [a, b] = up ? [1046.5, 1318.5] : [1318.5, 1046.5];
    for (const [f, t] of [[a, 0], [b, 0.32]]) {
      this._partial(f, t, 1.6, 0.09);
      this._partial(f * 2.76, t, 0.5, 0.025);
      this._partial(f * 5.4, t, 0.18, 0.01);
    }
  }

  /** Steel doors sliding in their track. */
  doorSlide() {
    this._noise(1.1, { gain: 0.05, freq: 260, q: 0.6 });
    this._blip(70, 0.25, { type: 'sine', gain: 0.06, slide: 0.8 });
  }

  /**
   * Elevator music: a soft bossa nova (ii–V–I–VI in C) on a little electric piano, upright bass
   * and brushes, squeezed through a cheap ceiling speaker. Plays until the returned stop().
   */
  elevatorMusic() {
    if (!this._on) return () => {};
    const ctx = this.ctx;
    const speaker = ctx.createBiquadFilter();
    speaker.type = 'bandpass';
    speaker.frequency.value = 1100;
    speaker.Q.value = 0.45;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + 0.4);
    bus.connect(speaker).connect(this.master);
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    speaker.connect(wet).connect(this.reverb);
    const beat = 60 / 112;
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // [bass root, chord tones] per bar.
    const bars = [
      [50, [65, 69, 72, 76]], // Dm9
      [43, [65, 69, 71, 76]], // G13
      [48, [64, 67, 71, 74]], // Cmaj9
      [45, [61, 67, 70, 73]], // A7b9
    ];
    const melody = [76, 74, 72, 74, 76, 79, 77, 76, 74, 72, 71, 72, 74, 76, 73, 69];
    let bar = 0;
    let alive = true;
    const startAt = ctx.currentTime + 0.05;
    const schedule = () => {
      if (!alive) return;
      const t0 = startAt + bar * 4 * beat - ctx.currentTime;
      const [root, chord] = bars[bar % 4];
      // Bossa comping: the chord on 1, the "and" of 2, and 4.
      for (const b of [0, 1.5, 3]) chord.forEach((m, i) => this._partial(hz(m), t0 + b * beat + i * 0.012, beat * 1.4, 0.028, { dest: bus, attack: 0.01, detune: i * 3 }));
      // Bass: root on 1, fifth on 3 (with the little pickup).
      this._partial(hz(root), t0, beat * 1.6, 0.16, { dest: bus, type: 'triangle' });
      this._partial(hz(root + 7), t0 + 2 * beat, beat * 1.2, 0.13, { dest: bus, type: 'triangle' });
      this._partial(hz(root + 7), t0 + 3.5 * beat, beat * 0.5, 0.09, { dest: bus, type: 'triangle' });
      // A lazy melody line, two notes a bar.
      for (const k of [0, 1]) {
        const m = melody[(bar * 2 + k) % melody.length];
        this._partial(hz(m), t0 + k * 2 * beat + 0.02, beat * 1.9, 0.05, { dest: bus, type: 'triangle', attack: 0.03 });
        this._partial(hz(m + 12), t0 + k * 2 * beat + 0.02, beat * 0.6, 0.012, { dest: bus, attack: 0.01 });
      }
      bar++;
      setTimeout(schedule, Math.max(0, (t0 + 4 * beat - 0.6) * 1000));
    };
    schedule();
    // Brushes: a soft swish on every eighth, louder on the off-beats.
    const brushT = setInterval(() => alive && this._noise(0.09, { gain: 0.012, freq: 6500, q: 0.7 }), (beat / 2) * 1000);
    return () => {
      alive = false;
      clearInterval(brushT);
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
      bus.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      setTimeout(() => bus.disconnect(), 1500);
    };
  }

  /** Wind across an open roof: looping filtered noise that breathes. Returns stop(). */
  wind() {
    if (!this._on) return () => {};
    const ctx = this.ctx;
    const n = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < n; i++) {
      b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); // brown-ish
      d[i] = b * 6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 2.5);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 160;
    lfo.connect(lfoG).connect(lp.frequency);
    src.connect(lp).connect(g).connect(this.master);
    src.start();
    lfo.start();
    return () => {
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      src.stop(t + 1.1);
      lfo.stop(t + 1.1);
    };
  }

  /**
   * The street: a low traffic rumble with a little hiss on top. Returns { set(k), stop() }, where
   * k (0–1) is how much of it you hear (all of it outside, some through the lobby glass).
   */
  city() {
    if (!this._on) return { set() {}, stop() {} };
    const ctx = this.ctx;
    const n = ctx.sampleRate * 5;
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < n; i++) {
      b = 0.97 * b + 0.03 * (Math.random() * 2 - 1);
      d[i] = b * 4 + (Math.random() * 2 - 1) * 0.02;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    src.connect(lp).connect(g).connect(this.master);
    src.start();
    return {
      set(k) {
        const t = ctx.currentTime;
        g.gain.setTargetAtTime(0.0001 + 0.13 * k, t, 0.25);
        lp.frequency.setTargetAtTime(300 + 600 * k, t, 0.25);
      },
      stop() {
        const t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0.0001, t, 0.3);
        src.stop(t + 1.5);
      },
    };
  }

  /** A car horn: two short beeps on a reedy chord. */
  honk() {
    for (const t of [0, 0.22]) {
      setTimeout(() => {
        this._blip(392, 0.16, { type: 'sawtooth', gain: 0.035, slide: 1 });
        this._blip(494, 0.16, { type: 'sawtooth', gain: 0.03, slide: 1 });
      }, t * 1000);
    }
  }

  /** A gull's cry (`gain` 0–1 by distance). */
  gull(gain = 1) {
    if (!this._on || gain < 0.02) return;
    const ctx = this.ctx;
    const calls = 1 + Math.floor(Math.random() * 3);
    const base = 1500 + Math.random() * 500;
    for (let i = 0; i < calls; i++) {
      const at = ctx.currentTime + i * 0.22;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base * 1.2, at);
      o.frequency.exponentialRampToValueAtTime(base * 0.75, at + 0.18);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2200;
      f.Q.value = 3;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.07 * gain, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      o.connect(f).connect(g).connect(this.master);
      o.start(at);
      o.stop(at + 0.25);
    }
  }

  /** A firework: the whistle going up, then (after the sound has crossed the bay) the boom. */
  fireworkLaunch(gain = 1) {
    if (!this._on) return;
    const ctx = this.ctx;
    const at = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(900, at);
    o.frequency.exponentialRampToValueAtTime(2400, at + 1.4);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.018 * gain, at + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.5);
    o.connect(g).connect(this.master);
    o.start(at);
    o.stop(at + 1.6);
  }
  fireworkBoom(gain = 1) {
    if (!this._on) return;
    this._blip(55, 1.1, { type: 'sine', gain: 0.32 * gain, slide: 0.6 });
    this._noise(1.4, { gain: 0.22 * gain, freq: 180, q: 0.5 });
    // The crackle as the stars burn.
    for (let i = 0; i < 14; i++) setTimeout(() => this._noise(0.03, { gain: 0.05 * gain * Math.random(), freq: 3500, q: 1 }), 300 + Math.random() * 1400);
  }

  /** The robot's chirpy voice: a few square-wave syllables. */
  robot(syllables = 4) {
    for (let i = 0; i < syllables; i++) {
      const f = 500 + Math.random() * 700;
      setTimeout(() => this._blip(f, 0.07, { type: 'square', gain: 0.035, slide: 0.7 + Math.random() * 0.8 }), i * 85);
    }
  }

  /** Lights coming on: a heavy relay clunk and a hum settling in. */
  clunk() {
    this._blip(90, 0.18, { type: 'square', gain: 0.08, slide: 0.5 });
    this._noise(0.08, { gain: 0.1, freq: 500, q: 1 });
  }

  /** A fridge door: the seal letting go as it opens, or the thud of it shutting, `far` metres off. */
  fridge(open = true, far = 0) {
    const gain = 1 / (1 + (far / 4) ** 2);
    if (open) {
      this._noise(0.12, { gain: 0.05 * gain, freq: 900, q: 0.7 });
      this._blip(140, 0.09, { type: 'sine', gain: 0.07 * gain, slide: 0.6 });
    } else {
      this._blip(85, 0.14, { type: 'sine', gain: 0.1 * gain, slide: 0.5 });
      this._noise(0.06, { gain: 0.05 * gain, freq: 400, q: 1 });
    }
  }

  /** A can cracked open: the click of the tab, then the hiss. */
  canOpen() {
    this._blip(2100, 0.03, { type: 'square', gain: 0.04, slide: 0.5 });
    setTimeout(() => this._noise(0.32, { gain: 0.07, freq: 6500, q: 0.6 }), 40);
  }

  /** A drink stood on a table: a soft knock. */
  setDown() {
    this._blip(190, 0.05, { type: 'sine', gain: 0.05, slide: 0.6 });
    this._noise(0.03, { gain: 0.025, freq: 1200, q: 0.8 });
  }

  /** The cap of a bottle twisted off: the seal cracking, twice. */
  capOff() {
    this._blip(1500, 0.02, { type: 'square', gain: 0.03, slide: 0.7 });
    setTimeout(() => this._blip(1700, 0.02, { type: 'square', gain: 0.025, slide: 0.7 }), 70);
  }

  /**
   * A cup of coffee from the machine, `far` metres off: the button, the grinder for `grind`
   * seconds, then the pump and the trickle into the cup for `pour`.
   */
  coffee({ grind, pour }, far = 0) {
    const gain = 1 / (1 + (far / 4) ** 2);
    this._blip(1250, 0.05, { type: 'sine', gain: 0.05 * gain, slide: 1 });
    // The grinder: a motor's drone with the beans rattling through it.
    setTimeout(() => this._blip(172, grind - 0.2, { type: 'sawtooth', gain: 0.035 * gain, slide: 0.94 }), 120);
    for (let t = 0.14; t < grind - 0.1; t += 0.045) {
      setTimeout(() => this._noise(0.05, { gain: (0.035 + Math.random() * 0.03) * gain, freq: 1500 + Math.random() * 1800, q: 1.6 }), t * 1000);
    }
    // The pump's hum, and the coffee running into the cup, dying away as it fills.
    setTimeout(() => {
      this._blip(98, pour, { type: 'triangle', gain: 0.05 * gain, slide: 1 });
      this._noise(pour, { gain: 0.03 * gain, freq: 2300, q: 0.9 });
      this._noise(pour, { gain: 0.022 * gain, freq: 650, q: 1.4 });
    }, grind * 1000);
  }

  /** Ice in a shaker, then a clink. */
  shaker() {
    for (let i = 0; i < 10; i++) setTimeout(() => this._noise(0.05, { gain: 0.06, freq: 2600 + Math.random() * 1500, q: 2 }), i * 70);
    setTimeout(() => this._blip(2600, 0.25, { type: 'sine', gain: 0.05, slide: 1 }), 850);
  }

  /** A big rubber ball: boing. */
  /**
   * A Wilhelm-style scream, synthesized (the famous film recording is a studio's sample, so it
   * isn't shipped): a sawtooth voice through "ah" vowel formants that shoots up, holds, then
   * a second shorter yelp that falls away to "uh". `pos` places it in the world.
   */
  scream(pos = null) {
    if (!this._on) return;
    scream(this.ctx, this._at(pos, 0.7), this.ctx.currentTime + 0.02, this.reverb);
  }

  /** A gain node to play into: panned to `pos` in 3D (with the room's falloff) or straight out. */
  _at(pos, gain) {
    const g = this.ctx.createGain();
    g.gain.value = gain;
    if (!pos) {
      g.connect(this.master);
      return g;
    }
    const p = this.ctx.createPanner();
    Object.assign(p, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 2.5, rolloffFactor: 0.8 });
    p.positionX.value = pos.x;
    p.positionY.value = pos.y;
    p.positionZ.value = pos.z;
    g.connect(p).connect(this.master);
    return g;
  }

  boing(speed = 2) {
    const k = Math.min(1, speed / 5);
    this._blip(170, 0.22, { type: 'sine', gain: 0.06 + 0.16 * k, slide: 1.6 });
  }
}

/**
 * Cut a clip of several separate events into one buffer per event: find each sharp rise in
 * loudness (at least `gap` seconds after the last), back up to just before it, keep `len`
 * seconds with a fade-out, and level each cut to the same peak.
 */
export function slice(ctx, buf, { gap, len, rel = 0.25 }) {
  const sr = buf.sampleRate;
  const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const d = chans[0];
  const win = Math.max(1, Math.floor(sr * 0.002));
  const env = [];
  for (let i = 0; i < d.length; i += win) {
    let m = 0;
    for (let j = i, e = Math.min(i + win, d.length); j < e; j++) {
      const a = Math.abs(d[j]);
      if (a > m) m = a;
    }
    env.push(m);
  }
  let peak = 0;
  for (const v of env) peak = Math.max(peak, v);
  const thr = peak * rel;
  // First find where each event starts...
  const starts = [];
  let last = -1e9;
  let quiet = true; // loudness has dropped back since the last event
  for (let k = 0; k < env.length; k++) {
    const t = k * 0.002;
    if (env[k] < thr * 0.5) quiet = true;
    if (env[k] < thr || t - last < gap || !quiet) continue;
    // Back up to where this event starts (up to 20 ms).
    let s = k;
    while (s > 0 && k - s < 10 && env[s - 1] > env[k] * 0.08) s--;
    starts.push(Math.max(0, s * win - Math.floor(sr * 0.003)));
    last = t;
    quiet = false;
  }
  // ...then cut each one, stopping short of the next so cuts never carry two events.
  const out = [];
  starts.forEach((start, idx) => {
    const end = Math.min(d.length, start + Math.floor(len * sr), (starts[idx + 1] ?? Infinity) - Math.floor(sr * 0.004));
    const n = end - start;
    if (n < sr * 0.05) return;
    const cut = ctx.createBuffer(chans.length, n, sr);
    let m = 0;
    for (const ch of chans) for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(ch[start + i]));
    const norm = m > 0 ? 0.9 / m : 1;
    chans.forEach((ch, c) => {
      const o = cut.getChannelData(c);
      for (let i = 0; i < n; i++) {
        const fade = i > n * 0.6 ? (n - i) / (n * 0.4) : 1;
        const fadeIn = Math.min(1, i / (sr * 0.002));
        o[i] = ch[start + i] * norm * fade * fadeIn;
      }
    });
    out.push(cut);
  });
  return out;
}

/** A small, fairly live room: decaying stereo noise with a few early reflections. */
function roomImpulse(ctx, seconds) {
  const sr = ctx.sampleRate;
  const n = Math.floor(sr * seconds);
  const ir = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 6.5) * Math.min(1, t / 0.008);
    }
    for (const [ms, a] of [[11, 0.5], [19, 0.35], [29, 0.3], [43, 0.2]]) {
      const i = Math.floor((ms + c * 3) * sr / 1000);
      if (i < n) d[i] += a * (c ? -1 : 1);
    }
  }
  return ir;
}

/**
 * The scream's voice, into `dest` from time `t0` (also used offline to check its level). A
 * sawtooth with vibrato and a little pitch jitter, through four parallel formant band-passes,
 * plus breath noise; `wet` gets a share for the room. About 1.1 s long.
 */
export function scream(ctx, dest, t0, wet = null) {
  const end = t0 + 1.15;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  // "AAAAH" ... "uhhh": a hard onset, a held cry, a quick dip, a shorter falling yelp.
  out.gain.exponentialRampToValueAtTime(1, t0 + 0.05);
  out.gain.exponentialRampToValueAtTime(0.85, t0 + 0.46);
  out.gain.exponentialRampToValueAtTime(0.06, t0 + 0.58);
  out.gain.exponentialRampToValueAtTime(0.8, t0 + 0.64);
  out.gain.exponentialRampToValueAtTime(0.0001, end);
  out.connect(dest);
  if (wet) {
    const send = ctx.createGain();
    send.gain.value = 0.35;
    out.connect(send).connect(wet);
  }
  const voice = ctx.createOscillator();
  voice.type = 'sawtooth';
  const f = voice.frequency;
  f.setValueAtTime(330, t0);
  f.exponentialRampToValueAtTime(780, t0 + 0.08);
  f.exponentialRampToValueAtTime(700, t0 + 0.42);
  f.exponentialRampToValueAtTime(540, t0 + 0.56);
  f.setValueAtTime(620, t0 + 0.6);
  f.exponentialRampToValueAtTime(710, t0 + 0.67);
  f.exponentialRampToValueAtTime(300, end);
  const vib = ctx.createOscillator();
  vib.frequency.value = 6.8;
  const vibAmt = ctx.createGain();
  vibAmt.gain.value = 16;
  vib.connect(vibAmt).connect(f);
  const jit = ctx.createOscillator();
  jit.type = 'square';
  jit.frequency.value = 23;
  const jitAmt = ctx.createGain();
  jitAmt.gain.value = 5;
  jit.connect(jitAmt).connect(f);
  // Formants: "ah" for the cry, sliding toward "uh" for the yelp.
  const formants = [
    [850, 650, 90, 3.2],
    [1250, 1100, 110, 2.0],
    [2800, 2600, 170, 1.2],
    [3600, 3400, 250, 0.6],
  ];
  for (const [ah, uh, bw, gain] of formants) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = ah / bw;
    bp.frequency.setValueAtTime(ah, t0);
    bp.frequency.setValueAtTime(ah, t0 + 0.6);
    bp.frequency.exponentialRampToValueAtTime(uh, end);
    const g = ctx.createGain();
    g.gain.value = gain;
    voice.connect(bp).connect(g).connect(out);
  }
  // Breath: high noise riding along under the voice.
  const n = Math.floor(ctx.sampleRate * (end - t0));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const breath = ctx.createBufferSource();
  breath.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.value = 3000;
  hp.Q.value = 0.6;
  const bg = ctx.createGain();
  bg.gain.value = 0.06;
  breath.connect(hp).connect(bg).connect(out);
  for (const o of [voice, vib, jit, breath]) {
    o.start(t0);
    o.stop(end + 0.05);
  }
}
