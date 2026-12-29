import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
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

/**
 * How finely a part is cut up so that it can bend with the body: the longest piece of a box that
 * runs across the car, and the longest edge in a flat panel. Finer for the model seen close to
 * than for the two seen from further off (`atLevel`).
 */
const CUTS = [{ box: 0.14, least: 4, panel: 0.1 }, { box: 0.24, least: 3, panel: 0.18 }, { box: 0.45, least: 2, panel: 0.36 }];
let cut = CUTS[0];

/** Build something at a level of detail (0 near, 1 middle, 2 far): parts made meanwhile are cut to suit it. */
export function atLevel(level, build) {
  const before = cut;
  cut = CUTS[level] ?? CUTS[0];
  try {
    return build();
  } finally {
    cut = before;
  }
}

/** A box with every vertex painted one colour (for the vertex-coloured trim and lights). */
export function cbox(w, h, d, x, y, z, color, rx = 0) {
  // A part that runs across the car is cut into short lengths, so it bends with the bumper's sweep.
  const geo = new THREE.BoxGeometry(w, h, d, w > 0.4 ? Math.max(cut.least, Math.ceil(w / cut.box)) : 1);
  if (rx) geo.rotateX(rx);
  geo.translate(x, y, z);
  return tint(geo, color);
}

/**
 * A plain box in one colour, six faces and no more: for what is inside the body or under it and
 * needn't bend with the skin.
 */
export function block(w, h, d, x, y, z, color, rx = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (rx) geo.rotateX(rx);
  geo.translate(x, y, z);
  return tint(geo, color);
}

/**
 * Flat faces, each through its [x, y, z] corners in order: four of them, or any number from three up round an outline
 * that has no hollow in it. A face is seen from the side its corners run anticlockwise on.
 */
