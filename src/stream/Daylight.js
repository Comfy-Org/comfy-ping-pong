/**
 * The stream's time of day (stream/Stream.js): a slow, smooth light that goes round and round over
 * the city while the stream is live. Most of the round is the clear afternoon the city was built
 * for, exactly as it was; then the sun drops and warms into golden hour, the sky gold and coral at
 * the horizon; then blue-hour twilight, when the street lamps come on and windows light up warm,
 * never dark: the city stays easy to read. Then dawn, and back to the afternoon.
 *
 *   &tod=day | golden | twilight | dawn    holds one time of day (for looking at it, and for pictures)
 *   &tod=0.75                              holds one point of the round (0 to 1)
 *   &tod=off                               no round at all: the afternoon, as before
 *   &todcycle=20                           how long a round is, in minutes (20 unless said)
 *
 * The round goes by the clock, so a page loaded again (a new build) carries on where it was.
 * Only the stream runs it; the game as it's played keeps its afternoon.
 */
import * as THREE from 'three';
import { WINDOW_LIGHT } from '../world/interiorWindows.js';

/** How long a round is, in minutes. */
export const CYCLE_MINUTES = 20;

/**
 * The times of day, as changes from the afternoon.
 *   sun / hemi / ground   the sun's, the sky light's and the ground light's colours and strengths, as multiples of the afternoon's
 *   horizon / zenith      the sky's colours at the horizon and overhead, mixed in by the amount sky
 *   glow                  the light round the sun and toward it at the horizon
 *   warm                  how much the horizon warms toward the sun, 0 to 1
 *   haze                  the fog and the background, mixed in by the amount sky
 *   sunAt                 how high the sun is (its direction's y), if lower than the afternoon's
 *   lamps / windows       how lit the street lamps and the windows are, 0 to 1
 */
const LOOKS = {
  day: { sun: ['#ffffff', 1], hemi: ['#ffffff', 1], ground: ['#ffffff', 1], sky: 0, lamps: 0, windows: 0 },
  golden: {
    sun: ['#ffbe72', 1.3], hemi: ['#ffdcb8', 1.28], ground: ['#f6cfaa', 1.2],
    horizon: '#f8bd80', zenith: '#4a74b0', glow: '#ffcb86', warm: 1, haze: '#ecd0b4', sky: 0.8,
    sunAt: 0.26, lamps: 0.2, windows: 0.12,
  },
  twilight: {
    sun: ['#a6b4ee', 0.6], hemi: ['#b3c4ee', 1.28], ground: ['#a4accc', 1.2],
    horizon: '#d99a96', zenith: '#2a4578', glow: '#f2a888', warm: 0.55, haze: '#9a9cba', sky: 0.85,
    sunAt: 0.12, lamps: 1, windows: 1,
  },
  dawn: {
    sun: ['#ffd2b0', 0.78], hemi: ['#cfd3ee', 1], ground: ['#c9b3b0', 1],
    horizon: '#f3bfae', zenith: '#4a6aa8', glow: '#ffd0b0', warm: 0.7, haze: '#d9c6c6', sky: 1,
    sunAt: 0.24, lamps: 0.35, windows: 0.3,
  },
};

/** The round: which time of day, from when to when (parts of the round). */
const KEYS = [
  [0.0, 'day'],
  [0.56, 'day'],
  [0.64, 'golden'],
  [0.75, 'golden'],
  [0.81, 'twilight'],
  [0.92, 'twilight'],
  [0.955, 'dawn'],
  [0.975, 'dawn'],
  [1.0, 'day'],
];
/** Where each held time of day is in the round. */
const HELD = { day: 0.2, golden: 0.7, twilight: 0.865, dawn: 0.965 };

const smooth = (t) => t * t * (3 - 2 * t);
const col = (hex) => new THREE.Color(hex);

const SKY_UNIFORMS = 'uniform float uTodMix; uniform vec3 uTodHorizon; uniform vec3 uTodZenith; uniform vec3 uTodGlow; uniform float uTodWarm;\nvoid main()';
const SKY_MIX = [
  'if (uTodMix > 0.0) {',
  '  float th = max(vDir.y, 0.0);',
  '  vec3 tod = mix(uTodHorizon, uTodZenith, pow(th, 0.5));',
  '  vec3 dn = normalize(vec3(vDir.x, 0.0, vDir.z) + vec3(1e-4, 0.0, 0.0));',
  '  vec3 sn = normalize(vec3(uSun.x, 0.0, uSun.z) + vec3(1e-4, 0.0, 0.0));',
  '  float side = max(dot(dn, sn), 0.0);',
  '  float ts = max(dot(normalize(vDir), normalize(uSun)), 0.0);',
  '  tod = mix(tod, uTodGlow, (1.0 - smoothstep(0.0, 0.42, th)) * pow(side, 1.6) * 0.55 * uTodWarm);',
  '  tod += uTodGlow * (pow(ts, 90.0) * 0.45 + pow(ts, 8.0) * 0.16);',
  '  c = mix(c, tod, uTodMix);',
  '}',
  'gl_FragColor = vec4(c, 1.0);',
].join('\n');

