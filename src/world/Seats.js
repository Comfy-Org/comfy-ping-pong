import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { Terminal } from '../computer/Terminal.js';

/**
 * Sitting down anywhere: every chair, stool, sofa, booth and beanbag in the office.
 * Walk up, press F, and your character sits (the same seated pose as chess). Sofas,
 * benches and booths have a seat per person. Any movement key, F or Esc stands you up.
 *
 * Desk chairs with a monitor in front are computers: sitting there flies the camera
 * into the screen and starts the work program (src/computer/Terminal.js).
 */

/** Seatable props (their seats face +Z; `flip` is for a model whose seat faces -Z). */
const SEATABLE = [
  { re: /office_chair_mesh|cafe_chair|dining_chair_black|shop_stool/ },
  { re: /^sofa\.glb|sectional_sofa|green_booth|booth_bench_grey/, bench: true },
  { re: /lounge_chair|beanbag/ },
];

export class Seats {
  /**
   * @param skip seats already used by something else (the chess chairs): [{x, z}]
   */
  constructor(game, explore, props, skip = []) {
    this.game = game;
    this.explore = explore;
    this.list = [];
    /** One convex hull per seatable item (world space), for the debug view and seat fitting. */
    this.hulls = [];
    this.current = null;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this.terminal = new Terminal(game, () => this.stand());
    const monitors = props.filter((p) => /monitor_/.test(p.file)).map((p) => p.obj);
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);

