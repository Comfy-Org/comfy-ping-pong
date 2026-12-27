import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as finish from './materials.js';
import { rows, turned, square, fence } from './shapes.js';

/**
 * What a lobby is fitted out with, for any city's interior to use: floors laid in metres, benches,
 * planters, a rope line, doors that stay shut, downlights. Each piece adds its solids to the batch
 * for its surface and, where it would stop you, a box to `colliders`; at the end the whole fit-out
 * is one mesh a surface, so a lobby is a dozen draw calls however much is in it.
 *
 *   const fit = new Fitout(floorHeight);
 *   fit.floor(finish.terrazzo, { minX, maxX, minZ, maxZ });
 *   fit.bench(x, z, turn, 2.2);
 *   group.add(fit.build('Hall lobby'));
 *   colliders.push(...fit.colliders);
 *
 * Nothing here is lettered, numbered or badged, and nothing is modelled on a maker's product: a
 * bench is a plinth and a cushion.
 *
 * `turn` is about the upright, as everywhere in the scene: a piece's own +z is turned to
 * (sin turn, cos turn). A piece that isn't square to the scene stops you along its own edges all
 * the same: its footprint is given as rows of boxes (shapes.js).
 *
 * For a round room there are floors, carpets and ceilings laid over a ring or part of one
 * (ringFloor and the rest), with their pictures in metres like the square ones; and a plate over
 * any outline at all (plate), for where a floor wants making good between the two. For a room on
 * more than one storey (storeys.js) there's a railing that follows a stair, a rail that follows
 * a curve, and `on()` to stand pieces on a landing and get back what stops you up there, apart
 * from what stops you below.
 */

/**
 * How far a finished floor stands above the structural one it's laid on, and a carpet above that
 * (m). Not thin: a floor that's a hair above what's under it flickers against it from across a room.
 */
export const FLOOR_FINISH = 0.05;
export const CARPET_PILE = 0.025;

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

/** Solids of one surface, gathered to be one mesh. */
export class Batch {
  constructor() {
    this.list = [];
  }

  get empty() {
    return this.list.length === 0;
  }

  /** Any geometry, put at (x, y, z) and turned about the upright. */
  add(geometry, x = 0, y = 0, z = 0, turn = 0) {
    _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, turn), _s);
    this.list.push(geometry.applyMatrix4(_m));
    return this;
  }

  /** A box standing on (x, y, z): w across, h tall, d deep. */
  box(w, h, d, x, y, z, turn = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, turn);
  }

  /** An upright cylinder standing on (x, y, z). */
  post(r, h, x, y, z, sides = 12, top = r) {
    return this.add(new THREE.CylinderGeometry(top, r, h, sides), x, y + h / 2, z);
  }

  mesh(material, name = '', { cast = true, receive = true } = {}) {
    const mesh = new THREE.Mesh(mergeGeometries(this.list.map((g) => (g.index ? g.toNonIndexed() : g))), material);
    for (const g of this.list) g.dispose();
    mesh.name = name;
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }
}

/** What a w × d footprint at (x, z) stops a walker with once it's turned: the box round it if it's square to the scene, rows of them if not. */
function footprint(x, z, w, d, turn, name) {
  if (!square(turn)) return rows(turned(x, z, w, d, turn), { step: 0.16, name });
  const c = Math.abs(Math.cos(turn));
  const s = Math.abs(Math.sin(turn));
  const hx = (w * c + d * s) / 2;
  const hz = (w * s + d * c) / 2;
  return [{ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, name }];
}

/** A slab whose picture is laid in metres: `tile` metres to a repeat, from the scene's own origin, so two slabs side by side match. */
function slab(minX, maxX, minZ, maxZ, y, thick, tile) {
  const g = new THREE.BoxGeometry(maxX - minX, thick, maxZ - minZ);
  g.translate((minX + maxX) / 2, y + thick / 2, (minZ + maxZ) / 2);
  const { position, normal, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const side = Math.abs(normal.getY(i)) < 0.5;
    uv.setXY(i, (position.getX(i) + (side ? position.getY(i) : 0)) / tile, (position.getZ(i) + (side ? position.getY(i) : 0)) / tile);
  }
  return g;
}

const TURN = Math.PI * 2;

/**
 * Flat faces, gathered to be one geometry: each a triangle or four corners, with the way it looks,
 * and its picture laid in metres as slab()'s is (`tile` metres to a repeat, from the scene's own
 * origin).
 */
