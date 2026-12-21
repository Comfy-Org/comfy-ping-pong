import * as THREE from 'three';
import { casting } from './Casting.js';
import { Flat } from '../geometry.js';
import { avenueKerb, walkMetal, FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Share the same bay stations between the pavement and the ironwork.
// Side borders occupy the outer eighths of the paving texture.
const bayCount = length => Math.round(length / 2.1);
const BORDER = 1 / 8;

export class AvenueSlabs extends Flat {
  constructor(runs) {
    super();
    this.uv = [];
    this.tones = [];
    // Both sides of a bend cut their last slab on the same bisector.
    // An unmatched end gets a transverse return into the corner paving.
    const matches = ([x, z], [u, v]) => Math.hypot(u - x, v - z) < 0.001;
    for (const { at, half, length, turn, endCut, kerbs } of runs) {
      const first = at(0, 0), last = at(length, 0);
      const prev = runs.find(r => matches(first, r.at(r.length, 0)));
      const next = runs.find(r => matches(last, r.at(0, 0)));
      const cutA = prev ? Math.tan((turn - prev.turn) / 2) : 0;
      // A pair of crossing ramps can also meet end to end.
      const cutB = endCut ?? (next ? Math.tan((turn - next.turn) / 2) : 0);
      const n = bayCount(length), step = length / n;
      const inner = half * (1 - 2 * BORDER);
      const point = (t, offset, u, v, tone = 1, y = 0) => {
        const cut = cutA * Math.max(0, 1 - t / step) + cutB * Math.max(0, 1 - (length - t) / step);
        const [x, z] = at(t + offset * cut, offset);
        return [x, y, z, u, v, tone];
      };
      // Continuous brick soldiers and stone edging on both sides.
      for (const side of [-1, 1]) {
        const a = side > 0 ? half : -inner, b = side > 0 ? inner : -half;
        const v = side > 0 ? 0 : 1 - BORDER;
        this.quad(point(0, a, 0, v), point(length, a, n, v),
          point(length, b, n, v + BORDER), point(0, b, 0, v + BORDER));
      }
      // Turn a soldier course across every fourth joint. Only the
      // inside field shortens, so the two long borders stay in bond.
      const band = (a, b) => this.quad(point(a, inner, 0, 0), point(b, inner, 0, BORDER),
        point(b, -inner, 1, BORDER), point(a, -inner, 1, 0));
      for (let i = 0; i < n; i++) {
        let start = i * step, end = (i + 1) * step;
        const joint = i > 0 && i % 4 === 0 && i < n - 1;
        if (joint && kerbs) {
          // Mark each fourth pour on the avenue with a pair of stone
          // keys. Leave the shorter ramp and corner panels uninterrupted.
          this.keyedJoint(point, start, inner);
          start += 0.36;
        } else if ((i === 0 && !prev) || joint) {
          band(start, start + 0.22);
          start += 0.22;
        }
        if (i === n - 1 && !next && endCut === undefined) {
          band(end - 0.22, end);
          end -= 0.22;
        }
        // The top stays at street level. A narrow bevel drops 6 mm to
        // the darker bottom of each saw cut, including at the corners.
        const tone = 0.94 + 0.055 * Math.cos(start * 1.51);
        const loop = (inset, uv, light, y) => {
          const a = start + inset, b = end - inset, r = inner - inset;
          const v = BORDER + uv;
          return [point(a, r, uv, v, light, y), point(b, r, 1 - uv, v, light, y),
            point(b, -r, 1 - uv, 1 - v, light, y), point(a, -r, uv, 1 - v, light, y)];
        };
        const seam = loop(0, 0, 0.42, -0.006);
        const face = loop(0.016, 0.007, tone, 0);
        this.quad(...face);
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          this.quad(seam[j], seam[k], face[k], face[j]);
        }
      }
    }
    for (const plate of brambletonPlates) this.threshold(...plate);
  }

  // A brick header framed by two narrow granite fillets and a square
  // end stone at each border. Sample the plain centre of the existing
  // map for the granite. Both the bevels and the inlays finish flush.
  keyedJoint(point, start, inner) {
    const x = start + 0.18, span = inner - 0.36;
    const stone = (t, d, light, y = 0) => point(x + t, d, 0.5 + t * 0.8, 0.5 + d * 0.29, light, y);
    this.quad(point(x - 0.11, span, 0, 0), point(x + 0.11, span, 0, BORDER),
      point(x + 0.11, -span, 0.55, BORDER), point(x - 0.11, -span, 0.55, 0));
    for (const side of [-1, 1]) {
      const t = side * 0.145;
      this.quad(stone(t - 0.035, span, 0.49), stone(t + 0.035, span, 0.75),
        stone(t + 0.035, -span, 0.75), stone(t - 0.035, -span, 0.49));
      const centre = side * (inner - 0.18);
      const square = (r, light, y) => [stone(-r, centre + r, light, y), stone(r, centre + r, light, y),
        stone(r, centre - r, light, y), stone(-r, centre - r, light, y)];
      const joint = square(0.18, 0.18, -0.006), rim = square(0.165, 0.76, 0);
      const inlay = [[-0.113, 0], [0, 0.113], [0.113, 0], [0, -0.113]];
      const seat = inlay.map(([u, v]) => stone(u, centre + v, 0.6));
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        this.quad(joint[j], joint[k], rim[k], rim[j]);
        this.quad(rim[j], rim[k], seat[k], seat[j]);
      }
      this.quad(...inlay.map(([u, v]) => stone(u, centre + v, 0.21)));
    }
  }

  // Fit the granite to the tactile plates in the paving mesh. The
  // slight depth bias of the building mesh would hide a millimetre
  // bevel at grazing angles. Use the existing trowelled field for stone.
  threshold(x, z, turn) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const vertex = (u, v, light, y = 0) =>
      [x + c * u + s * v, y, z - s * u + c * v, 0.5 + u * 0.29, 0.5 + v * 0.6, light];
    const surround = (w, d, cut, tone, y) => sill(w, d, cut).map(([u, v]) => vertex(u, v, tone, y));
    const edge = surround(1.38, 0.49, 0.13, 0.21, -0.005);
    const lip = surround(1.356, 0.466, 0.12, 0.94, 0);
    const seat = surround(1.055, 0.345, 0.03, 0.72, 0);
    const joint = surround(1.015, 0.305, 0.02, 0.14, -0.003);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      this.quad(edge[i], edge[j], lip[j], lip[i]);
      this.quad(lip[i], lip[j], seat[j], seat[i]);
      this.quad(seat[i], seat[j], joint[j], joint[i]);
    }
  }

  quad(a, b, c, d) {
    for (const [x, y, z, u, v, tone] of [a, c, b, a, d, c]) {
      this.at.push(x, y, z);
      this.uv.push(u, v);
      this.tones.push(tone, tone, tone);
    }
  }

  geometry() {
    const g = super.geometry();
    g.attributes.uv.array.set(this.uv);
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.tones, 3));
    g.computeVertexNormals();
    return g;
  }
}