    for (const { file, obj } of props) {
      const kind = SEATABLE.find((k) => k.re.test(file));
      if (!kind) continue;
      if (skip.some((s) => Math.hypot(s.x - obj.position.x, s.z - obj.position.z) < 0.3)) continue;
      // The prop's footprint in its own frame.
      // (Read the heading from the matrix: the Euler angles can come back as an equivalent
      // x/z-flipped triplet, where .rotation.y alone is wrong.)
      obj.updateMatrixWorld(true);
      const m = obj.matrixWorld.elements;
      const rot = Math.atan2(m[8], m[10]);
      const q = obj.quaternion.clone();
      obj.rotation.set(0, 0, 0);
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      obj.quaternion.copy(q);
      obj.updateMatrixWorld(true);
      const width = box.max.x - box.min.x;
      const depth = box.max.z - box.min.z;
      // In the prop's own frame: the backrest is at the back (min z, or max z for flipped models).
      const midX = (box.min.x + box.max.x) / 2 - obj.position.x;
      const back = (kind.flip ? -box.max.z : box.min.z) + (kind.flip ? obj.position.z : -obj.position.z);
      const cushion = kind.bench ? back + Math.min(0.5, depth * 0.45) : (box.min.z + box.max.z) / 2 - obj.position.z;
      const yaw = rot + (kind.flip ? Math.PI : 0); // the way a seated person faces
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const rx = Math.cos(yaw); // to the seated person's left
      const rz = -Math.sin(yaw);
      // Benches: one seat per ~0.7 m of the backrest's length (an L-sofa's chaise is left alone).
      const n = kind.bench ? Math.max(1, Math.floor((width - 0.3) / 0.7)) : 1;
      const lx = kind.flip ? -midX : midX;
      // The item's real shape: its vertices in the seated person's frame
      // (f = forward from the prop's origin, a = to their left, y = height).
      const pts = worldPoints(obj);
      const hull = new ConvexHull().setFromPoints(pts);
      this.hulls.push({ file, hull });
      const local = pts.map((v) => {
        const dx = v.x - obj.position.x;
        const dz = v.z - obj.position.z;
        return { f: dx * fx + dz * fz, a: dx * rx + dz * rz, y: v.y };
      });
      for (let i = 0; i < n; i++) {
        const along = lx + (n === 1 ? 0 : (i - (n - 1) / 2) * 0.7);
        // Fit the seat to its own slice of the item: the convex hull of the vertices within
        // ~a hip's width of this seat gives the cushion's front edge, so the hips go a thigh's
        // length behind it (knees just over the edge, shins hanging in front of the cushion).
        const front = frontEdge(local, along);
        let f = cushion;
        // (An L-sofa's chaise reaches ~2 m forward: there you sit against the back as before.)
        if (front !== null && front - back < 1.15 && (kind.bench || /lounge_chair/.test(file))) {
          f = Math.min(front - 0.12, Math.max(back + 0.28, front - KNEE_REACH + OVERHANG));
        }
        const x = obj.position.x + fx * f + rx * along;
        const z = obj.position.z + fz * f + rz * along;
        ray.set(new THREE.Vector3(x, 2.5, z), down);
        // The first hit from above should be the seat cushion; skip spots that miss or hit the backrest.
        const hit = ray.intersectObject(obj, true)[0];
        if (!hit || hit.point.y < 0.2 || hit.point.y > 0.75) continue;
        // Sofas and booths: the ray lands on the cushion's base, below its soft top.
        const seat = { x, z, yaw, fx, fz, seatY: hit.point.y + (kind.bench ? 0.1 : 0), file, depth, front, f };
        if (/office_chair_mesh/.test(file)) seat.monitor = facingMonitor(seat, monitors);
        this.list.push(seat);
      }
    }
  }

  /** Spots for Explore's F prompt. */
  spots() {
    for (const seat of this.list) seat.stand = this._standSpot(seat);
    // Boxed-in seats (no open spot right next to them) answer from a little further away.
    return this.list.map((seat) => ({
      id: 'seat',
      label: seat.monitor ? 'Use the computer' : 'Sit down',
      x: seat.stand.open ? seat.stand.x : seat.x,
      z: seat.stand.open ? seat.stand.z : seat.z,
      r: seat.stand.open ? 0.65 : 1.15,
      seat,
    }));
  }

  /**
   * Where you stand to sit down (and where you end up when you get up): in front of the seat
   * if there's room, otherwise beside or behind it. (A desk chair tucked in at its desk has
   * the desk in front of it, so you walk up from the aisle behind it.)
   */
  _standSpot(seat) {
    const ex = this.explore;
    const R = 0.26;
    const rx = Math.cos(seat.yaw);
    const rz = -Math.sin(seat.yaw);
    const free = (x, z) =>
      (ex.rects ?? []).some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) &&
      !(ex.colliders ?? []).some((c) => x > c.minX - R && x < c.maxX + R && z > c.minZ - R && z < c.maxZ + R);
    const tries = [
      [seat.fx * 0.6, seat.fz * 0.6],
      [rx * 0.65, rz * 0.65],
      [-rx * 0.65, -rz * 0.65],
      [-seat.fx * 0.7, -seat.fz * 0.7],
      [seat.fx * 0.45, seat.fz * 0.45],
    ];
    for (const [dx, dz] of tries) if (free(seat.x + dx, seat.z + dz)) return { x: seat.x + dx, z: seat.z + dz, open: true };
    return { x: seat.x + seat.fx * 0.7, z: seat.z + seat.fz * 0.7, open: false };
  }

  sit(seat) {
    const g = this.game;
    const me = g.players[g.localSide];
    // Someone else already there?
    const taken = g.players.some((p) => p !== me && p.walk?.pos && Math.hypot(p.walk.pos.x - seat.x, p.walk.pos.z - seat.z) < 0.35);
    if (taken) return g.hud.message('Taken', '', 1);
    this.current = seat;
    Object.assign(me.walk, { speed: 0, target: null });
    me.walk.pos.set(seat.x, 0, seat.z);
    me.walk.yaw = seat.yaw;
    // No table in front: hands rest on the lap.
    const table = seat.monitor ? { top: 0.74 } : { top: seat.seatY + 0.1 };
    // edge: how far in front of the seat point its front edge is (the feet stay in front of it).
    const edge = seat.front != null && !seat.monitor ? seat.front - seat.f : null;
    // look: the screen in front of you, if any.
    me.walk.sit = { y: seat.seatY, x: seat.x, z: seat.z, yaw: seat.yaw, table, edge, chair: true, look: seat.monitor };
    this._camPos.copy(g.camera.position);
    this._camLook.copy(g._lookAt ?? new THREE.Vector3(seat.x, 1, seat.z));
    g.hud.setPrompt(seat.monitor ? '' : '<kbd>F</kbd> Stand up');
    g.emit('sit', { file: seat.file, computer: !!seat.monitor });
    if (seat.monitor) {
      g.hud.el.classList.add('seated');
      this._zoomT = 0;
    }
  }

  stand() {
    const seat = this.current;
    if (!seat) return;
    const g = this.game;
    const me = g.players[g.localSide];
    this.terminal.close();
    this.current = null;
    me.walk.sit = null;
    me.walk.reach = null;
    const out = seat.stand ?? { x: seat.x + seat.fx * 0.55, z: seat.z + seat.fz * 0.55 };
    me.walk.pos.set(out.x, 0, out.z);
    me.walk.yaw = seat.yaw;
    this.explore.yaw = seat.yaw + Math.PI; // camera behind you
    g.hud.el.classList.remove('seated');
    g.hud.setPrompt('');
  }

  /**
   * What the other player needs to show us sitting here (sent with each 'walk' message):
   * [x, z, yaw, seat height, front edge or -1, table/lap height]. Null unless we're on a seat.
   */
  netSeat() {
    const sit = this.current && this.game.players[this.game.localSide].walk?.sit;
    if (!sit?.chair) return null;
    const r = (v) => +v.toFixed(3);
    return [r(sit.x), r(sit.z), r(sit.yaw), r(sit.y), sit.edge == null ? -1 : r(sit.edge), r(sit.table.top)];
  }

  /** The remote player is sitting on a chair, sofa, stool, … (from netSeat()), or got up (null). */
  applyRemoteSit(side, a) {
    const ch = this.game.players[side];
    if (!ch.walk) return;
    if (!a) {
      if (ch.walk.sit?.chair) ch.walk.sit = null;
      return;
    }
    const [x, z, yaw, y, edge, top] = a;
    const cur = ch.walk.sit;
    if (cur?.chair && Math.hypot(cur.x - x, cur.z - z) < 0.05) return; // already there
    const seat = this.list.find((s) => Math.hypot(s.x - x, s.z - z) < 0.05);
    ch.walk.sit = { y, x, z, yaw, table: { top }, edge: edge < 0 ? null : edge, chair: true, look: seat?.monitor };
  }

  /** Per frame while seated. */
  update(dt) {
    const seat = this.current;
    const k = this.explore.keys;
    if (!this.terminal.open && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((c) => k.has(c))) {
      return this.stand();
    }
    if (!seat.monitor) {
      this.explore._updateCamera(dt, seat, seat.seatY + 0.75);
      return;
    }
    // Fly into the screen, then hand over to the program.
    const m = seat.monitor;
    this._zoomT = Math.min(1, this._zoomT + dt / 1.1);
    const e = this._zoomT * this._zoomT * (3 - 2 * this._zoomT);
    const want = new THREE.Vector3(m.x + m.fx * (0.95 - 0.62 * e), m.y + 0.12 * (1 - e), m.z + m.fz * (0.95 - 0.62 * e));
    const look = new THREE.Vector3(m.x, m.y, m.z);
    const a = Math.min(1, dt * 7);
    this._camPos.lerp(want, a);
    this._camLook.lerp(look, a);
    const cam = this.game.camera;
    cam.position.copy(this._camPos);
    cam.lookAt(this._camLook);
    if (this._zoomT >= 0.85 && !this.terminal.open) this.terminal.show();
  }
}

