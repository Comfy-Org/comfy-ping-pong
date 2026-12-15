import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { quality } from '../render/Quality.js';
import { walkLimits } from './Explore.js';

/**
 * Where you can't walk, shown at your feet.
 *
 * Some of what stops you has nothing to see: the pavement you can walk on ends where its survey
 * does, a plaza stops short of its far side. Come within a stride or two of any edge and a row of
 * little soft pegs rises along it, each a few inches high with a faint glow under it, clearer the
 * nearer you are and gone again as you walk away. Walk into the edge and the ones you touched
 * brighten for a moment.
 *
 * They're read from what stops you, not drawn where a wall looks to be: walkLimits (Explore.js)
 * is the boxes and floor rectangles Explore.collide() goes by, and each reading marks the floor
 * near you on a fine grid as somewhere your centre can be or can't, exactly as collide() would
 * decide it. The pegs stand along the rim of the patch you're standing in (so not round the far
 * side of a wall), just short of where your body stops.
 *
 * It costs one draw call and no light: the pegs are instances of one small shape, faded by how
 * far each is from you in the shader, so nothing is sent to the GPU while you stand still.
 */
const CELL = 0.05; // the grid the floor near you is read on (m): the pegs are that true to where you stop
const REACH = 1.5; // an edge further from you than this isn't shown…
const FULL = 0.5; // …and one this near is shown at its clearest
const STEP = 0.3; // read the floor again once you've moved this far…
const AGAIN_MS = 500; // …and this often anyway (chairs get pulled out)
const HALF = REACH + STEP + 0.3; // how far the grid reaches each way from you
const N = 2 * Math.ceil(HALF / CELL) + 1;
const INSET = 0.07; // the pegs stand this far short of where your body stops
const TOUCH = 0.06; // this near an edge, and heading into it, is a bump
const TALL = 0.1; // how high a peg stands (m)
const BREATH = 2.2; // how fast they breathe (radians a second)…
const BREATHS = (350 * 2 * Math.PI) / BREATH; // …and the clock starts again after this many seconds: 350 whole breaths
// The street is 20,000 boxes and rectangles: only those round about are gone through at each reading.
const WIDE = 9; // kept: everything within this of where the list was made…
const WIDE_MOVE = WIDE - HALF - 1; // …which serves until you've gone this far from there
const WIDE_MS = 2000; // (or this long: boxes come and go)
const MOST = 1024; // edges noted at a reading, before the nearest are kept

const OFF = 0; // not floor (outside every rectangle)
const FLOOR = 1; // your centre could be here
const BOX = 2; // floor, but too close to something
const MINE = 3; // floor you can get to from where you are

const KEY = 'edgeHints';

function stored() {
  try {
    const asked = new URLSearchParams(location.search).get('hints');
    if (asked === 'off' || asked === 'on') return asked === 'on';
    const kept = localStorage.getItem(KEY);
    if (kept === '0' || kept === '1') return kept === '1';
  } catch {}
  return true;
}

export class EdgeHints {
  constructor(game) {
    this.game = game;
    this.on = stored();
    this.show = 0; // 0…1: eased, so they don't blink out as you sit down
    this.bump = 0;
    this.count = 0;
    this.grid = new Uint8Array(N * N);
    this._queue = new Int32Array(N * N);
    this._found = new Float32Array(MOST * 5); // x, z of where your centre stops, which way is out, how far from you
    this._bins = new Uint16Array(32);
    this._near = { colliders: [], rects: [], fromColliders: null, fromRects: null, x: 0, z: 0, at: 0, sizes: '' };
    this._made = 0;
    this._fit();
    this._since = 1;
  }

  /** On or off (the ⋯ sheet's switch), remembered. */
  set(on) {
    this.on = !!on;
    try {
      localStorage.setItem(KEY, this.on ? '1' : '0');
    } catch {}
  }

  /** The picture setting changed (render/Quality.js): fewer pegs, and plainer ones, on a lighter picture. */
  refit() {
    if (this._fitted !== quality.name) this._fit();
  }