const { slate, silver, precast, windows, tires } = FRONTAGE;

const top = (w, d, y) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, y, 0);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// Small unmarked valve boxes set into the curb-side margin of a slab.
// The dark seat shows through the joint around the removable lid.
function valveCover() {
  const parts = [];
  const ring = (a, b, y, color) => parts.push([
    new THREE.RingGeometry(a, b, 32).rotateX(-Math.PI / 2).translate(0, y, 0), color,
  ]);
  ring(0.155, 0.196, 0.002, tires);
  ring(0.166, 0.187, 0.004, windows[2]);
  ring(0.18, 0.185, 0.005, silver);
  parts.push([new THREE.CircleGeometry(0.156, 32).rotateX(-Math.PI / 2).translate(0, 0.004, 0), slate]);
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.03, width = 2 * Math.sqrt(0.14 ** 2 - z ** 2);
    parts.push([top(width, 0.012, 0.005).translate(0, 0, z), windows[0]]);
  }
  for (const side of [-1, 1]) {
    parts.push([top(0.022, 0.044, 0.006).translate(side * 0.112, 0, 0), tires]);
  }
  return casting(parts);
}

// Shallow ribbed drain in a recessed bed with four pin heads.
function inlet() {
  const parts = [[box(0.87, 0.014, 0.4, 0, 0.007, 0), tires]];
  for (const s of [-1, 1]) {
    parts.push([box(0.9, 0.033, 0.042, 0, 0.017, s * 0.192), slate]);
    parts.push([box(0.047, 0.033, 0.342, s * 0.425, 0.017, 0), slate]);
    for (const t of [-1, 1]) parts.push([
      new THREE.CircleGeometry(0.012, 6).rotateX(-Math.PI / 2).translate(s * 0.42, 0.036, t * 0.19), silver,
    ]);
  }
  for (let i = -7; i <= 7; i++) parts.push([top(0.026, 0.35, 0.033).translate(i * 0.053, 0, 0), windows[0]]);
  return casting(parts);
}