export class Daylight {
  /**
   * world: the city's ground (Lobby, or another city's), with its hemi, sun, _sunDir and _skyMesh.
   * scene: the game's scene, for its fog and background, and for finding the lamps.
   */
  constructor(world, scene, { said = new URLSearchParams(location.search) } = {}) {
    this.world = world;
    this.scene = scene;
    const tod = (said.get('tod') ?? '').toLowerCase();
    this.off = tod === 'off';
    this.held = tod in HELD ? HELD[tod] : /^\d*\.?\d+$/.test(tod) ? Number(tod) % 1 : null;
    const minutes = Number(said.get('todcycle'));
    this.period = (minutes > 0 ? minutes : CYCLE_MINUTES) * 60;
    this.base = null;
    this.lamps = [];
    this.glass = [];
    this.state = { phase: 'day', at: 0, lamps: 0, windows: 0, held: tod || '' };
    this._scanAt = -Infinity;
  }

  /** What's there in the afternoon, kept once, so every time of day is a change from it and day is exactly it. */
  _base() {
    const w = this.world;
    if (this.base || !w?.sun || !w?.hemi) return this.base;
    const sky = w._skyMesh?.material;
    this.base = {
      sun: w.sun.color.clone(), sunI: w.sun.intensity,
      hemi: w.hemi.color.clone(), hemiI: w.hemi.intensity, ground: w.hemi.groundColor.clone(),
      dir: w._sunDir?.clone() ?? null,
      reach: w.sun.target ? w.sun.position.distanceTo(w.sun.target.position) : 130,
      sky,
    };
    if (sky?.fragmentShader && !sky.uniforms.uTodMix && /gl_FragColor\s*=\s*vec4\(c,\s*1\.0?\);/.test(sky.fragmentShader)) {
      // The sky's own shader, with the time of day's colours mixed over what it drew.
      sky.uniforms.uTodMix = { value: 0 };
      sky.uniforms.uTodHorizon = { value: col('#ffffff') };
      sky.uniforms.uTodZenith = { value: col('#ffffff') };
      sky.uniforms.uTodGlow = { value: col('#ffffff') };
      sky.uniforms.uTodWarm = { value: 0 };
      sky.fragmentShader = sky.fragmentShader
        .replace('void main()', SKY_UNIFORMS)
        .replace(/gl_FragColor\s*=\s*vec4\(c,\s*1\.0?\);/, SKY_MIX);
      sky.needsUpdate = true;
    }
    return this.base;
  }

  /** Where the round is now, 0 to 1. */
  at(now = Date.now()) {
    if (this.held !== null) return this.held;
    return ((now / 1000) % this.period) / this.period;
  }

  /** The look at a point of the round: the two times of day it's between, and how far. */
  look(at) {
    let i = 0;
    while (i < KEYS.length - 2 && at >= KEYS[i + 1][0]) i++;
    const [a0, a] = KEYS[i];
    const [b0, b] = KEYS[i + 1];
    const k = b0 > a0 ? smooth(Math.min(1, Math.max(0, (at - a0) / (b0 - a0)))) : 0;
    return { a: LOOKS[a], b: LOOKS[b], k, phase: k < 0.5 ? a : b };
  }

  /** A property of the look, between the two times of day: a number, or a colour. */
  _mix(a, b, k, key, fallback) {
    const va = a[key] ?? fallback;
    const vb = b[key] ?? fallback;
    if (typeof va === 'number') return va + (vb - va) * k;
    return col(va).lerp(col(vb), k);
  }

  _part(a, b, k, key, n) {
    const va = (a[key] ?? ['#ffffff', 1])[n];
    const vb = (b[key] ?? ['#ffffff', 1])[n];
    return n === 0 ? col(va).lerp(col(vb), k) : va + (vb - va) * k;
  }