function faces(tile) {
  const position = [];
  const normal = [];
  const uv = [];
  /** Three corners, which look toward (ox, oy, oz): put the right way round for that. */
  const tri = (a, b, c, ox, oy, oz) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length, ny /= length, nz /= length;
    if (nx * ox + ny * oy + nz * oz < 0) {
      [b, c] = [c, b];
      nx = -nx, ny = -ny, nz = -nz;
    }
    const side = Math.abs(ny) < 0.5;
    for (const p of [a, b, c]) {
      position.push(p[0], p[1], p[2]);
      normal.push(nx, ny, nz);
      uv.push((p[0] + (side ? p[1] : 0)) / tile, (p[2] + (side ? p[1] : 0)) / tile);
    }
  };
  return {
    tri,
    /** Four corners in order round the face, which looks toward (ox, oy, oz). */
    face(a, b, c, d, ox, oy, oz) {
      tri(a, b, c, ox, oy, oz);
      tri(a, c, d, ox, oy, oz);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

/**
 * A slab over a ring between two radii, or the part of it from angle a0 to a1 (a point at angle a
 * is at (cx + cos a · r, cz + sin a · r)): from y up to y + thick, its picture laid in metres as
 * slab()'s is, so a round floor and a square one beside it match. `unseen`: the face nobody will
 * ever look at ('bottom' of a floor, 'top' of a ceiling), which is then left out.
 */
function ringSlab(cx, cz, r0, r1, a0, a1, y, thick, tile, every = Math.PI / 96, unseen = null) {
  const whole = Math.abs(a1 - a0) >= TURN - 1e-9;
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / every - 1e-9));
  const { face, geometry } = faces(tile);
  const at = (i, r, h) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, h, cz + Math.sin(a) * r];
  };
  const top = y + thick;
  for (let i = 0; i < n; i++) {
    const mid = a0 + ((a1 - a0) * (i + 0.5)) / n;
    const ox = Math.cos(mid), oz = Math.sin(mid);
    if (unseen !== 'top') face(at(i, r0, top), at(i, r1, top), at(i + 1, r1, top), at(i + 1, r0, top), 0, 1, 0);
    if (unseen !== 'bottom') face(at(i, r0, y), at(i, r1, y), at(i + 1, r1, y), at(i + 1, r0, y), 0, -1, 0);
    face(at(i, r1, y), at(i + 1, r1, y), at(i + 1, r1, top), at(i, r1, top), ox, 0, oz);
    if (r0 > 0) face(at(i, r0, y), at(i + 1, r0, y), at(i + 1, r0, top), at(i, r0, top), -ox, 0, -oz);
  }
  if (!whole)
    for (const [i, way] of [[0, -1], [n, 1]]) {
      const a = a0 + ((a1 - a0) * i) / n;
      const turn = Math.sign(a1 - a0) * way;
      face(at(i, r0, y), at(i, r1, y), at(i, r1, top), at(i, r0, top), -Math.sin(a) * turn, 0, Math.cos(a) * turn);
    }
  return geometry();
}

/**
 * A slab over any outline on the plan ([x, z] corners in order, either way round): from y up to
 * y + thick, with an edge to every side of it, its picture laid in metres as slab()'s is. The
 * outline may turn in on itself (an L, a U) so long as it doesn't cross itself. `unseen`: as
 * ringSlab()'s.
 */
function outlineSlab(outline, y, thick, tile, unseen = null) {
  const { tri, face, geometry } = faces(tile);
  const top = y + thick;
  const corners = outline.map(([x, z]) => new THREE.Vector2(x, z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(corners, [])) {
    const [p, q, r] = [outline[a], outline[b], outline[c]];
    if (unseen !== 'top') tri([p[0], top, p[1]], [q[0], top, q[1]], [r[0], top, r[1]], 0, 1, 0);
    if (unseen !== 'bottom') tri([p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], 0, -1, 0);
  }
  // Which way round it was given says which side of each edge is out.
  let area = 0;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) area += outline[j][0] * outline[i][1] - outline[i][0] * outline[j][1];
  const out = Math.sign(area) || 1;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[j];
    const [bx, bz] = outline[i];
    face([ax, y, az], [bx, y, bz], [bx, top, bz], [ax, top, az], (bz - az) * out, 0, -(bx - ax) * out);
  }
  return geometry();
}