export function quads(list) {
  const geo = new THREE.BufferGeometry();
  const fan = ([a, ...rest]) => rest.slice(1).flatMap((c, i) => [...a, ...rest[i], ...c]);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(fan), 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * A plain box (`block`) with a hole in one of its faces: for a part that has another set into that face, a display's
 * surround or the bumper a plate stands on. The other part's sides have to pass through the face at the hole's edges.
 * Then nothing of this one lies behind the other's face, and from a distance, where the depth buffer cannot tell two
 * faces a centimetre or two apart, it cannot come through it.
 *
 * `face` is the way the holed face looks ('+x', '-x', '+y', '-y', '+z' or '-z'), and `hole` is the hole's reach along
 * each of the other two ways: { x: [from, to], y: [from, to] } in a face that looks along z. The face is made of four pieces, each
 * from two of the box's corners to two of the hole's, so no corner of one lies part-way along another's edge or along
 * an edge of the box.
 *
 * Where the hole reaches an edge of the face there is no piece, and what is left is a frame that is open on that side:
 * a top and two legs. The box's side along that edge is then the foot of each leg, and no more: the gap between them is
 * the other part's to close. (The back takes a corner of each foot into its own edge, and is in pieces round its middle.)
 */
export function holed(w, h, d, x, y, z, color, face, hole) {
  const mid = [x, y, z], half = [w / 2, h / 2, d / 2], along = 'xyz'.indexOf(face[1]), out = face[0] === '-' ? -1 : 1;
  const others = (way) => [0, 1, 2].filter((other) => other !== way);
  const round = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  // A flat piece of the box at one `end` of a `way`: its corners, each at a place `at` in the other two ways, anticlockwise
  // from outside. With no places, the box's whole face there; and `within` keeps it to part of the box's reach each way.
  const side = (way, end, at, within = {}) => {
    const [a, b] = others(way), reach = (axis) => within[axis] ?? [mid[axis] - half[axis], mid[axis] + half[axis]];
    at ??= round.map(([p, q]) => [reach(a)[p < 0 ? 0 : 1], reach(b)[q < 0 ? 0 : 1]]);
    const corners = at.map(([p, q]) => { const corner = []; corner[way] = mid[way] + end * half[way]; corner[a] = p; corner[b] = q; return corner; });
    // (Round the face one way when it looks along x or z, and the other when along y; and the other way about at the far end.)
    return (way === 1 ? -end : end) > 0 ? corners : corners.reverse();
  };
  const [u, v] = others(along);
  const outer = round.map(([p, q]) => [mid[u] + p * half[u], mid[v] + q * half[v]]);
  // The hole's reach each way. It reaches an edge of the face when it leaves nothing between, and then it ends on that
  // edge: edge 0 is the face's foot in v, 1 its far end in u, 2 its head and 3 its near end.
  const reach = [u, v].map((axis) => [...hole['xyz'[axis]]].sort((p, q) => p - q));
  const open = [reach[1][0] - outer[0][1], outer[1][0] - reach[0][1], outer[2][1] - reach[1][1], reach[0][0] - outer[0][0]].map((left) => left < 1e-6);
  const [u0, u1] = [open[3] ? outer[0][0] : reach[0][0], open[1] ? outer[1][0] : reach[0][1]], [v0, v1] = [open[0] ? outer[0][1] : reach[1][0], open[2] ? outer[2][1] : reach[1][1]];
  const inner = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  // Round the face, an edge at a time: the piece of the face along it and the box's side there; or, where the hole reaches
  // the edge, a foot from each end of the edge to the hole's corner on it. `rim` is the back's outline, the feet's corners in it.
  const faces = [], rim = [];
  for (let e = 0; e < 4; e++) {
    const [from, to] = [outer[e], outer[(e + 1) % 4]], [way, end] = [[v, -1], [u, 1], [v, 1], [u, -1]][e], i = e % 2;
    rim.push(from);
    if (!open[e]) {
      faces.push(side(along, out, [from, to, inner[(e + 1) % 4], inner[e]]), side(way, end));
      continue;
    }
    for (const [corner, hold] of [[from, inner[e]], [to, inner[(e + 1) % 4]]]) {
      if (Math.abs(corner[i] - hold[i]) < 1e-6) continue;
      faces.push(side(way, end, undefined, { [[u, v][i]]: [Math.min(corner[i], hold[i]), Math.max(corner[i], hold[i])] }));
      rim.push(hold);
    }
  }
  // The back: whole, or in a piece from its middle to each length of its outline.
  if (rim.length === 4) faces.push(side(along, -out));
  else rim.forEach((place, n) => faces.push(side(along, -out, [[mid[u], mid[v]], place, rim[(n + 1) % rim.length]])));
  return tint(quads(faces), color);
}

/** A [z, y] outline carried straight across the car, `w` wide about `x`, closed at both ends: a dashboard, an undertray. */
export function prism(pts, w, x = 0) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false, steps: 1 });
  geo.rotateY(-Math.PI / 2).translate(x + w / 2, 0, 0);
  geo.deleteAttribute('uv');
  return geo;
}

/**
 * A cushion `w` wide, `h` tall and `d` thick, standing on y = 0 about x = z = 0, with its top
 * corners rounded off (`taper` narrows the top). Its normals lean out from its middle, so a
 * couple of dozen flat triangles shade like something stuffed.
 */
export function pad(w, h, d, { taper = 1, round = 0.3, soft = 0.9 } = {}) {
  const c = Math.min(w, h) * round, top = w / 2 * taper;
  const outline = [[-w / 2, 0], [w / 2, 0], [top, h - c], [top - c * 0.3, h - c * 0.3], [top - c, h], [-top + c, h], [-top + c * 0.3, h - c * 0.3], [-top, h - c]];
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false, steps: 1 });
  geo.translate(0, 0, -d / 2);
  geo.deleteAttribute('uv');
  const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i) / (w / 2), (p.getY(i) - h / 2) / (h / 2), p.getZ(i) / (d / 2)).normalize().multiplyScalar(soft);
    v.set(v.x + n.getX(i), v.y + n.getY(i), v.z + n.getZ(i)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

/** A straight bar from a to b ([x, y, z]), `w` wide and `t` thick, with its thickness along `up` as nearly as can be. */
export function bar(a, b, w, t, color, up = [0, 1, 0]) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const along = to.clone().sub(from), length = along.length();
  along.normalize();
  const lift = new THREE.Vector3(...up);
  const y = lift.addScaledVector(along, -along.dot(lift)).normalize();
  const x = new THREE.Vector3().crossVectors(y, along);
  const geo = new THREE.BoxGeometry(w, t, length);
  geo.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, along).setPosition(from.add(to).multiplyScalar(0.5)));
  return tint(geo, color);
}

