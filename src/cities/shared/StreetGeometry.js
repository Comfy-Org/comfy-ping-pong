import * as THREE from 'three';
import { StaticColorTriangles } from './StaticTriangles.js';

/**
 * The two kinds of shape a street scene is made of, each gathered into one piece of geometry
 * however many things are in it (a mesh a material, so a draw call a material: world/Materials.js).
 *
 *   Flat      what lies on the ground: a street as a ribbon along its centre line, a square or a
 *             lawn as its outline filled in. All of it at y = 0, facing up.
 *   Massing   what stands on it: a footprint drawn up to a height, with a flat roof. Walls and roof
 *             are coloured at their corners, so a whole city of buildings in a few tones is one mesh.
 *             The edges that make a building read as a solid (its roof line, its corners, its foot)
 *             are kept as lines, to be drawn over it.
 *
 * Shapes are [x, z] points once round, the way plan.js hands them over (the outline one way round,
 * holes the other).
 */

const UP = [0, 1, 0];
const v2 = (ring) => ring.map(([x, z]) => new THREE.Vector2(x, z));

export class Flat {
  constructor() {
    this.at = [];
  }

  /** Combine two optional paint layers for one draw without changing either source. */
  static join(first, second) {
    if (!first || !second) return first ?? second;
    const layer = new Flat();
    layer.at = first.at.concat(second.at);
    return layer;
  }

  get empty() {
    return this.at.length === 0;
  }

  _tri(ax, az, bx, bz, cx, cz) {
    // (Whichever way round it came, it faces up.)
    if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0) this.at.push(ax, 0, az, cx, 0, cz, bx, 0, bz);
    else this.at.push(ax, 0, az, bx, 0, bz, cx, 0, cz);
  }

  /** A round patch: where a ribbon turns or ends, so two that meet leave no notch. */
  disc(x, z, r, sides = 12) {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const b = ((i + 1) / sides) * Math.PI * 2;
      this._tri(x, z, x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r);
    }
    return this;
  }

  /** A line of points as a strip `width` across, rounded where it turns. `caps`: and at its two ends. */
  ribbon(pts, width, caps = true) {
    const h = width / 2;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1];
      const [bx, bz] = pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-4) continue;
      const nx = (-(bz - az) / len) * h;
      const nz = ((bx - ax) / len) * h;
      this._tri(ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz);
      this._tri(ax + nx, az + nz, bx - nx, bz - nz, ax - nx, az - nz);
    }
    for (let i = caps ? 0 : 1; i < pts.length - (caps ? 0 : 1); i++) this.disc(pts[i][0], pts[i][1], h);
    return this;
  }

  /** A line of points as a row of bars across it, `bar` long with `gap` between: a crossing's stripes. */
  stripes(pts, width, bar = 0.6, gap = 0.6, contains = null) {
    const h = width / 2;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1];
      const [bx, bz] = pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < bar) continue;
      const ux = (bx - ax) / len;
      const uz = (bz - az) / len;
      const n = Math.max(1, Math.floor((len + gap) / (bar + gap)));
      const lead = (len - (n * bar + (n - 1) * gap)) / 2;
      for (let k = 0; k < n; k++) {
        const s = lead + k * (bar + gap);
        const [x0, z0, x1, z1] = [ax + ux * s, az + uz * s, ax + ux * (s + bar), az + uz * (s + bar)];
        // A mapped crossing often starts on the sidewalk. Optionally omit
        // bars whose corners would paint beyond the carriageway.
        if (contains && (!contains(x0 - uz * h, z0 + ux * h) || !contains(x1 - uz * h, z1 + ux * h) ||
            !contains(x0 + uz * h, z0 - ux * h) || !contains(x1 + uz * h, z1 - ux * h))) continue;
        this._tri(x0 - uz * h, z0 + ux * h, x1 - uz * h, z1 + ux * h, x1 + uz * h, z1 - ux * h);
        this._tri(x0 - uz * h, z0 + ux * h, x1 + uz * h, z1 - ux * h, x0 + uz * h, z0 - ux * h);
      }
    }
    return this;
  }

  /** An outline filled in, less its holes. */
  shape(ring, holes = []) {
    const all = [ring, ...holes].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2))) this._tri(all[a][0], all[a][1], all[b][0], all[b][1], all[c][0], all[c][1]);
    return this;
  }

  /** The geometry: flat, facing up, and mapped by where it is (one unit of the picture to `tile` metres). */
  geometry(tile = 1) {
    const n = this.at.length / 3;
    const g = new THREE.BufferGeometry();
    const normal = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      normal.set(UP, i * 3);
      uv[i * 2] = this.at[i * 3] / tile;
      uv[i * 2 + 1] = this.at[i * 3 + 2] / tile;
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }
}