export class Fitout {
  /** @param y the height of the structural floor the fit-out stands on */
  constructor(y = 0) {
    this.y = y;
    /** What stops a walker: a box for each piece that stands on the floor. */
    this.colliders = [];
    this._batches = new Map();
  }

  /** The batch for a surface, by its name in the palette (materials.js, or a city's own): `fit.of(finish.walnut)`. */
  of(surface) {
    let batch = this._batches.get(surface);
    if (!batch) this._batches.set(surface, (batch = new Batch()));
    return batch;
  }

  // ---------------------------------------------------------------- floors and ceilings

  /** A floor finish over a rectangle, `thick` deep, its top `lift` above the structural floor. */
  floor(surface, { minX, maxX, minZ, maxZ }, { thick = FLOOR_FINISH, lift = thick, tile = finish.TERRAZZO_TILE } = {}) {
    this.of(surface).add(slab(minX, maxX, minZ, maxZ, this.y + lift - thick, thick, tile));
    return this;
  }

  /** A carpet laid on the finished floor: its field, and a plain band `border` wide all round it, a little lower. */
  carpet(rect, { border = 0.22, lift = FLOOR_FINISH + CARPET_PILE } = {}) {
    const { minX, maxX, minZ, maxZ } = rect;
    this.floor(finish.carpetBorder, rect, { thick: 0.02, lift: lift - 0.01, tile: 1 });
    this.floor(finish.carpet, { minX: minX + border, maxX: maxX - border, minZ: minZ + border, maxZ: maxZ - border }, { thick: 0.02, lift, tile: finish.CARPET_TILE });
    return this;
  }

  /** A flat soffit or ceiling facing down at height `y` (above the scene's zero, not the floor). */
  ceiling(surface, { minX, maxX, minZ, maxZ }, y, thick = 0.06) {
    this.of(surface).box(maxX - minX, thick, maxZ - minZ, (minX + maxX) / 2, y, (minZ + maxZ) / 2);
    return this;
  }

  /** A round downlight set into a ceiling whose underside is at `y`. (`sides`: fewer for one of a great many.) */
  downlight(x, y, z, r = 0.1, sides = 16) {
    this.of(finish.bronze).add(new THREE.CylinderGeometry(r + 0.035, r + 0.035, 0.03, sides), x, y - 0.015, z);
    this.of(finish.lamp).add(new THREE.CylinderGeometry(r, r, 0.012, sides), x, y - 0.034, z);
    return this;
  }

  /**
   * A plate over any outline on the plan: `outline` is its corners in order ([x, z], either way
   * round; an L or a U will do, so long as it doesn't cross itself), its top `lift` above what the
   * fit-out stands on and `thick` deep. It's what makes a floor good where two things built square
   * to different lines meet: the head of a straight stair and a landing cut on a curve, the saddle
   * in a doorway, the lid on a joint. Laid flush (`lift: 0`) in the floor's own surface, lapped a
   * little over both edges, it isn't seen at all: there's just floor. Proud, in brass or stone,
   * it's a threshold. It's floor either way and doesn't stop you (if it stands proud, whoever says
   * how high the ground is says so for it: shapes.js, within()).
   */
  plate(surface, outline, { thick = FLOOR_FINISH, lift = thick, tile = finish.TERRAZZO_TILE, unseen = null } = {}) {
    this.of(surface).add(outlineSlab(outline, this.y + lift - thick, thick, tile, unseen));
    return this;
  }

  // ---------------------------------------------------------------- the same, for a round room

  /**
   * A floor finish over a ring, or part of one: `ring` is { cx, cz, r0, r1 } and, for a part,
   * `from` and `to` (angles: a point at angle a is at (cx + cos a · r, cz + sin a · r)).
   */
  ringFloor(surface, { cx, cz, r0, r1, from = 0, to = TURN }, { thick = FLOOR_FINISH, lift = thick, tile = finish.TERRAZZO_TILE, every } = {}) {
    this.of(surface).add(ringSlab(cx, cz, r0, r1, from, to, this.y + lift - thick, thick, tile, every, 'bottom'));
    return this;
  }

