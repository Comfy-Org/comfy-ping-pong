import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { Terminal } from '../computer/Terminal.js';
import { SeatRoute } from './SeatRoute.js';
import { Sitting } from './Sitting.js';

/**
 * Sitting down anywhere: every chair, stool, sofa, booth and beanbag in the office.
 * Walk up, press F, and your character sits (the same seated pose as chess). Sofas,
 * benches and booths have a seat per person. Any movement key, F or Esc stands you up.
 *
 * You walk round to the front of the seat, pull the chair out if it's tucked in, sit down and
 * slide in; getting up is the same in reverse (Sitting.js; SeatRoute.js finds the way).
 * `seat.ox, seat.oz` is how far the seat is from its place meanwhile.
 *
 * Desk chairs with a monitor in front are computers: sitting there flies the camera
 * into the screen and starts the work program (src/computer/Terminal.js).
 */

/** Seatable props (their seats face +Z; `flip` is for a model whose seat faces -Z). */
const SEATABLE = [
  { re: /office_chair_mesh|cafe_chair|dining_chair_black|shop_stool/, movable: true },
  { re: /^sofa\.glb|sectional_sofa|green_booth|booth_bench_grey/, bench: true },
  { re: /lounge_chair|beanbag/ },
];

const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
/** The walk keys that are down right now; the touch stick, pushed, counts as one more ('stick'). */
const steering = (explore) => [...MOVE_KEYS.filter((c) => explore.keys.has(c)), ...(explore.stick.x || explore.stick.y ? ['stick'] : [])];

export class Seats {
  /**
   * @param skip seats already used by something else (the chess chairs): [{x, z, yaw, fx, fz, seatY}]
   */
  constructor(game, explore, props, skip = []) {
    this.game = game;
    this.explore = explore;
    this.list = [];
    /** One convex hull per seatable item (world space), for the debug view and seat fitting. */
    this.hulls = [];
    this.current = null;
    this.route = new SeatRoute(explore);
    /** Where you've got to with the current seat. */
    this._sitting = null;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this.terminal = new Terminal(game, () => this.stand());
    const monitors = props.filter((p) => /monitor_/.test(p.file)).map((p) => p.obj);
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);

    const homeOf = (obj) => ({ obj, ox: 0, oz: 0, home: { x: obj.position.x, z: obj.position.z } });
    /** The chess chairs, in the same order as `skip`: ChessTable decides who sits there and how. */
    this.chess = skip.map((s) => {
      const near = props.filter((p) => /cafe_chair/.test(p.file)).map((p) => ({ obj: p.obj, d: Math.hypot(s.x - p.obj.position.x, s.z - p.obj.position.z) }));
      return { ...s, file: 'cafe_chair.glb', movable: true, ...homeOf(near.sort((a, b) => a.d - b.d)[0].obj) };
    });