  _fit() {
    const g = this.game;
    const fit = quality.profile.hints;
    this._fitted = quality.name;
    this.gap = fit.gap;
    this.most = fit.most;
    const was = this.mesh;
    const geometry = new THREE.InstancedBufferGeometry().copy(shape(fit.round));
    this._data = new Float32Array(this.most * 6); // x, y, z, a number of its own; out x, z
    this._attr = new THREE.InstancedInterleavedBuffer(this._data, 6);
    this._attr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aAt', new THREE.InterleavedBufferAttribute(this._attr, 4, 0));
    geometry.setAttribute('aOut', new THREE.InterleavedBufferAttribute(this._attr, 2, 4));
    geometry.instanceCount = 0;
    this._edges = new Float32Array(this.most * 4); // the same, for the bump: where you stop, and which way is out
    this.material ??= material();
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.name = 'edge hints';
    this.mesh.frustumCulled = false; // (they're wherever you are)
    this.mesh.renderOrder = 3; // after the floor's own see-through things, and the glass
    this.mesh.visible = false;
    this.mesh.matrixAutoUpdate = false;
    g.scene.add(this.mesh);
    if (was) {
      g.scene.remove(was);
      was.geometry.dispose();
    }
    this.count = 0;
    this._readAt = null;
  }

  /** Per frame, once the walkers have moved. */
  update(dt) {
    const g = this.game;
    const ex = g.explore;
    const me = g.players[g.localSide];
    const w = me?.walk;
    // (On a scooter you're still the one steering: world/Scooter.js. Anything else scripted, they're away.)
    const riding = !!ex.cinematic?.ride;
    const walking = this.on && ex.active && !!w && !w.sit && (!ex.cinematic || riding) && !ex.chess?.seated && !ex.seats?.current && !ex.hoops?.playing;
    this.show += ((walking ? 1 : 0) - this.show) * (1 - Math.exp(-(walking ? 5 : 9) * dt));
    if (!walking && this.show < 0.01) {
      this.show = this.bump = 0;
      // (Left in the picture, empty, for its first few frames: its shader is made behind the menu, not at your first step.)
      this.mesh.visible = this._made < 4;
      if (this.mesh.visible) this._made++;
      this.count = this.mesh.geometry.instanceCount = 0;
      this._readAt = null; // (wherever you next walk, it's read afresh)
      return;
    }
    this.mesh.visible = true;
    const u = this.material.uniforms;
    u.uShow.value = this.show;
    u.uTime.value = (u.uTime.value + dt) % BREATHS; // (kept small, and whole breaths, so it never skips)
    if (!walking) return; // (fading out where they stood)

    const p = w.pos;
    const now = performance.now();
    const at = this._readAt;
    if (!at || at.world !== ex.world || now > at.due || (p.x - at.x) ** 2 + (p.z - at.z) ** 2 > STEP * STEP) this._read(ex, me, p, now);
    u.uYou.value.set(p.x, p.z);

    // Walking into an edge: the pegs there brighten, most as you first touch it.
    let pressed = false;
    const v = riding ? ex.cinematic.vel : ex._vel;
    if (v && v.x * v.x + v.z * v.z > 0.04) {
      const e = this._edges;
      let best = this.gap * 0.8;
      for (let k = 0, o = 0; k < this.count; k++, o += 4) {
        const nx = e[o + 2], nz = e[o + 3];
        const s = (e[o] - p.x) * nx + (e[o + 1] - p.z) * nz; // how much further you could go that way
        if (s > TOUCH || s < -0.3 || v.x * nx + v.z * nz < 0.25) continue;
        const t = Math.abs((p.x - e[o]) * nz - (p.z - e[o + 1]) * nx); // how far along the edge this peg is from you
        if (t >= best) continue;
        best = t;
        pressed = true;
        u.uBump.value.x = p.x + nx * this._radius;
        u.uBump.value.y = p.z + nz * this._radius;
      }
    }
    if (pressed && !this._pressed && this._since > 0.25) this.bump = 1;
    if (pressed) this._since = 0;
    else this._since += dt;
    this._pressed = pressed;
    this.bump += ((pressed ? 0.4 : 0) - this.bump) * (1 - Math.exp(-3.5 * dt));
    u.uBump.value.z = this.bump;
  }

