/**
 * The 17th floor's room tone: what the office sounds like when nothing is happening. It's made of
 * four quiet, steady sounds, all synthesized:
 *
 * - the air handling, a low rush that's everywhere;
 * - the hiss of the vents on top of it;
 * - the computers, where the desks are;
 * - and each fridge's hum, which is placed in the room, so it's by the fridge and fades as you
 *   walk away.
 *
 * How much of the first three you hear depends on the room you're in (ROOMS), and changes over a
 * second or so as you go from one to the next. Off the 17th floor it fades out: the roof has its
 * wind and the street its traffic.
 */

/**
 * How much each sound is turned down. They're set by measuring what comes out, on average,
 * below full scale: the air at 37 dB, the vents at 46, the computers at 47, and a fridge's hum at
 * 38 when you're standing by it. All together that's 7 or 8 dB under the traffic out on the street and 10
 * under the wind on the roof: there to be noticed when it stops, not listened to.
 */
const LEVEL = { air: 0.014, vents: 0.0145, computers: 0.011, hum: 0.021 };
/** How much of the air, the vents and the computers each kind of room has. */
const ROOMS = {
  game: [1, 0.6, 0],
  kitchen: [0.9, 0.55, 0],
  desks: [1, 0.7, 1],
  office: [1, 0.7, 0.8],
  lounge: [0.85, 0.5, 0.15],
  meeting: [0.6, 0.35, 0],
  conference: [0.6, 0.35, 0],
  corridor: [0.8, 0.45, 0],
  reception: [0.8, 0.45, 0],
  elevators: [0.7, 0.3, 0],
};
const ELSEWHERE = [0.8, 0.45, 0];
/** The props that hum, and how high up their compressor is (m). */
const HUMS = { 'drinks_fridge.glb': 0.12, 'fridge_steel.glb': 0.2 };
/** How fast the mix follows you from room to room, and in and out of the floor (s). */
const FOLLOW = { room: 0.9, floor: 0.6 };

/**
 * `seconds` of noise that loops without a click (its end is faded into its start), as loud as
 * full scale on average. `brown` (0 to 1) leans it toward the low end: 0 is white.
 */
function loopNoise(ctx, seconds, brown = 0) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const fade = Math.floor(ctx.sampleRate * 0.3);
  const raw = new Float32Array(n + fade);
  let b = 0;
  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1;
    b = brown * b + (1 - brown) * white;
    raw[i] = b;
  }
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const k = i < fade ? (i / fade) * (Math.PI / 2) : Math.PI / 2;
    d[i] = raw[i] * Math.sin(k) + (i < fade ? raw[n + i] * Math.cos(k) : 0);
    sum += d[i] * d[i];
  }
  const scale = 1 / Math.sqrt(sum / n);
  for (let i = 0; i < n; i++) d[i] *= scale;
  return buf;
}

/** A looping noise through a filter into a gain (returned, at nothing), which goes to `dest`. */
function layer(ctx, dest, buffer, filters) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  let out = src;
  for (const [type, frequency, q = 0.7] of filters) {
    const f = ctx.createBiquadFilter();
    Object.assign(f, { type });
    f.frequency.value = frequency;
    f.Q.value = q;
    out.connect(f);
    out = f;
  }
  const gain = ctx.createGain();
  gain.gain.value = 0;
  out.connect(gain).connect(dest);
  src.start();
  return { gain, stop: () => src.stop() };
}

/**
 * Build it on `ctx`, playing into `dest`. Returns the gains to mix it with (`air`, `vents`,
 * `computers`, each an AudioParam at 0, and `bus`, everything), `hum(x, y, z)` to put a fridge's
 * hum somewhere, and `stop()`.
 */
export function buildRoomTone(ctx, dest) {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(dest);
  const low = loopNoise(ctx, 7, 0.985);
  const white = loopNoise(ctx, 5);
  const air = layer(ctx, bus, low, [['lowpass', 450, 0.5]]);
  const vents = layer(ctx, bus, white, [['bandpass', 1100, 0.4], ['lowpass', 2600, 0.5]]);
  const computers = layer(ctx, bus, white, [['bandpass', 2900, 0.9]]);
  // The air comes and goes a little, very slowly.
  const drift = ctx.createOscillator();
  drift.frequency.value = 0.07;
  const depth = ctx.createGain();
  depth.gain.value = 0;
  drift.connect(depth).connect(air.gain.gain);
  drift.start();
  const playing = [air, vents, computers, drift];

  return {
    bus: bus.gain,
    air: air.gain.gain,
    vents: vents.gain.gain,
    computers: computers.gain.gain,
    drift: depth.gain,
    /** A compressor's hum at a point: mains hum and its overtones, with a little rumble. */
    hum(x, y, z, level = LEVEL.hum) {
      const out = ctx.createGain();
      out.gain.value = level;
      for (const [f, k] of [[60, 1], [120, 0.55], [180, 0.22], [240, 0.08]]) {
        const o = ctx.createOscillator();
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = k;
        o.connect(g).connect(out);
        o.start();
        playing.push(o);
      }
      const rumble = layer(ctx, out, low, [['bandpass', 320, 1.2]]);
      rumble.gain.gain.value = 0.5;
      playing.push(rumble);
      const at = ctx.createPanner();
      // (Heard from the camera, a few metres behind you: full until that's this far off.)
      Object.assign(at, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 2.5, rolloffFactor: 1.2 });
      at.positionX.value = x;
      at.positionY.value = y;
      at.positionZ.value = z;
      out.connect(at).connect(bus);
    },
    stop() {
      for (const p of playing) p.stop();
      bus.disconnect();
    },
  };
}

export class RoomTone {
  /** `sfx` is the game's Sfx: this plays through it, and goes quiet when it's muted. */
  constructor(sfx) {
    this.sfx = sfx;
    this.tone = null;
    this.hums = false;
    this.mix = ''; // what was last asked for
  }

  /**
   * Each frame. `room` is the id of the part of the 17th floor being listened from (see ZONES in
   * Floor.js), or null anywhere else; `props` are the office's placed props, for the fridges.
   */
  update(room, props) {
    const { sfx } = this;
    const ctx = sfx.ctx;
    if (!ctx || ctx.state !== 'running') return;
    // (Nothing's made until there's a room to hear it in.)
    if (!this.tone) {
      if (room === null || sfx.muted) return;
      this.tone = buildRoomTone(ctx, sfx.master);
    }
    const tone = this.tone;
    if (!this.hums && props?.length) {
      this.hums = true;
      for (const p of props) {
        const up = HUMS[p.file];
        if (up === undefined) continue;
        const { x, y, z } = p.obj.position;
        tone.hum(x, y + up, z);
      }
    }
    const on = room !== null && !sfx.muted;
    const mix = on ? room : '';
    if (mix === this.mix) return;
    this.mix = mix;
    const t = ctx.currentTime;
    tone.bus.setTargetAtTime(on ? 1 : 0, t, FOLLOW.floor / 3);
    if (!on) return;
    const [air, vents, computers] = ROOMS[room] ?? ELSEWHERE;
    tone.air.setTargetAtTime(LEVEL.air * air, t, FOLLOW.room / 3);
    tone.drift.setTargetAtTime(LEVEL.air * air * 0.12, t, FOLLOW.room / 3);
    tone.vents.setTargetAtTime(LEVEL.vents * vents, t, FOLLOW.room / 3);
    tone.computers.setTargetAtTime(LEVEL.computers * computers, t, FOLLOW.room / 3);
  }
}