const _c = new THREE.Color();

export class Massing {
  constructor() {
    this.at = [];
    this.normal = [];
    this.colour = [];
    this.lines = [];
  }

  _corner(x, y, z, nx, ny, nz, c) {
    this.at.push(x, y, z);
    this.normal.push(nx, ny, nz);
    this.colour.push(c.r, c.g, c.b);
  }

  /** Join two convex plans, one above the other. Each inclined face
   * has its own normal, from roof slopes to the facets of a spire. */
  loft(lower, upper, base, top, tone, { cap = false, soffit = false } = {}) {
    const color = _c.set(tone);
    const n = lower.length;
    const corner = ([x, z], y, normal) => this._corner(x, y, z, normal.x, normal.y, normal.z, color);
    const normal = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = lower[i], b = lower[j], c = upper[j], d = upper[i];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      normal.set(dz, (d[1] - a[1]) * dx / (top - base) - (d[0] - a[0]) * dz / (top - base), -dx).normalize();
      corner(a, base, normal); corner(c, top, normal); corner(b, base, normal);
      corner(a, base, normal); corner(d, top, normal); corner(c, top, normal);
      if (i === 0 || j === 0) continue;
      if (cap) for (const p of [upper[0], c, d]) corner(p, top, normal.set(0, 1, 0));
      if (soffit) for (const p of [lower[0], a, b]) corner(p, base, normal.set(0, -1, 0));
    }
  }

  /** Rectangular solids measured along a local edge, from back to front.
   * Bind to the edge once for a run of courses, piers or decking. */
  course(point) {
    return (a, b, lo, hi, depth, tint, back = 0) => {
      const ring = [point(a, back), point(a, depth), point(b, depth), point(b, back)];
      this.loft(ring, ring, lo, hi, tint, { cap: true, soffit: true });
    };
  }

  /** Project a counterclockwise outline in local (along wall, height)
   * coordinates. Close the back for freestanding work. The front and each
   * return have their own normals, including the underside of an arch. */
  relief(point, outline, back, front, tone, { paired = false, closed = false } = {}) {
    const color = _c.set(tone);
    const corner = (i, depth, normal) => {
      const [u, y] = outline[i], [x, z] = point(u, depth);
      this._corner(x, y, z, normal.x, normal.y, normal.z, color);
    };
    const [x, z] = point(0), [u, v] = point(1);
    const normal = new THREE.Vector3(v - z, 0, x - u);
    const rear = closed ? normal.clone().negate() : null;
    const face = (a, b, c) => {
      corner(a, front, normal); corner(c, front, normal); corner(b, front, normal);
      if (rear) {
        corner(a, back, rear); corner(b, back, rear); corner(c, back, rear);
      }
    };
    if (paired) {
      // Matching inner and outer curves are wound in opposite directions.
      // Join samples directly to avoid long slivers across a narrow band.
      for (let i = 0, j = outline.length - 1; i + 1 < j; i++, j--) {
        face(i, i + 1, j);
        face(i + 1, j - 1, j);
      }
    } else {
      for (const tri of THREE.ShapeUtils.triangulateShape(v2(outline), [])) face(...tri);
    }
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      const rise = outline[j][1] - outline[i][1];
      normal.set((u - x) * rise, outline[i][0] - outline[j][0], (v - z) * rise).normalize();
      corner(i, back, normal); corner(i, front, normal); corner(j, front, normal);
      corner(i, back, normal); corner(j, front, normal); corner(j, back, normal);
    }
  }

  /** A coloured rectangle on an outward-facing wall, in metres along
   * its edge. These share the massing buffer with the wall behind them. */
  panel(a, b, bottom, top, color, offset, upper = color) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const nx = dz / len, nz = -dx / len;
    const tone = _c.set(color);
    const high = upper === color ? tone : new THREE.Color(upper);
    const at = (p, y) => this._corner(p[0] + nx * offset, y, p[1] + nz * offset, nx, 0, nz, y === top ? high : tone);
    at(a, bottom); at(b, top); at(b, bottom);
    at(a, bottom); at(a, top); at(b, top);
  }

  /**
   * A footprint drawn up from `base` to `top`, in one tone (`roof`: the tone of its top, a little
   * paler unless it's said). `edges`: keep its outline for the lines; a corner counts when the wall
   * turns by more than `crease` there (so a round wall has a roof line but no stripes down it).
   */
  block(ring, { holes = [], base = 0, top, tone, roof = null, soffit = false, edges = true, crease = 0.3 }) {
    const wall = _c.set(tone).clone();
    const cap = roof ? _c.set(roof).clone() : wall.clone().lerp(_c.set('#ffffff'), 0.22);
    for (const loop of [ring, ...holes]) {
      const n = loop.length;
      for (let i = 0; i < n; i++) {
        const [ax, az] = loop[i];
        const [bx, bz] = loop[(i + 1) % n];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 1e-4) continue;
        // (Outlines go one way round and holes the other, so the same side is always the outside: plan.js.)
        const nx = (bz - az) / len;
        const nz = -(bx - ax) / len;
        this._corner(ax, base, az, nx, 0, nz, wall);
        this._corner(bx, top, bz, nx, 0, nz, wall);
        this._corner(bx, base, bz, nx, 0, nz, wall);
        this._corner(ax, base, az, nx, 0, nz, wall);
        this._corner(ax, top, az, nx, 0, nz, wall);
        this._corner(bx, top, bz, nx, 0, nz, wall);
        if (!edges) continue;
        this.lines.push(ax, top, az, bx, top, bz, ax, base, az, bx, base, bz);
        const [px, pz] = loop[(i + n - 1) % n];
        const before = Math.atan2(az - pz, ax - px);
        const after = Math.atan2(bz - az, bx - ax);
        if (Math.abs(Math.atan2(Math.sin(after - before), Math.cos(after - before))) > crease) this.lines.push(ax, base, az, ax, top, az);
      }
    }
    const all = [ring, ...holes].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2))) {
      const [p, q, r] = [all[a], all[b], all[c]];
      const up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0;
      for (const [x, z] of up ? [p, q, r] : [p, r, q]) this._corner(x, top, z, 0, 1, 0, cap);
      if (soffit) for (const [x, z] of up ? [p, r, q] : [p, q, r]) this._corner(x, base, z, 0, -1, 0, wall);
    }
    return this;
  }

  get empty() {
    return this.at.length === 0;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3));
    return g;
  }

  /** The outlines, for a LineSegments. */
  edges() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.lines, 3));
    return g;
  }
}

// Only the citywide batch needs paged construction. Keep the independent
// outline list available after the faces have been handed to CityChunks.
export class BlockMassing extends Massing {
  faces = new StaticColorTriangles();

  _corner(x, y, z, nx, ny, nz, color) {
    this.faces.add(x, y, z, nx, ny, nz, color);
  }

  get empty() {
    return !this.faces.count;
  }

  geometry() {
    return this.faces.finish();
  }
}

// All ground layers share one paint order. CityChunks
// tests their world bounds instead of the often city-wide mesh sphere.
export function paintGround(street, flat, material, name, tile = 1, y = 0) {
  if (flat.empty) return new THREE.Group();
  const mesh = new THREE.Mesh(flat.geometry(tile), material);
  mesh.name = name;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  // All ordered ground paint must follow the sky (-100) and finish
  // before contact shade (-1).
  mesh.renderOrder = -90 + (street._laid = (street._laid ?? 0) + 1);
  mesh.frustumCulled = false;
  return mesh;
}