function guard(radius) {
  const parts = [];
  const collar = (profile, color) => {
    parts.push([new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16), color]);
  };
  const ring = (a, b, h, color) => {
    parts.push([new THREE.RingGeometry(a, b, 24).rotateX(-Math.PI / 2).translate(0, h, 0), color]);
  };
  // Only the exposed top faces are needed on the flush grate. Use a
  // compact collar where there isn't room for the full radial pattern.
  // Mulch fills the opening around the flared trunk, including on
  // the smaller trees. A rounded iron lip catches the light above it.
  ring(0.075, 0.252, 0.007, FRONTAGE.bronze);
  ring(0.224, radius, 0.009, tires);
  collar([[0.245, 0.064], [0.226, 0.051], [0.226, 0.005]], windows[2]);
  ring(radius - 0.052, radius, 0.025, slate);
  if (radius > 0.5) {
    ring(0.47, 0.5, 0.023, windows[2]);
    ring(0.65, 0.677, 0.024, windows[0]);
    for (let i = 0; i < 32; i++) {
      parts.push([top(0.032, 0.37, 0.02).translate(0, 0, 0.49).rotateY(i * Math.PI / 16), windows[0]]);
    }
  }
  collar([[0.32, 0], [0.32, 0.064], [0.245, 0.064]], slate);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    parts.push([box(0.092, 0.092, 0.056, 0, 0.102, 0.28).rotateY(angle), windows[2]]);
    parts.push([box(0.04, 0.98, 0.039, 0, 0.54, 0.284).rotateY(angle), slate]);
    parts.push([box(0.054, 0.045, 0.054, 0, 1.044, 0.284).rotateY(angle), precast]);
  }
  for (const y of [0.26, 0.89]) {
    collar([[0.27, y], [0.313, y], [0.313, y + 0.075], [0.27, y + 0.075], [0.27, y]], slate);
  }
  collar([[0.317, 0.936], [0.317, 0.955]], precast);
  return casting(parts);
}

// Mapped crosswalk landings, west to east. Keep each plate level with
// the curb cut and square to the crossing at each corner.
const brambletonPlates = [
  [-358.91, -25.33, 0.49], [-347.19, -0.31, 0.39],
  [-215.68, -89.61, 0.01], [-212.31, -61.14, 0.33],
  [-198.71, -95.72, 0.24], [-192.36, -69.48, 0.24],
  [-117.05, -119.53, -0.08], [-119.27, -90.64, -0.08],
  [-89.14, -127.02, -0.08], [-91.26, -98, -0.08],
  [93.18, -173.49, 0.25], [99.88, -143.37, 0.14],
];

function tactilePlate() {
  const stud = new THREE.ConeGeometry(0.022, 0.008, 7, 1, true);
  const parts = [[box(2.04, 0.009, 0.62, 0, 0.0045, 0), FRONTAGE.bronze]];
  for (let i = -1; i <= 1; i++) {
    parts.push([top(0.667, 0.602, 0.011).translate(i * 0.677, 0, 0), FRONTAGE.awnings[3]]);
    for (let j = -4; j <= 4; j++) for (let k = 0; k < 8; k++) {
      const x = i * 0.677 + j * 0.071;
      parts.push([stud.clone().translate(x, 0.015, (k - 3.5) * 0.071), FRONTAGE.masonry[3]]);
    }
  }
  return casting(parts);
}

