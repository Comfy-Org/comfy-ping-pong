import * as THREE from 'three';
import { pixelRatio } from '../render/DynamicResolution.js';

/**
 * Fireworks over the bay: shells go up from barges on the water, burst into stars (peonies,
 * rings, gold willows, crackling chrysanthemums) that fall, fade and twinkle. One Points draw;
 * the CPU moves every star. update() reports each burst's flash so the roof can light up with it.
 */
const MAX = 6000;
const PALETTE = ['#ff3b4e', '#ffb22e', '#ffe66b', '#58ff8a', '#41c8ff', '#b66bff', '#ff6bd8', '#ffffff'];

export class Fireworks {
  constructor(game, parent) {
    this.game = game;
    this.pos = new Float32Array(MAX * 3);
    this.vel = new Float32Array(MAX * 3);
    this.col = new Float32Array(MAX * 3);
    this.base = new Float32Array(MAX * 3);
    this.life = new Float32Array(MAX);
    this.max = new Float32Array(MAX);
    this.kind = new Uint8Array(MAX); // 0 star, 1 rising shell, 2 trail spark, 3 willow
    this.size = new Float32Array(MAX);
    this.next = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geo = geo;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uScale: pixelRatio },
      vertexShader: `
        attribute vec3 color; attribute float aSize; uniform float uScale; varying vec3 vC;
        void main() {
          vC = color;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uScale;
        }`,
      fragmentShader: `
        varying vec3 vC;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vC * (0.6 + 1.4 * smoothstep(0.25, 0.0, d)), a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    parent.add(this.points);
    this.shells = [];
    this.queue = [];
    this.flash = { intensity: 0, color: new THREE.Color() };
    this.busy = false;
  }

  /** A show of `n` shells over ~n seconds, with a finale. */
  show(n = 24) {
    this.busy = true;
    let t = 0;
    for (let i = 0; i < n; i++) {
      const finale = i > n - 7;
      t += finale ? 0.18 + Math.random() * 0.15 : 0.6 + Math.random() * 1.1;
      this.queue.push({ at: t, big: finale || Math.random() < 0.25 });
    }
    this._clock = 0;
    this._end = t + 6;
  }

  _alloc() {
    const i = this.next;
    this.next = (this.next + 1) % MAX;
    return i;
  }

  _spawn(p, v, color, life, kind, size) {
    const i = this._alloc();
    this.pos.set([p.x, p.y, p.z], i * 3);
    this.vel.set([v.x, v.y, v.z], i * 3);
    this.base.set([color.r, color.g, color.b], i * 3);
    this.col.set([color.r, color.g, color.b], i * 3);
    this.life[i] = life;
    this.max[i] = life;
    this.kind[i] = kind;
    this.size[i] = size;
    return i;
  }

  _launch(big) {
    // From the water ~1.5 km out (in the view's squashed space: ~110 m off, the bay ~6 m down).
    const x = -45 + Math.random() * 90;
    const z = -118 - Math.random() * 18;
    const from = new THREE.Vector3(x, -5.5, z);
    const apex = 7 + Math.random() * 9 + (big ? 3 : 0);
    const vy = Math.sqrt(2 * 9.8 * 0.35 * (apex - from.y));
    const i = this._spawn(from, _v.set((Math.random() - 0.5) * 1.5, vy, 0), _c.set('#ffd9a0'), 9, 1, 3.2);
    const types = ['peony', 'peony', 'ring', 'willow', 'crackle', 'double'];
    this.shells.push({ i, big, type: types[Math.floor(Math.random() * types.length)], color: PALETTE[Math.floor(Math.random() * PALETTE.length)], color2: PALETTE[Math.floor(Math.random() * PALETTE.length)] });
    this.game.sfx.fireworkLaunch(0.7);
  }

  _burst(s) {
    const p = new THREE.Vector3().fromArray(this.pos, s.i * 3);
    this.life[s.i] = 0;
    this.size[s.i] = 0;
    const big = s.big ? 1.4 : 1;
    const speed = (4.2 + Math.random() * 1.5) * big;
    const c1 = new THREE.Color(s.color);
    const c2 = new THREE.Color(s.color2);
    const n = Math.floor((s.type === 'ring' ? 110 : 180) * big);
    // A random orientation for rings.
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 1.2 - 0.6 + Math.PI / 2, Math.random() * Math.PI, 0));
    for (let k = 0; k < n; k++) {
      let dir;
      if (s.type === 'ring') {
        const a = (k / n) * Math.PI * 2;
        dir = _v.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(q);
      } else {
        // Even-ish points on a sphere.
        const y = 1 - (2 * (k + 0.5)) / n;
        const r = Math.sqrt(1 - y * y);
        const a = k * 2.39996;
        dir = _v.set(Math.cos(a) * r, y, Math.sin(a) * r);
      }
      const willow = s.type === 'willow';
      const col = willow ? _c.set('#ffb347') : s.type === 'double' && k % 2 ? c2 : c1;
      const sp = speed * (0.92 + Math.random() * 0.16) * (willow ? 0.75 : 1);
      this._spawn(p, dir.multiplyScalar(sp), col, willow ? 3.6 + Math.random() : 1.8 + Math.random() * 0.8, willow ? 3 : 0, (s.big ? 3.4 : 2.8) + Math.random());
      if (s.type === 'double' && k % 3 === 0) this._spawn(p, _v.copy(dir).multiplyScalar(0.55), c2, 1.6, 0, 2.4);
    }
    if (s.type === 'crackle') this._crackleAt = { p: p.clone(), t: 1.2 };
    this.flash.intensity = Math.max(this.flash.intensity, s.big ? 1.1 : 0.7);
    this.flash.color.copy(s.type === 'willow' ? _c.set('#ffb347') : c1);
    // The sound comes across the water a beat later.
    const g = this.game;
    setTimeout(() => g.sfx.fireworkBoom(s.big ? 1 : 0.75), 700 + Math.random() * 300);
  }

  update(dt, onFlash) {
    if (this.queue.length || this.busy) {
      this._clock += dt;
      while (this.queue.length && this.queue[0].at <= this._clock) this._launch(this.queue.shift().big);
      if (!this.queue.length && this._clock > this._end) this.busy = false;
    }
    for (let k = this.shells.length - 1; k >= 0; k--) {
      const s = this.shells[k];
      if (this.vel[s.i * 3 + 1] <= 0.4) {
        this._burst(s);
        this.shells.splice(k, 1);
      } else if (Math.random() < 0.8) {
        // A spark trail on the way up.
        const p = _p.fromArray(this.pos, s.i * 3);
        this._spawn(p, _v.set((Math.random() - 0.5) * 0.3, -0.3, (Math.random() - 0.5) * 0.3), _c.set('#ffcf8a'), 0.5, 2, 1.8);
      }
    }
    if (this._crackleAt) {
      this._crackleAt.t -= dt;
      if (this._crackleAt.t < 0) {
        const c = this._crackleAt.p;
        for (let k = 0; k < 60; k++) {
          _p.set(c.x + (Math.random() - 0.5) * 9, c.y - 2 + (Math.random() - 0.5) * 7, c.z + (Math.random() - 0.5) * 9);
          this._spawn(_p, _v.set(0, -0.5, 0), _c.set('#fffbe0'), 0.15 + Math.random() * 0.25, 0, 3.2);
        }
        this._crackleAt = null;
      }
    }
    const G = 9.8 * 0.35;
    let any = false;
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      this.life[i] -= dt;
      const k = this.kind[i];
      const j = i * 3;
      const drag = k === 3 ? 1.6 : k === 1 ? 0 : 1.1;
      const f = Math.max(0, 1 - drag * dt);
      this.vel[j] *= f;
      this.vel[j + 1] = this.vel[j + 1] * f - G * dt * (k === 3 ? 0.7 : 1);
      this.vel[j + 2] *= f;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt;
      const t = Math.max(0, this.life[i] / this.max[i]);
      // Fade out, with a twinkle at the end for stars.
      let b = k === 1 ? 1 : Math.pow(t, 0.6);
      if (k === 0 && t < 0.35) b *= Math.random() < 0.5 ? 1.4 : 0.2;
      this.col[j] = this.base[j] * b;
      this.col[j + 1] = this.base[j + 1] * b;
      this.col[j + 2] = this.base[j + 2] * b;
      if (this.life[i] <= 0) this.size[i] = 0;
    }
    if (any) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.color.needsUpdate = true;
      this.geo.attributes.aSize.needsUpdate = true;
    }
    if (this.flash.intensity > 0 || this._flashWas) {
      this.flash.intensity = Math.max(0, this.flash.intensity - dt * 1.8);
      onFlash?.(this.flash);
      this._flashWas = this.flash.intensity > 0;
    }
  }
}

const _v = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Color();
