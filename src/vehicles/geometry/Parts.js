import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The small tools every vehicle is cut with: profiles in [z, y] (z towards the nose, y up),
 * flat panels, tinted boxes, and the merge that turns a pile of parts into one mesh.
 */

/** Extrudes a [z, y] profile (any winding) across x, centred, `w` wide, with rounded edges. */
export function extrudeProfile(pts, w, bevel = 0.05) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const bt = Math.min(bevel, w / 4);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: w - 2 * bt,
    steps: 5,
    bevelEnabled: bevel > 0,
    bevelThickness: bt,
    bevelSize: bevel * 0.8,
    bevelOffset: -bevel * 0.8, // keep the outline where the profile says
    bevelSegments: 3,
    curveSegments: 6,
  });
  // Shape x → world z, extrusion → world x, centred on x = 0.
  geo.rotateY(-Math.PI / 2);
  geo.translate(w / 2 - bt, 0, 0);
  return geo;
}

/** Insets a convex [z, y] polygon by d (each edge moves inward, corners re-intersected). */
export function inset(pts, d) {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % n]];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sgn = area > 0 ? 1 : -1;
  const lines = pts.map((a, i) => {
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * sgn, ny = (dx / l) * sgn; // inward normal
    return { p: [a[0] + nx * d, a[1] + ny * d], v: [dx, dy] };
  });
  return lines.map((L1, i) => {
    const L0 = lines[(i - 1 + n) % n];
    const cr = L0.v[0] * L1.v[1] - L0.v[1] * L1.v[0];
    if (Math.abs(cr) < 1e-9) return L1.p;
    const t = ((L1.p[0] - L0.p[0]) * L1.v[1] - (L1.p[1] - L0.p[1]) * L1.v[0]) / cr;
    return [L0.p[0] + L0.v[0] * t, L0.p[1] + L0.v[1] * t];
  });
}

/** Keeps the part of a convex [z, y] polygon on the `keep` side (−1 below, +1 above) of z = z0. */
export function clipZ(pts, z0, keep) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ina = (a[0] - z0) * keep >= 0, inb = (b[0] - z0) * keep >= 0;
    if (ina) out.push(a);
    if (ina !== inb) {
      const t = (z0 - a[0]) / (b[0] - a[0]);
      out.push([z0, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** A flat side panel (a window) in the plane x = x0, from a [z, y] polygon, facing ±x. */
export function sidePanel(pts, x0, facing) {
  const tris = THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([z, y]) => [x0, y, z]), 3));
  geo.setIndex(tris.flat());
  geo.computeVertexNormals();
  if (Math.sign(geo.attributes.normal.getX(0)) !== facing) flip(geo);
  return geo;
}

/** A quad across the car between two [z, y] points, inset `ix` from each side of width w. */
export function crossQuad(a, b, w, ix, lift = 0.006) {
  const dz = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dz, dy);
  // Outward normal of the slope: forwards on the front half of the car, backwards on the rear.
  let nz = -dy / l, ny = dz / l;
  if (nz * (a[0] + b[0]) < 0) { nz = -nz; ny = -ny; }
  const x = w / 2 - ix;
  const o = [nz * lift, ny * lift];
  const v = [
    [-x, a[1] + o[1], a[0] + o[0]], [x, a[1] + o[1], a[0] + o[0]],
    [x, b[1] + o[1], b[0] + o[0]], [-x, b[1] + o[1], b[0] + o[0]],
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  if (n.getY(0) * ny + n.getZ(0) * nz < 0) flip(geo);
  return geo;
}

export function flip(geo) {
  const idx = geo.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const t = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, t);
    }
  } else {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, ...t);
    }
  }
  geo.computeVertexNormals();
}

/** A box with every vertex painted one colour (for the vertex-coloured trim and lights). */
export function cbox(w, h, d, x, y, z, color, rx = 0) {
  const geo = new THREE.BoxGeometry(w, h, d, w > 0.4 ? 4 : 1);
  if (rx) geo.rotateX(rx);
  geo.translate(x, y, z);
  return tint(geo, color);
}

export function tint(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

/** Merge, dropping attributes some parts lack (ShapeGeometry and BoxGeometry both have uv/normal). */
export function merge(list) {
  const keep = ['position', 'normal', 'color'];
  const clean = list.map((g) => {
    const gi = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(gi.attributes)) if (!keep.includes(name)) gi.deleteAttribute(name);
    if (!gi.attributes.normal) gi.computeVertexNormals();
    return gi;
  });
  const hasColor = clean.some((g) => g.attributes.color);
  if (!hasColor) for (const g of clean) g.deleteAttribute('color');
  const out = mergeGeometries(clean, false);
  out.computeBoundingSphere();
  return out;
}

// Lay narrow strips on the same curved surface as the windshield. Splitting
// across its crown keeps the wiper blades and heater wires against the glass.
export function glassStrip(point, from, to, thickness, lift, color) {
  const vertices = [], indices = [];
  for (let i = 0; i <= 6; i++) {
    const [u, v] = lerp2(from, to, i / 6);
    for (const offset of [-thickness / 2, thickness / 2]) {
      const [x, y, z] = point(u, v + offset);
      vertices.push(x, y + 0.003, z + lift);
    }
    if (i > 0) {
      const n = i * 2;
      indices.push(n - 2, n, n - 1, n, n + 1, n - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return tint(geometry, color);
}

/** Subdivides a polygon's edges so later bending (deform) has vertices to work with. */
export function densify(pts, step = 0.22) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    out.push(a);
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let j = 1; j < n; j++) out.push(lerp2(a, b, j / n));
  }
  return out;
}

export function lerp2(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