// Unit length, with the two long edges eased and a narrow joint between
// adjacent castings. Nothing projects onto the 2.4 m walking strip.
function kerb() {
  const section = [[-0.106, 0], [0.106, 0], [0.106, 0.054], [0.085, 0.075], [-0.085, 0.075], [-0.106, 0.054]];
  const profile = new THREE.Shape(section.map(([z, y]) => new THREE.Vector2(z, y)));
  return new THREE.ExtrudeGeometry(profile, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(-Math.PI / 2);
}

// Clipped corners shared by the sill and its contact shadow.
function sill(w, d, cut) {
  return [[-w + cut, -d], [w - cut, -d], [w, -d + cut], [w, d - cut],
    [w - cut, d], [-w + cut, d], [-w, d - cut], [-w, -d + cut]];
}

export function buildSidewalkDetails({ runs, wells, narrow }, crossings, shadows) {
  const group = new THREE.Group();
  group.name = 'Brambleton and Saint Pauls sidewalks';
  group.position.y = STREET;
  const stones = [], valves = [], drains = [...crossings.drains];
  const landings = [...brambletonPlates, ...crossings.plates];
  for (const { at, side, half, turn, kerbs, length } of runs) {
    const bays = bayCount(length), pitch = length / bays;
    // Keep covers off driveway cuts, detectable plates and cross bands.
    for (let j = 6; j < bays - 2; j += 16) {
      const t = (j + 0.5) * pitch;
      if (!kerbs.some(([a, b]) => t > a + 2 && t < b - 2)) continue;
      const [x, z] = at(t, side * (half * (1 - 2 * BORDER) - 0.23));
      valves.push([x, z, turn]);
      // Put the shadow below the iron rim even at grazing angles.
      shadows.disc(x, STREET, z, 0.19, 0.047, 0.48, 24, 0.001);
    }
    for (const [a, b] of kerbs) {
      const n = Math.max(1, Math.round((b - a) / 1.54)), step = (b - a) / n;
      const offset = side * (half + 0.12);
      for (let i = 0; i < n; i++) {
        stones.push([...at(a + (i + 0.5) * step, offset), turn, step - 0.019]);
      }
      const [x, z] = at((a + b) / 2, offset);
      shadows.pad(x, STREET, z, b - a, 0.21, turn, 0.18, 0.64);
      const count = Math.round((b - a) / 24);
      for (let j = 0; j < count; j++) {
        const t = a + (j + 0.5) * (b - a) / count;
        const [dx, dz] = at(t, offset + side * 0.35);
        drains.push([dx, dz, turn]);
      }
    }
  }
  for (const [x, z, turn] of drains) shadows.pad(x, STREET, z, 0.91, 0.43, turn, 0.15, 0.75);
  for (const [x, z, turn] of brambletonPlates) {
    shadows.patch(x, STREET, z, turn, [[sill(1.34, 0.45, 0.12), 0], [sill(1.38, 0.49, 0.13), 0.38],
      [sill(1.42, 0.53, 0.15), 0.13], [sill(1.51, 0.62, 0.2), 0]], 0.001);
  }
  for (const [x, z, turn] of crossings.plates) shadows.pad(x, STREET, z, 2.04, 0.62, turn, 0.07, 0.14);
  // Seat the grate on the pavement without tinting the exposed
  // spokes. A shorter gradient grounds the trunk inside the guard.
  for (const [sites, radius] of [[wells, 0.73], [narrow, 0.39]]) {
    for (const [x, z] of sites) {
      shadows.disc(x, STREET, z, radius - 0.02, 0.22, 0.6, 24, 0.004);
      shadows.disc(x, STREET, z, 0.17, 0.17, 0.64, 16, 0.012);
    }
  }
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  for (const [sites, geometry, material, name] of [
    [stones, kerb(), avenueKerb(), 'Jointed kerbs'],
    [valves, valveCover(), walkMetal(), 'Brambleton valve covers'],
    [drains, inlet(), walkMetal(), 'Gutter grates'],
    [wells, guard(0.73), walkMetal(), 'Tree grates and guards'],
    [narrow, guard(0.39), walkMetal(), 'Compact tree guards'],
    [landings, tactilePlate(), walkMetal(), 'Tactile crossing plates'],
  ]) {
    const mesh = new THREE.InstancedMesh(geometry, material, sites.length);
    sites.forEach(([x, z, turn, width = 1], i) => {
      matrix.makeRotationY(turn).scale(scale.set(width, 1, 1)).setPosition(x, 0, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