  /** A carpet laid round a ring: its field, and a plain band `border` wide along both its edges, a little lower. */
  ringCarpet(ring, { border = 0.22, lift = FLOOR_FINISH + CARPET_PILE, every } = {}) {
    this.ringFloor(finish.carpetBorder, ring, { thick: 0.02, lift: lift - 0.01, tile: 1, every });
    this.ringFloor(finish.carpet, { ...ring, r0: ring.r0 + border, r1: ring.r1 - border }, { thick: 0.02, lift, tile: finish.CARPET_TILE, every });
    return this;
  }

  /** A flat soffit over a ring or part of one, facing down at height `y` (above the scene's zero, not the floor). */
  ringCeiling(surface, { cx, cz, r0, r1, from = 0, to = TURN }, y, thick = 0.06, every) {
    this.of(surface).add(ringSlab(cx, cz, r0, r1, from, to, y, thick, 1, every, 'top'));
    return this;
  }

  /**
   * A rail round a ring or part of one, `r` out from its middle: a handrail along a curved guard,
   * a kerb, a skirting. `wide` across and `high` deep, its underside `up` above what the fit-out
   * stands on, and every face of it there to be looked at. (Posts are railing()'s, or the building's.)
   */
  ringRail(surface, { cx, cz, r, from = 0, to = TURN }, up, { wide = 0.08, high = 0.08, every } = {}) {
    this.of(surface).add(ringSlab(cx, cz, r - wide / 2, r + wide / 2, from, to, this.y + up, high, 1, every));
    return this;
  }

  // ---------------------------------------------------------------- what stands on the floor

  /** A backless bench: a walnut plinth, a cushion, a brass shoe. `length` along its own x. */
  bench(x, z, turn = 0, length = 2.2, depth = 0.58) {
    const y = this.y;
    this.of(finish.brass).box(length - 0.16, 0.035, depth - 0.16, x, y, z, turn);
    this.of(finish.walnut).box(length - 0.1, 0.27, depth - 0.1, x, y + 0.035, z, turn);
    this.of(finish.upholstery).box(length, 0.15, depth, x, y + 0.305, z, turn);
    this.colliders.push(...footprint(x, z, length, depth, turn, 'bench'));
    return this;
  }

  /** A bench with a back, to stand against a wall: its own +z is the way you'd face sitting on it. */
  banquette(x, z, turn = 0, length = 3, depth = 0.62) {
    const y = this.y;
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const back = -(depth / 2 - 0.06);
    this.of(finish.walnut).box(length, 0.3, depth, x, y, z, turn);
    this.of(finish.upholstery).box(length - 0.04, 0.14, depth - 0.14, x + 0.07 * s, y + 0.3, z + 0.07 * c, turn);
    this.of(finish.upholstery).box(length - 0.04, 0.52, 0.12, x + back * s, y + 0.44, z + back * c, turn);
    this.of(finish.walnut).box(length, 0.05, 0.16, x + back * s, y + 0.96, z + back * c, turn);
    this.colliders.push(...footprint(x, z, length, depth, turn, 'bench'));
    return this;
  }

  /** A cast stone planter, w × d and `h` high, with a honed rim and clipped evergreens in it. */
  planter(x, z, w = 1.6, d = 0.7, h = 0.55, turn = 0) {
    const y = this.y;
    this.of(finish.stone).box(w, h - 0.05, d, x, y, z, turn);
    this.of(finish.honed).box(w + 0.05, 0.05, d + 0.05, x, y + h - 0.05, z, turn);
    this.of(finish.soil).box(w - 0.14, 0.02, d - 0.14, x, y + h - 0.004, z, turn);
    // A row of clipped mounds every half metre, and as many rows as the planter is deep.
    const n = Math.max(1, Math.round(w / 0.5));
    const rows = Math.max(1, Math.round(d / 0.55));
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    for (let j = 0; j < rows; j++) {
      const v = rows === 1 ? 0 : (j / (rows - 1) - 0.5) * (d - 0.5);
      for (let i = 0; i < n; i++) {
        const u = (n === 1 ? 0 : (i / (n - 1) - 0.5) * (w - 0.5)) + (j % 2 ? 0.08 : -0.08) * (rows > 1);
        const tall = 0.3 + 0.08 * Math.cos(i * 2.3 + j * 1.9 + x);
        const girth = Math.min(0.3, d / 2 - 0.06);
        const shrub = new THREE.IcosahedronGeometry(1, 1).rotateY(i * 1.7 + j + z).scale(0.3, tall, girth);
        this.of(finish.foliage).add(shrub, x + u * c + v * s, y + h + tall * 0.72, z - u * s + v * c, turn);
      }
    }
    this.colliders.push(...footprint(x, z, w + 0.05, d + 0.05, turn, 'planter'));
    return this;
  }