  /** The boxes and rectangles round about (kept for a while: see WIDE). */
  _roundAbout(limits, p, now) {
    const near = this._near;
    const sizes = `${limits.colliders.length}/${limits.rects.length}`;
    if (near.fromColliders === limits.colliders && near.fromRects === limits.rects && near.sizes === sizes && now < near.at + WIDE_MS && Math.abs(p.x - near.x) < WIDE_MOVE && Math.abs(p.z - near.z) < WIDE_MOVE) return near;
    const within = (c) => c.maxX > p.x - WIDE && c.minX < p.x + WIDE && c.maxZ > p.z - WIDE && c.minZ < p.z + WIDE;
    near.colliders.length = near.rects.length = 0;
    for (const c of limits.colliders) if (within(c)) near.colliders.push(c);
    for (const r of limits.rects) if (within(r)) near.rects.push(r);
    Object.assign(near, { fromColliders: limits.colliders, fromRects: limits.rects, sizes, x: p.x, z: p.z, at: now });
    return near;
  }

  /** Reads the floor round you, and stands the pegs along the edge of it. */
  _read(ex, me, p, now) {
    const limits = walkLimits(ex, me);
    const R = (this._radius = limits.radius);
    const near = this._roundAbout(limits, p, now);
    const grid = this.grid;
    // The grid's lines are the world's (every CELL from the origin), so a peg stays where it is as you move.
    const i0 = Math.round(p.x / CELL) - (N >> 1);
    const j0 = Math.round(p.z / CELL) - (N >> 1);
    const x0 = i0 * CELL;
    const z0 = j0 * CELL;
    const x1 = x0 + (N - 1) * CELL;
    const z1 = z0 + (N - 1) * CELL;
    grid.fill(OFF);
    // Floor: inside any of the rectangles (edges included, as collide() has it).
    for (const r of near.rects) {
      if (r.maxX < x0 || r.minX > x1 || r.maxZ < z0 || r.minZ > z1) continue;
      const a = Math.max(0, Math.ceil((r.minX - x0) / CELL - 1e-6));
      const b = Math.min(N - 1, Math.floor((r.maxX - x0) / CELL + 1e-6));
      if (a > b) continue;
      const c = Math.max(0, Math.ceil((r.minZ - z0) / CELL - 1e-6));
      const d = Math.min(N - 1, Math.floor((r.maxZ - z0) / CELL + 1e-6));
      for (let j = c; j <= d; j++) grid.fill(FLOOR, j * N + a, j * N + b + 1);
    }
    // Less whatever's within your own width of a box.
    const R2 = R * R - 1e-9; // (standing exactly your own width from a box is allowed: collide() leaves you there)
    for (const c of near.colliders) {
      if (c.maxX + R < x0 || c.minX - R > x1 || c.maxZ + R < z0 || c.minZ - R > z1) continue;
      const a = Math.max(0, Math.ceil((c.minX - R - x0) / CELL));
      const b = Math.min(N - 1, Math.floor((c.maxX + R - x0) / CELL));
      const lo = Math.max(0, Math.ceil((c.minZ - R - z0) / CELL));
      const hi = Math.min(N - 1, Math.floor((c.maxZ + R - z0) / CELL));
      for (let j = lo; j <= hi; j++) {
        const z = z0 + j * CELL;
        const dz = z < c.minZ ? c.minZ - z : z > c.maxZ ? z - c.maxZ : 0;
        for (let i = a, k = j * N + a; i <= b; i++, k++) {
          if (grid[k] !== FLOOR) continue;
          const x = x0 + i * CELL;
          const dx = x < c.minX ? c.minX - x : x > c.maxX ? x - c.maxX : 0;
          if (dx * dx + dz * dz < R2) grid[k] = BOX;
        }
      }
    }

    // The patch you're standing in: floor joined to the floor under you.
    const queue = this._queue;
    let head = 0;
    let tail = 0;
    const ci = Math.round((p.x - x0) / CELL);
    const cj = Math.round((p.z - z0) / CELL);
    for (let ring = 0; ring <= 4 && !tail; ring++)
      for (let j = cj - ring; j <= cj + ring && !tail; j++)
        for (let i = ci - ring; i <= ci + ring && !tail; i++) {
          if (i < 0 || j < 0 || i >= N || j >= N || grid[j * N + i] !== FLOOR) continue;
          grid[j * N + i] = MINE;
          queue[tail++] = j * N + i;
        }
    while (head < tail) {
      const k = queue[head++];
      const i = k % N;
      if (i > 0 && grid[k - 1] === FLOOR) (grid[k - 1] = MINE), (queue[tail++] = k - 1);
      if (i < N - 1 && grid[k + 1] === FLOOR) (grid[k + 1] = MINE), (queue[tail++] = k + 1);
      if (k >= N && grid[k - N] === FLOOR) (grid[k - N] = MINE), (queue[tail++] = k - N);
      if (k < N * (N - 1) && grid[k + N] === FLOOR) (grid[k + N] = MINE), (queue[tail++] = k + N);
    }

    // Its rim: wherever the next square over isn't floor you can stand on. One peg every so far
    // along it, on the world's own lines again.
    const every = Math.max(2, Math.round(this.gap / CELL));
    const found = this._found;
    const far = REACH + STEP + R;
    let n = 0;
    const note = (i, j, nx, nz) => {
      if (n >= MOST) return;
      const x = x0 + i * CELL + nx * CELL * 0.5;
      const z = z0 + j * CELL + nz * CELL * 0.5;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d > far) return;
      const o = n++ * 5;
      found[o] = x;
      found[o + 1] = z;
      found[o + 2] = nx;
      found[o + 3] = nz;
      found[o + 4] = d;
    };
    const mod = (a) => ((a % every) + every) % every;
    for (let q = 0; q < tail; q++) {
      const k = queue[q];
      const i = k % N;
      const j = (k - i) / N;
      if (mod(j0 + j) === 0) {
        if (i > 0 && grid[k - 1] !== MINE) note(i, j, -1, 0);
        if (i < N - 1 && grid[k + 1] !== MINE) note(i, j, 1, 0);
      }
      if (mod(i0 + i) === 0) {
        if (j > 0 && grid[k - N] !== MINE) note(i, j, 0, -1);
        if (j < N - 1 && grid[k + N] !== MINE) note(i, j, 0, 1);
      }
    }