    for (const { file, obj } of props) {
      const kind = SEATABLE.find((k) => k.re.test(file));
      if (!kind) continue;
      if (this.chess.some((s) => s.obj === obj)) continue;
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
        const seat = { x, z, yaw, fx, fz, seatY: hit.point.y + (kind.bench ? 0.1 : 0), file, depth, front, f, movable: !!kind.movable, ...homeOf(obj) };
        // Where a bench ends either side of this seat (an L-sofa's chaise side is as good as closed).
        if (kind.bench) seat.ends = [lx - width / 2 - along, lx + width / 2 - along];
        if (/office_chair_mesh/.test(file)) seat.monitor = facingMonitor(seat, monitors);
        this.list.push(seat);
      }
    }
  }

  /**
   * Spots for Explore's F prompt. `floor` ({ rects, colliders }): the floor these seats are on, if
   * that isn't the one you're on now (the roof and lobby are built while you're still in the office).
   */
  spots(floor) {
    const ex = this.explore;
    if (floor && (floor.rects !== ex.rects || floor.colliders !== ex.colliders)) {
      const was = { rects: ex.rects, colliders: ex.colliders };
      Object.assign(ex, { rects: floor.rects, colliders: floor.colliders });
      try {
        return this.spots();
      } finally {
        Object.assign(ex, was);
      }
    }
    for (const seat of this.list) seat.stand = this._standSpot(seat);
    // Boxed-in seats (no open spot right next to them) answer from a little further away.
    const spots = this.list.map((seat) => ({
      id: 'seat',
      label: seat.monitor ? 'Use the computer' : 'Sit down',
      x: seat.stand.open ? seat.stand.x : seat.x,
      z: seat.stand.open ? seat.stand.z : seat.z,
      r: seat.stand.open ? 0.65 : 1.15,
      seat,
    }));
    return spots.filter((s) => this.route.reachable(s.seat, s));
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
    // A key you're already holding as you press F doesn't count as walking off until you let go.
    this._held = new Set(steering(this.explore));
    g.hud.setPrompt('');
    this.current = seat;
    this._sitting = new Sitting(this.route, me, seat, () => this._sitInfo(seat));
    if (this._sitting.failed) {
      this._sitting.release();
      this.current = null;
      this._sitting = null;
      g.hud.message("Can't get to it", '', 1);
    }
  }

  /** You're in front of it: how to sit on it, unless someone beat you to it. */
  _sitInfo(seat) {
    const g = this.game;
    const me = g.players[g.localSide];
    if (g.players.some((p) => p !== me && p.walk?.sit && Math.hypot(p.walk.sit.x - seat.x, p.walk.sit.z - seat.z) < 0.5)) {
      g.hud.message('Taken', '', 1);
      return null;
    }
    // No table in front: hands rest on the lap.
    const table = seat.monitor ? { top: 0.74 } : { top: seat.seatY + 0.1 };
    // edge: how far in front of the seat point its front edge is (the feet stay in front of it).
    const edge = seat.front != null && !seat.monitor ? seat.front - seat.f : null;
    this._camPos.copy(g.camera.position);
    this._camLook.copy(this.explore._camLook);
    g.hud.setPrompt(seat.monitor ? '' : '<kbd>F</kbd> Stand up');
    g.emit('sit', { file: seat.file, computer: !!seat.monitor });
    if (seat.monitor) {
      g.hud.el.classList.add('seated');
      this._zoomT = 0;
    }
    // look: the screen in front of you, if any.
    return { y: seat.seatY, table, edge, chair: true, look: seat.monitor };
  }

  stand() {
    const seat = this.current;
    if (!seat) return;
    if (this._sitting.phase === 'sit') {
      this.terminal.close();
      this.explore.yaw = seat.yaw + Math.PI; // camera behind you
      if (seat.monitor) {
        // Back out of the screen from where the camera is.
        this.explore._camPos.copy(this._camPos);
        this.explore._camLook.copy(this._camLook);
      }
      this.game.hud.el.classList.remove('seated');
      this.game.hud.setPrompt('');
    }
    this._sitting.stand();
    if (this._sitting.done) this._leave();
  }

  /** See you off a seat you sat on some other way (the chess table). */
  finish(sitting) {
    this.current = sitting.seat;
    this._sitting = sitting;
    if (sitting.done) this._leave();
  }

  /** Clear of the seat: you're free to walk, at the pace you were going. */
  _leave() {
    const { way, phase } = this._sitting;
    const w = this.game.players[this.game.localSide].walk;
    const v = w && phase === 'out' ? way.v : 0;
    this.explore._vel?.set(v ? Math.sin(w.yaw) * v : 0, 0, v ? Math.cos(w.yaw) * v : 0);
    this.current = null;
    this._sitting = null;
  }

  /** Off the seat at once (called back to the match). */
  reset() {
    if (!this.current) return;
    this.terminal.close();
    this.game.hud.el.classList.remove('seated');
    this._sitting.release();
    this.current = null;
    this._sitting = null;
  }

  /** Every frame, whether or not you're exploring: seats (and whoever's on them) slide to where they're wanted. */
  tick(dt) {
    for (const seats of [this.list, this.chess]) for (const seat of seats) {
      let x = 0, z = 0;
      const pulled = this._remote?.seat === seat ? this._remote : null;
      if (seat.user) ({ x, z } = seat.user.offset);
      else if (pulled) {
        const a = Math.min(1, dt * 14);
        x = seat.ox + (pulled.x - seat.ox) * a;
        z = seat.oz + (pulled.z - seat.oz) * a;
      } else if (seat.movable && (seat.ox || seat.oz)) {
        // Nobody's using it: the chair goes back to its place.
        const left = Math.max(0, 1 - (dt * 0.9) / Math.hypot(seat.ox, seat.oz));
        x = seat.ox * left;
        z = seat.oz * left;
      }
      if (x === seat.ox && z === seat.oz) continue;
      seat.ox = x;
      seat.oz = z;
      if (seat.movable) {
        seat.obj.position.set(seat.home.x + x, seat.obj.position.y, seat.home.z + z);
        // Its box for bumping into goes with it.
        const c = this.explore.colliders?.find((c) => c.obj === seat.obj);
        if (c) {
          seat.box ??= { minX: c.minX, maxX: c.maxX, minZ: c.minZ, maxZ: c.maxZ };
          Object.assign(c, { minX: seat.box.minX + x, maxX: seat.box.maxX + x, minZ: seat.box.minZ + z, maxZ: seat.box.maxZ + z });
        }
      }
      for (const { walk } of this.game.players) if (walk?.sit?.seat === seat) Object.assign(walk.sit, { x: seat.x + x, z: seat.z + z });
    }
  }

  /**
   * What the other player needs to show us sitting here (sent with each 'walk' message):
   * [x, z, yaw, seat height, front edge or -1, table/lap height]. Null unless we're on a seat.
   */
  netSeat() {
    const seat = this.current;
    const sit = seat && this.game.players[this.game.localSide].walk?.sit;
    if (!sit?.chair) return null;
    const r = (v) => +v.toFixed(3);
    return [r(seat.x), r(seat.z), r(sit.yaw), r(sit.y), sit.edge == null ? -1 : r(sit.edge), r(sit.table.top)];
  }

  /** …and how far the seat we're using is from its place: [x, z, dx, dz]. Null if it's in its place. */
  netPull() {
    const me = this.game.players[this.game.localSide];
    const seat = [...this.list, ...this.chess].find((s) => s.user?.who === me);
    if (!seat || (!seat.ox && !seat.oz)) return null;
    return [seat.x, seat.z, seat.ox, seat.oz].map((v) => +v.toFixed(3));
  }

  /** The other player's gone: whatever chair they'd pulled out goes back by itself. */
  dropRemote() {
    this._remote = null;
  }

  /** The remote player's chair is pulled out (from netPull()), or back in its place (null). */
  applyRemotePull(a) {
    const seat = a && this._at(a[0], a[1]);
    this._remote = seat ? { seat, x: a[2], z: a[3] } : null;
  }

  _at(x, z) {
    return [...this.list, ...this.chess].find((s) => Math.hypot(s.x - x, s.z - z) < 0.05);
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
    const seat = this._at(x, z);
    if (cur?.chair && (seat ? cur.seat === seat : Math.hypot(cur.x - x, cur.z - z) < 0.05)) return; // already there
    const at = { x: x + (seat?.ox ?? 0), z: z + (seat?.oz ?? 0) };
    ch.walk.sit = { y, ...at, yaw, table: { top }, edge: edge < 0 ? null : edge, chair: true, look: seat?.monitor, seat };
  }

  /** Per frame on the way to a seat, on it, and getting up from it. */
  update(dt) {
    const seat = this.current;
    const keys = steering(this.explore);
    const me = this.game.players[this.game.localSide];
    const on = this._sitting;
    if (this._held) for (const c of this._held) if (!keys.includes(c)) this._held.delete(c);
    const moving = keys.some((c) => !this._held?.has(c));
    if (moving && !this.terminal.open && (on.phase === 'go' || on.phase === 'sit')) this.stand();
    else {
      this.explore.steer(_steer);
      on.steer = moving && _steer.lengthSq() > 0 ? _steer.normalize() : null;
      on.update(dt);
      if (on.done) this._leave();
    }
    if (!this.current || (on.phase !== 'sit' && on.phase !== 'back')) return this.explore._updateCamera(dt, me.walk.pos);
    if (!seat.monitor || on.phase === 'back') {
      this.explore._updateCamera(dt, { x: seat.x + seat.ox, z: seat.z + seat.oz }, seat.seatY + 0.75);
      return;
    }
    // Fly into the screen, then hand over to the program.
    const screen = seat.monitor;
    this._zoomT = Math.min(1, this._zoomT + dt / 1.1);
    const e = this._zoomT * this._zoomT * (3 - 2 * this._zoomT);
    const want = new THREE.Vector3(screen.x + screen.fx * (0.95 - 0.62 * e), screen.y + 0.12 * (1 - e), screen.z + screen.fz * (0.95 - 0.62 * e));
    const look = new THREE.Vector3(screen.x, screen.y, screen.z);
    const a = Math.min(1, dt * 7);
    this._camPos.lerp(want, a);
    this._camLook.lerp(look, a);
    const cam = this.game.camera;
    cam.position.copy(this._camPos);
    cam.lookAt(this._camLook);
    if (this._zoomT >= 0.85 && !this.terminal.open) this.terminal.show();
  }
}

const _steer = new THREE.Vector3();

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
  // A shelf changes the bounds of the whole prop. Aim at the glass when the
  // asset identifies it, keeping the approach on the seated player’s side.
  const face = best.getObjectByName('display_face');
  if (face) {
    const center = new THREE.Box3().setFromObject(face).getCenter(new THREE.Vector3());
    return { x: center.x, y: center.y, z: center.z, fx: -seat.fx, fz: -seat.fz };
  }
  const box = new THREE.Box3().setFromObject(best);
  // The screen faces the person: back toward the chair.
  return { x: (box.min.x + box.max.x) / 2, y: box.min.y + (box.max.y - box.min.y) * 0.6, z: (box.min.z + box.max.z) / 2, fx: -seat.fx, fz: -seat.fz };
}