  /** A rope line: a brass post at each point ([x, z]), and a velvet rope hung between each and the next. */
  ropeLine(points) {
    const y = this.y;
    for (const [x, z] of points) {
      this.of(finish.brass).post(0.17, 0.03, x, y, z, 20, 0.15);
      this.of(finish.brass).post(0.024, 0.9, x, y + 0.03, z, 10);
      this.of(finish.brass).add(new THREE.SphereGeometry(0.048, 12, 8), x, y + 0.95, z);
      this.colliders.push({ minX: x - 0.1, maxX: x + 0.1, minZ: z - 0.1, maxZ: z + 0.1, name: 'post' });
    }
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1];
      const [bx, bz] = points[i];
      const length = Math.hypot(bx - ax, bz - az);
      const turn = Math.atan2(bx - ax, bz - az);
      const pieces = 8;
      const sag = (t) => 0.86 - 0.16 * 4 * t * (1 - t);
      for (let k = 0; k < pieces; k++) {
        const t0 = k / pieces;
        const t1 = (k + 1) / pieces;
        const rise = sag(t1) - sag(t0);
        const run = length / pieces;
        const rope = new THREE.BoxGeometry(0.034, 0.034, Math.hypot(run, rise) + 0.004).rotateX(-Math.atan2(rise, run));
        const t = (t0 + t1) / 2;
        this.of(finish.velvet).add(rope, ax + (bx - ax) * t, y + (sag(t0) + sag(t1)) / 2, az + (bz - az) * t, turn);
      }
      // The rope stops you too, between its posts.
      this.colliders.push({ minX: Math.min(ax, bx) - 0.03, maxX: Math.max(ax, bx) + 0.03, minZ: Math.min(az, bz) - 0.03, maxZ: Math.max(az, bz) + 0.03, name: 'rope' });
    }
    return this;
  }

  /**
   * A railing: a post at each point ([x, y, z], y the height of what the post stands on there:
   * the scene's own, not above the fit-out's floor), and a rail from the top of each to the top of
   * the next. So it follows a stair as it climbs, given a point on every few treads, and runs level
   * along a landing's edge. `top`: the rail's own surface, where it isn't the posts' (a brass rail
   * on bronze posts). `stop`: it stops a walker too, along the line of its posts on the plan and
   * no wider than they are (shapes.js: `fence`, which is also how a storey's walls are cut along
   * a rail that's drawn here without `stop`); leave it off where the floor's own edge does that
   * already.
   */
  railing(points, { height = 1.02, surface = finish.brass, top = surface, post = 0.07, rail = 0.09, stop = false } = {}) {
    const posts = this.of(surface);
    const batch = this.of(top);
    for (const [x, y, z] of points) posts.box(post, height, post, x, y, z);
    for (let i = 1; i < points.length; i++) {
      const [ax, ay, az] = points[i - 1];
      const [bx, by, bz] = points[i];
      const run = Math.hypot(bx - ax, bz - az);
      const turn = Math.atan2(bx - ax, bz - az);
      // (A little long, so that two lengths meeting at an angle close over the post between them.)
      const length = Math.hypot(run, by - ay) + rail * 0.6;
      batch.add(new THREE.BoxGeometry(rail, rail, length).rotateX(-Math.atan2(by - ay, run)), (ax + bx) / 2, (ay + by) / 2 + height, (az + bz) / 2, turn);
    }
    // (Along the very line it's drawn on: shapes.js.)
    if (stop) this.colliders.push(...fence(points, { wide: post, name: 'rail' }));
    return this;
  }

  /**
   * Pieces that stand on another level than the fit-out's own floor: a landing, a gallery.
   * `furnish(fit)` adds them as usual, standing at `y`; what comes back is what stops a walker up
   * there (taken out of `colliders`, which is what stops one on the floor below).
   */
  on(y, furnish) {
    const floor = this.y;
    const before = this.colliders.length;
    this.y = y;
    try {
      furnish(this);
    } finally {
      this.y = floor;
    }
    return this.colliders.splice(before);
  }

  /**
   * A pair of doors that stay shut, in a bronze frame, standing just proud of a wall: w across the
   * pair and h high, facing its own +z. A slot of light over them, and nothing written on either.
   */
  doors(x, z, turn = 0, w = 2, h = 2.4, { light = true } = {}) {
    const y = this.y;
    const at = (u, v) => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)];
    const put = (surface, u, v, bw, bh, bd, base = 0) => {
      const [px, pz] = at(u, v);
      this.of(surface).box(bw, bh, bd, px, y + base, pz, turn);
    };
    for (const side of [-1, 1]) {
      put(finish.bronze, side * (w / 2 + 0.05), 0.04, 0.1, h + 0.1, 0.16);
      put(finish.doorLeaf, side * w / 4, 0.03, w / 2 - 0.012, h, 0.055);
      put(finish.brass, side * w / 4, 0.062, w / 2 - 0.06, 0.2, 0.008, 0.02);
      put(finish.brass, side * 0.09, 0.085, 0.028, 0.62, 0.028, 0.88);
    }
    put(finish.bronze, 0, 0.04, w + 0.2, 0.1, 0.16, h);
    if (light) put(finish.lamp, 0, 0.09, w * 0.36, 0.05, 0.02, h + 0.16);
    return this;
  }

  /** Everything added, as one group: a mesh a surface. Floors and lamps throw no shadow of their own. */
  build(name = 'Interior fit-out') {
    const group = new THREE.Group();
    group.name = name;
    const flat = new Set([finish.terrazzo, finish.carpet, finish.carpetBorder, finish.lamp]);
    for (const [surface, batch] of this._batches) {
      if (batch.empty) continue;
      group.add(batch.mesh(surface(), `${name}: ${surface.name}`, { cast: !flat.has(surface) }));
    }
    this._batches.clear();
    return group;
  }
}