    // Too many (a room full of chairs): the nearest are the ones to keep.
    let cut = Infinity;
    if (n > this.most) {
      const bins = this._bins.fill(0);
      for (let k = 0; k < n; k++) bins[Math.min(31, Math.floor((found[k * 5 + 4] / far) * 32))]++;
      let sum = 0;
      for (let b = 0; b < 32; b++) {
        if (sum + bins[b] > this.most) {
          cut = (b / 32) * far;
          break;
        }
        sum += bins[b];
      }
    }
    const data = this._data;
    const edges = this._edges;
    const out = R - INSET;
    const apart = (this.gap * 0.5) ** 2; // (a corner's two rims would each put one in the same place)
    let m = 0;
    for (let k = 0; k < n && m < this.most; k++) {
      const o = k * 5;
      if (found[o + 4] >= cut) continue;
      const nx = found[o + 2], nz = found[o + 3];
      const x = found[o] + nx * out;
      const z = found[o + 1] + nz * out;
      let clash = false;
      for (let e = 0; e < m && !clash; e++) clash = (data[e * 6] - x) ** 2 + (data[e * 6 + 2] - z) ** 2 < apart;
      if (clash) continue;
      const t = m * 6;
      data[t] = x;
      // They stand on your floor, at the edge of it (not down in the road the far side of a curb).
      data[t + 1] = me.groundAt(found[o] - nx * CELL, found[o + 1] - nz * CELL);
      data[t + 2] = z;
      data[t + 3] = fract(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);
      data[t + 4] = nx;
      data[t + 5] = nz;
      const s = m * 4;
      edges[s] = found[o];
      edges[s + 1] = found[o + 1];
      edges[s + 2] = nx;
      edges[s + 3] = nz;
      m++;
    }
    this.count = m;
    this.mesh.geometry.instanceCount = m;
    this._attr.needsUpdate = true;
    this.material.uniforms.uGap.value = out;
    this._readAt = { x: p.x, z: p.z, world: ex.world, due: now + AGAIN_MS, x0, z0 };
  }
}

const fract = (v) => v - Math.floor(v);

/**
 * One peg and the glow under it, a few inches across: +x runs along the edge, +z is the way you
 * can't go. aPart is 0 for the glow on the floor and 1 for the peg; aSoft is how much of it is
 * there (the glow thins to nothing at its rim).
 */