/** How far in front of the hips the knees end up in the seated pose (measured on the ~1.78 m rig). */
const KNEE_REACH = 0.31; // from the seat point (the hips sit ~7 cm behind it)
/** How far the knees go past the cushion's front edge, so the shins hang clear of it. */
const OVERHANG = 0.1;

/** Every vertex of a prop in world space (thinned out for very dense models). */
function worldPoints(obj) {
  const pts = [];
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    const pos = o.isMesh && o.geometry?.attributes.position;
    if (!pos) return;
    const stride = Math.max(1, Math.floor(pos.count / 6000));
    for (let i = 0; i < pos.count; i += stride) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
  });
  return pts;
}

/**
 * The cushion's front edge for a seat at `along`: the 2D convex hull of the item's cross-section
 * (forward × height) under this seat, read at seat height. Null if there's nothing there.
 */
function frontEdge(local, along) {
  const slice = local.filter((p) => Math.abs(p.a - along) < 0.22 && p.y > 0.05 && p.y < 1.3).map((p) => [p.f, p.y]);
  if (slice.length < 3) return null;
  const hull = hull2d(slice);
  // Furthest-forward point of the hull's outline between knee and cushion height.
  let best = -Infinity;
  for (let i = 0; i < hull.length; i++) {
    const [f0, y0] = hull[i];
    const [f1, y1] = hull[(i + 1) % hull.length];
    for (const y of [0.3, 0.38, 0.46]) {
      if ((y0 - y) * (y1 - y) > 0 || y0 === y1) continue;
      best = Math.max(best, f0 + ((y - y0) / (y1 - y0)) * (f1 - f0));
    }
  }
  return Number.isFinite(best) ? best : null;
}

/** Andrew's monotone chain: the convex hull of [x, y] points, counter-clockwise. */
function hull2d(points) {
  const p = points.slice().sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** The monitor on the desk in front of a chair, as the point at the middle of its screen. */
function facingMonitor(seat, monitors) {
  let best = null;
  let bestD = 1.6;
  for (const obj of monitors) {
    const dx = obj.position.x - seat.x;
    const dz = obj.position.z - seat.z;
    const d = Math.hypot(dx, dz);
    if (d > bestD || (dx * seat.fx + dz * seat.fz) / d < 0.8) continue;
    best = obj;
    bestD = d;
  }
  if (!best) return null;
  best.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(best);
  // The screen faces the person: back toward the chair.
  return { x: (box.min.x + box.max.x) / 2, y: box.min.y + (box.max.y - box.min.y) * 0.6, z: (box.min.z + box.max.z) / 2, fx: -seat.fx, fz: -seat.fz };
}