/**
 * A plain room, for a city that wants a lobby before it's drawn one: four plastered walls square to
 * the scene, a terrazzo floor, a ceiling with downlights, and a way in on one side. It hands back
 * everything the manager asks of an interior (Interiors.js), so it can be a city's build() as it stands:
 *
 *   build: () => plainRoom({ minX: 2, maxX: 10, minZ: -30, maxZ: -24, floor: 0, height: 3.4 })
 *
 * The door itself isn't drawn here (it's whatever the building outside has): you arrive standing
 * inside it.
 */
export function plainRoom({ minX, maxX, minZ, maxZ, floor = 0, height = 3.2, wall = 0.2, furnish = true }) {
  const RADIUS = 0.26; // a walker's own (world/Explore.js)
  const fit = new Fitout(floor);
  const box = { minX, maxX, minZ, maxZ };
  fit.floor(finish.terrazzo, box);
  fit.ceiling(finish.plaster, box, floor + height);
  const colliders = [];
  const side = (x0, x1, z0, z1) => {
    fit.of(finish.plaster).box(x1 - x0, height, z1 - z0, (x0 + x1) / 2, floor, (z0 + z1) / 2);
    colliders.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, name: 'wall' });
  };
  side(minX - wall, maxX + wall, minZ - wall, minZ);
  side(minX - wall, maxX + wall, maxZ, maxZ + wall);
  side(minX - wall, minX, minZ, maxZ);
  side(maxX, maxX + wall, minZ, maxZ);
  const nx = Math.max(1, Math.round((maxX - minX) / 2.4));
  const nz = Math.max(1, Math.round((maxZ - minZ) / 2.4));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) fit.downlight(minX + ((i + 0.5) * (maxX - minX)) / nx, floor + height, minZ + ((j + 0.5) * (maxZ - minZ)) / nz);
  if (furnish && maxX - minX > 4 && maxZ - minZ > 3) fit.bench((minX + maxX) / 2, (minZ + maxZ) / 2, 0, Math.min(2.2, maxX - minX - 2.4));
  const group = fit.build('Plain room');
  return {
    group,
    floor: floor + FLOOR_FINISH,
    rects: [{ minX: minX + RADIUS, maxX: maxX - RADIUS, minZ: minZ + RADIUS, maxZ: maxZ - RADIUS }],
    colliders: [...colliders, ...fit.colliders],
    camRects: [{ minX: minX + 0.1, maxX: maxX - 0.1, minZ: minZ + 0.1, maxZ: maxZ - 0.1, top: floor + height - 0.15 }],
    camBlocks: [],
    surfaceAt: () => 'concrete',
  };
}