function shape(round) {
  const part = (geometry, isPeg, soft) => {
    const count = geometry.attributes.position.count;
    geometry.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(count).fill(isPeg), 1));
    geometry.setAttribute('aSoft', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => soft(i)), 1));
    geometry.deleteAttribute('uv');
    return geometry;
  };
  // The peg: 10 cm of rounded post (4 inches), a little over an inch across.
  const r = 0.029;
  const peg = part(new THREE.CapsuleGeometry(r, TALL - 2 * r, round ? 4 : 2, round ? 10 : 6).translate(0, TALL / 2, 0), 1, () => 1);
  // The glow: a soft oval lying along the edge, clearest in the middle.
  const glow = part(new THREE.CircleGeometry(1, round ? 18 : 10).rotateX(-Math.PI / 2).scale(0.19, 1, 0.085).translate(0, 0.02, 0), 0, (i) => (i === 0 ? 1 : 0));
  const merged = mergeGeometries([glow, peg]);
  glow.dispose();
  peg.dispose();
  return merged;
}

function material() {
  return new THREE.ShaderMaterial({
    name: 'edge hints',
    transparent: true,
    depthWrite: false,
    // (No light falls on them and they cast no shadow: they're drawn as they are.)
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uYou: { value: new THREE.Vector2() },
      uBump: { value: new THREE.Vector3() }, // where you walked into the edge (x, z), and how lately
      uShow: { value: 0 },
      uTime: { value: 0 },
      uGap: { value: 0.19 },
      uTint: { value: new THREE.Color('#86ecd2') }, // a pale mint: it shows on wood, on pale paving and on tarmac
      uWarm: { value: new THREE.Color('#f3fff9') }, // and lighter still at a peg's top, and when bumped
    },
    vertexShader: /* glsl */ `
      attribute vec4 aAt;
      attribute vec2 aOut;
      attribute float aPart;
      attribute float aSoft;
      uniform vec2 uYou;
      uniform vec3 uBump;
      uniform float uShow;
      uniform float uTime;
      uniform float uGap;
      varying float vAlpha;
      varying float vSoft;
      varying float vPart;
      varying float vHit;
      varying float vUp;
      varying vec3 vNormal;
      varying vec3 vToEye;
      void main() {
        // Clearer the nearer you are to where it stops you; nothing past a stride or two.
        float d = max(0.0, distance(aAt.xz, uYou) - uGap);
        float near = 1.0 - smoothstep(${FULL.toFixed(2)}, ${REACH.toFixed(2)}, d);
        float hit = uBump.z * (1.0 - smoothstep(0.25, 0.9, distance(aAt.xz, uBump.xy)));
        // They come up out of the floor as they appear, breathe a very little, and hop when bumped.
        float size = mix(0.45, 1.0, near) * (1.0 + 0.25 * hit);
        float tall = 1.0 + 0.05 * sin(uTime * ${BREATH.toFixed(1)} + aAt.w * 6.2832) + 0.5 * hit;
        vec3 p = position * size;
        p.y *= mix(1.0, tall, aPart);
        vec2 along = vec2(aOut.y, -aOut.x); // (so the shape is turned, not mirrored)
        vec3 world = aAt.xyz + vec3(p.x * along.x + p.z * aOut.x, p.y, p.x * along.y + p.z * aOut.y);
        vNormal = vec3(normal.x * along.x + normal.z * aOut.x, normal.y, normal.x * along.y + normal.z * aOut.y);
        vToEye = cameraPosition - world;
        vAlpha = uShow * (near + 0.6 * hit);
        vSoft = aSoft;
        vPart = aPart;
        vHit = hit;
        vUp = position.y / ${TALL.toFixed(2)};
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint;
      uniform vec3 uWarm;
      varying float vAlpha;
      varying float vSoft;
      varying float vPart;
      varying float vHit;
      varying float vUp;
      varying vec3 vNormal;
      varying vec3 vToEye;
      void main() {
        float a;
        vec3 tint = uTint;
        if (vPart > 0.5) {
          // The peg has no outline: it's clearest face on and thins away to its sides, like a soft light.
          float facing = abs(dot(normalize(vNormal), normalize(vToEye)));
          a = mix(0.2, 0.7, facing * facing);
          tint = mix(uTint, uWarm, 0.1 + 0.5 * vUp * vUp);
        } else {
          a = 0.5 * vSoft * (0.4 + 0.6 * vSoft);
        }
        tint = mix(tint, uWarm, 0.6 * vHit);
        gl_FragColor = vec4(tint, clamp(a * vAlpha, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  });
}