  /** Finds the lamps (and another city's lit glass) in the scene: once, and again now and then. */
  _scan(now) {
    if (now - this._scanAt < 20) return;
    this._scanAt = now;
    const lamps = [];
    const glass = [];
    this.scene.traverse((o) => {
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (m.userData?.streamLamp && !lamps.includes(m)) lamps.push(m);
        if (m.userData?.streamGlass && !glass.includes(m)) glass.push(m);
      }
    });
    this.lamps = lamps;
    this.glass = glass;
  }

  /** Each frame. */
  update() {
    if (this.off) return;
    const base = this._base();
    if (!base) return;
    const at = this.at();
    const { a, b, k, phase } = this.look(at);
    const w = this.world;
    this._scan(performance.now() / 1000);

    const sky = this._mix(a, b, k, 'sky', 0);
    const lamps = this._mix(a, b, k, 'lamps', 0);
    const windows = this._mix(a, b, k, 'windows', 0);

    // The sun and the sky's light: the afternoon's, tinted.
    w.sun.color.copy(base.sun).multiply(this._part(a, b, k, 'sun', 0));
    w.sun.intensity = base.sunI * this._part(a, b, k, 'sun', 1);
    w.hemi.color.copy(base.hemi).multiply(this._part(a, b, k, 'hemi', 0));
    w.hemi.intensity = base.hemiI * this._part(a, b, k, 'hemi', 1);
    w.hemi.groundColor.copy(base.ground).multiply(this._part(a, b, k, 'ground', 0));

    // The sun lower toward the horizon from golden hour on: longer, warmer light.
    if (base.dir && w._sunDir) {
      const lowA = a.sunAt ?? base.dir.y;
      const lowB = b.sunAt ?? base.dir.y;
      const y = Math.min(base.dir.y, lowA + (lowB - lowA) * k);
      const flat = new THREE.Vector3(base.dir.x, 0, base.dir.z).normalize();
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      w._sunDir.set(flat.x * r, y, flat.z * r);
      if (w.sun.target) w.sun.position.copy(w.sun.target.position).addScaledVector(w._sunDir, base.reach);
      if (base.sky?.uniforms?.uSun) base.sky.uniforms.uSun.value.copy(w._sunDir);
    }

    // The sky.
    if (base.sky?.uniforms?.uTodMix) {
      const u = base.sky.uniforms;
      u.uTodMix.value = sky;
      u.uTodHorizon.value.copy(this._mix(a, b, k, 'horizon', '#ffffff'));
      u.uTodZenith.value.copy(this._mix(a, b, k, 'zenith', '#ffffff'));
      u.uTodGlow.value.copy(this._mix(a, b, k, 'glow', '#ffffff'));
      u.uTodWarm.value = this._mix(a, b, k, 'warm', 0);
    }

    // The haze far off, and what's behind it. (Only while the city's own haze is up: indoors has its own.)
    const haze = this._mix(a, b, k, 'haze', '#ffffff');
    const fog = this.scene.fog;
    if (fog?.color) {
      if (!this._fog || (this._fogShown && !fog.color.equals(this._fogShown) && !fog.color.equals(this._fog))) this._fog = fog.color.clone();
      fog.color.copy(this._fog).lerp(haze, sky * 0.85);
      this._fogShown = fog.color.clone();
    }
    const bg = this.scene.background;
    if (bg?.isColor) {
      if (!this._bg || (this._bgShown && !bg.equals(this._bgShown) && !bg.equals(this._bg))) this._bg = bg.clone();
      bg.copy(this._bg).lerp(haze, sky * 0.85);
      this._bgShown = bg.clone();
    }

    // Lamps and windows.
    WINDOW_LIGHT.value = windows;
    for (const m of this.lamps) {
      if (!m.emissive) continue;
      m.userData.lampWas ??= { emissive: m.emissive.clone(), intensity: m.emissiveIntensity ?? 1 };
      const was = m.userData.lampWas;
      m.emissive.copy(was.emissive).lerp(col('#ffc46a'), lamps);
      m.emissiveIntensity = was.intensity + (3.4 - was.intensity) * lamps;
    }
    for (const m of this.glass) {
      if (!m.emissive) continue;
      m.userData.glassWas ??= m.emissive.clone();
      m.emissive.copy(m.userData.glassWas).lerp(col('#ffbe74'), windows * 0.55);
    }

    Object.assign(this.state, { phase, at: +at.toFixed(4), lamps: +lamps.toFixed(3), windows: +windows.toFixed(3) });
  }
}