/**
 * A flat sheet facing down, in strips across the car so that it bends with the bumper's sweep: what
 * closes the body's underside behind a bumper. (Nothing looks down on it, so it has no upper face.)
 */
export function undertray(w, d, y, z, color, strips = 8) {
  const geo = new THREE.PlaneGeometry(w, d, strips, 1).rotateX(Math.PI / 2).translate(0, y, z);
  geo.deleteAttribute('uv');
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

/**
 * The walls of an opening: joins a [z, y] outline in the plane x = x0 to the same outline at x1,
 * facing into the opening. A pane set back from x0 to x1 sits at the bottom of it.
 */
export function reveal(pts, x0, x1) {
  const n = pts.length;
  let cz = 0, cy = 0;
  for (const [z, y] of pts) { cz += z / n; cy += y / n; }
  const v = [];
  for (let i = 0; i < n; i++) {
    const [az, ay] = pts[i], [bz, by] = pts[(i + 1) % n];
    // Wind each wall so that it faces the middle of the opening, whichever way the outline runs.
    const inward = (ay - by) * (cz - az) + (bz - az) * (cy - ay) > 0;
    const quad = [[x0, ay, az], [x0, by, bz], [x1, by, bz], [x1, ay, az]];
    const facesIn = (x1 - x0) > 0 === inward;
    const order = facesIn ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of order) v.push(...quad[k]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}

const tessellators = new Map(CUTS.map((c) => [c, new TessellateModifier(c.panel, 6)]));

/**
 * A flat panel across the car in the plane z = z0, from an [x, y] outline (and any holes in it),
 * facing +z or −z. It's cut fine enough to bend round the corners with the bumper (Shell.js: deform).
 */
export function facePanel(outline, z0, facing = 1, holes = []) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const hole of holes) shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
  const geo = tessellators.get(cut).modify(new THREE.ShapeGeometry(shape));
  geo.deleteAttribute('uv');
  geo.translate(0, 0, z0);
  if (facing < 0) flip(geo);
  return geo;
}

/** A round bar through [x, y, z] points: a moulding, a rail, a rolled edge. */
export function tubeAlong(points, radius, radial = 6, closed = false) {
  const path = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed, 'centripetal');
  return new THREE.TubeGeometry(path, points.length * 2, radius, radial, closed);
}

/** Cuts the sharp corners off a closed outline of [a, b] points, `cut` along each edge. */
export function soften(pts, cut) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const turn = ((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (la * lb || 1);
    if (turn < -0.9 || la < cut * 2.2 || lb < cut * 2.2) { out.push(p); continue; } // nearly straight, or no room
    out.push(lerp2(p, a, cut / la), lerp2(p, b, cut / lb));
  }
  return out;
}

/** A list that keeps nothing: where a level of detail sends the parts it leaves off. */
export const sink = () => ({ push() {} });

/**
 * The wall round an [x, y] outline, standing between z0 and z1. It faces out from the middle of
 * the outline (the side of a raised bezel) or in towards it (the side of a recess).
 */
export function rim(outline, z0, z1, outward = true, step = 0.07) {
  const n = outline.length;
  let cx = 0, cy = 0;
  for (const [x, y] of outline) { cx += x / n; cy += y / n; }
  const v = [];
  for (let i = 0; i < n; i++) {
    const a = outline[i], b = outline[(i + 1) % n];
    const pieces = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    // The quad's own normal is (b − a) × ẑ, times the sign of (z1 − z0).
    const nx = (b[1] - a[1]) * (z1 - z0), ny = -(b[0] - a[0]) * (z1 - z0);
    const out = nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) > 0;
    const order = out === outward ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (let j = 0; j < pieces; j++) {
      const p = lerp2(a, b, j / pieces), q = lerp2(a, b, (j + 1) / pieces);
      const quad = [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]];
      for (const k of order) v.push(...quad[k]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}
