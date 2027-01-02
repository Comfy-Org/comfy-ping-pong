import { Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, PlaneGeometry } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { indexStaticTriangles } from '../../shared/StaticTriangles.js';
import { Massing } from '../geometry.js';
import { FRONTAGE as tone, flagColors, parkingConcrete, walkMetal } from '../materials.js';
import { Parts } from '../landmarks/parts.js';
import { STREET } from '../landmarks/Podium.js';
import { tuft } from './MonticelloPlanters.js';

function rect(w, d, x = 0, z = 0) {
  return [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];
}

function slab(mass, ring, y, top, colour) {
  mass.loft(ring, ring, y, top, colour, { cap: true });
}

export function stopBase(m, footprint) {
  const shoulder = footprint(0.84, 0.098);
  m.loft(footprint(0.84, 0.105), shoulder, 0, 0.075, tone.cornice);
  m.loft(shoulder, footprint(0.8, 0.064), 0.075, 0.15, tone.precast, { cap: true });
}

// Two drainage gaps under the casting. The end feet bear directly
// below the pins, whose heads sit down inside the top face.
function stopCasting() {
  const m = new Massing();
  for (const x of [-0.63, 0, 0.63]) {
    const half = x ? 0.21 : 0.14;
    const inset = x - Math.sign(x) * 0.03;
    m.loft(rect(half, 0.105, x), rect(half + 0.03, 0.102, inset), 0, 0.035, tone.cornice);
  }
  const shoulder = rect(0.84, 0.098), crown = rect(0.8, 0.064);
  m.loft(rect(0.84, 0.102), shoulder, 0.035, 0.075, tone.cornice, { soffit: true });
  m.loft(shoulder, crown, 0.075, 0.14, tone.precast);
  const holes = [], sockets = new Massing(), reflectors = new Massing();
  for (const s of [-1, 1]) {
    const x = s * 0.59;
    const hex = r => Array.from({ length: 6 }, (_, i) => {
      const a = i * Math.PI / 3;
      return [x + r * Math.cos(a), r * Math.sin(a)];
    });
    holes.push(hex(0.041).reverse());
    sockets.panel([x - 0.045, 0], [x + 0.045, 0], -0.045, 0.045, tone.tires, 0);
    slab(m, hex(0.021), 0.14, 0.146, tone.roofs[1]);

    const u = s * 0.32;
    reflectors.panel([u - 0.132, 0], [u + 0.132, 0], 0.006, 0.067, tone.recess, 0.003);
    reflectors.panel([u - 0.12, 0], [u + 0.12, 0], 0.014, 0.059, tone.theatreBlock, 0.006);
  }
  m.block(crown, { holes, base: 0.14, top: 0.15, tone: tone.cornice, roof: tone.precast, edges: false });
  // Tip both lenses onto the driver-facing bevel, pivoting at the shoulder.
  const pitch = Math.atan2(crown[0][1] - shoulder[0][1], 0.14 - 0.075);
  return mergeGeometries([
    m.geometry(),
    sockets.geometry().rotateX(Math.PI / 2).translate(0, 0.14, 0),
    reflectors.geometry().rotateX(pitch).translate(0, 0.075, shoulder[0][1]),
  ]);
}

// Two lift-out grates per channel. The concrete slopes down to the
// steel edges from a narrow raised lip at the asphalt. Leave a seam
// between castings and keep the assembly within the original 14 mm.
function trenchCasting() {
  const m = new Massing();
  m.loft(rect(0.218, 0.504), rect(0.194, 0.498), 0, 0.007, tone.roofs[1], { cap: true });
  for (const s of [-1, 1]) {
    const shoulder = (inner, outer) => rect((outer - inner) / 2, 0.496, s * (outer + inner) / 2);
    const edge = shoulder(0.11, 0.19);
    m.loft(shoulder(0.11, 0.194), edge, 0.007, 0.011, tone.cornice);
    m.loft(edge, shoulder(0.176, 0.19), 0.011, 0.014, tone.precast, { cap: true });
    slab(m, rect(0.012, 0.49, s * 0.098), 0.007, 0.011, tone.windows[1]);
  }
  slab(m, rect(0.086, 0.49), 0.007, 0.008, tone.tires);
  for (const z of [-0.245, 0.245]) {
    for (let i = -4; i <= 4; i++) {
      const d = z + i * 0.054;
      const half = Math.abs(i) === 4 ? 0.024 : 0.012;
      m.loft(rect(0.086, half, 0, d), rect(0.086, half - 0.003, 0, d),
        0.008, 0.011, tone.slate, { cap: true });
    }
    for (const side of [-1, 1]) {
      slab(m, rect(0.012, 0.011, side * 0.051, z + side * 0.216), 0.011, 0.012, tone.silver);
    }
  }
  return m.geometry();
}

function courtRim(inset) {
  const w = 1.21 - inset, d = 2.34 - inset, r = 0.53 - inset * 0.56;
  return [[-w + r, -d], [w - r, -d], [w, -d + r], [w, d - r],
    [w - r, d], [-w + r, d], [-w, d - r], [-w, -d + r]];
}

// Market Street retains its closed, eight-piece surround.
const court = courtRim(0), courtBed = courtRim(0.22);
export const courtIsland = {
  rim: court,
  kerbs: court.map((a, i) => {
    const j = (i + 1) % court.length;
    return [a, court[j], courtBed[j], courtBed[i]];
  }),
};

// One side runs from grate to grate. Sweep the shoulders back to the
// straight kerb inside the bay, keeping the mouths wider than the throats.
const mouth = 0.35, throat = 0.26, tangent = 1.31, bend = 6;
function islandSide(width, depth, opening) {
  const arc = Array.from({ length: bend + 1 }, (_, i) => {
    const angle = i * Math.PI / (2 * bend);
    return [opening + (width - opening) * Math.sin(angle),
      -tangent - (depth - tangent) * Math.cos(angle)];
  });
  return [...arc, ...arc.slice().reverse().map(([x, z]) => [x, -z])];
}

const outside = islandSide(1.21, 2.34, mouth), inside = islandSide(0.99, 2.12, throat);
const opposite = points => points.map(([x, z]) => [-x, -z]);
const kerb = [...outside, ...inside.slice().reverse()];
export const plantedIsland = {
  rim: [...outside, ...opposite(outside)],
  kerbs: [kerb, opposite(kerb)],
};

// A shallow cast sill between the two kerb ends. The splayed wings
// rise away from the grate, leaving its bars just above the asphalt.
function islandInlet(m, side) {
  const front = outside[0][1], rear = inside[0][1];
  const at = (x, z) => [side * x, side * z];
  const mid = side * (front + rear) / 2;
  slab(m, rect(0.206, (rear - front) / 2, 0, mid), 0, 0.012, tone.tires);
  for (const s of [-1, 1]) {
    const wing = width => {
      const ring = [at(s * width, front), at(s * mouth, front),
        at(s * throat, rear), at(s * width, rear)];
      return s > 0 ? ring : ring.reverse();
    };
    m.loft(wing(0.199), wing(0.248), 0, 0.084, tone.cornice, { cap: true });
  }
  // Retain the mulch behind the slots. The chamfer turns back into
  // the bed, leaving the full width of the steel frame exposed.
  const lip = inset => [
    at(-throat + inset, rear + inset), at(throat - inset, rear + inset),
    at(throat - 0.045 - inset, rear + 0.086 - inset), at(-throat + 0.045 + inset, rear + 0.086 - inset),
  ];
  const foot = lip(0);
  m.loft(foot, foot, 0, 0.071, tone.roofs[1]);
  m.loft(foot, lip(0.013), 0.071, 0.084, tone.cornice, { cap: true });
  for (const s of [-1, 1]) {
    slab(m, rect(0.014, 0.108, s * 0.192, mid), 0.012, 0.031, tone.windows[1]);
    slab(m, rect(0.178, 0.013, 0, mid + s * 0.095), 0.012, 0.031, tone.slate);
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.049;
    m.loft(rect(0.013, 0.082, x, mid), rect(0.009, 0.082, x, mid),
      0.012, 0.03, tone.windows[1], { cap: true });
  }
}

// Match each row of mulch to the corresponding inner kerb chord so
// the soil meets the sweep right up to the retaining lip at the inlet.
function mulch() {
  const straight = 4, rows = straight + bend;
  const bed = new PlaneGeometry(2, 2, 10, 2 * rows).rotateX(-Math.PI / 2).toNonIndexed();
  const p = bed.attributes.position, rgb = [];
  const bark = new Color(tone.hotelGlass[0]);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i);
    const row = Math.round(Math.abs(v) * rows);
    const [width, depth] = inside[Math.min(bend, rows - row)];
    const x = u * width, z = row < straight ? v * rows * tangent / straight : -Math.sign(v) * depth;
    const grain = Math.sin(x * 74 + z * 37) * Math.cos(z * 51 - x * 17);
    const lip = Math.max(Math.abs(u), Math.abs(v)) ** 9;
    const bush = Math.hypot(Math.abs(x) - 0.34, Math.abs(z) - 1.17) / 0.76;
    const stem = Math.hypot(x, z) / 0.62;
    const light = (0.95 + 0.21 * grain - 0.45 * lip) * Math.min(1, 0.32 + Math.min(bush, stem));
    rgb.push(bark.r * light, bark.g * light, bark.b * light);
    p.setXYZ(i, x, 0.063 - lip * 0.034 + grain * 0.012, z);
  }
  bed.computeVertexNormals();
  return bed.setAttribute('color', new Float32BufferAttribute(rgb, 3));
}

// The bevel follows each curved casting continuously. Tool the joints
// only at the inlet, the tangents and the middle of each straight run.
function islandCap() {
  const m = new Massing();
  const mix = (a, b, t) => a.map((v, k) => v + t * (b[k] - v));
  const joint = i => i === 0 || i === bend || i === bend + 1 || i === outside.length - 1;
  for (let i = 0; i < outside.length - 1; i++) {
    const a = outside[i], b = outside[i + 1], c = inside[i + 1], d = inside[i];
    const count = i === bend ? 2 : 1;
    const gap = 0.012 * count / Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k < count; k++) {
      const point = (u, v) => mix(mix(a, b, (k + u) / count), mix(d, c, (k + u) / count), v);
      const cut = (lo, hi, inset) => [point(lo, inset), point(hi, inset),
        point(hi, 1 - inset), point(lo, 1 - inset)];
      const base = cut(0, 1, 0), top = cut(joint(i) ? gap : 0, joint(i + 1) ? 1 - gap : 1, 0.075);
      const color = k ? tone.roofs[2] : tone.precast;
      m.loft(base, top, 0.128, 0.16, color, { cap: true });
      m.loft(opposite(base), opposite(top), 0.128, 0.16, color, { cap: true });
    }
  }
  // Cluster the folded blades around the two noses and the sides of
  // the post. The tree islands share this same open centre.
  const plants = new Parts().add(mulch());
  for (const side of [-1, 1]) {
    islandInlet(m, side);
    tuft(plants, side * 0.59, 0.036, -side * 0.28, 0.34, side * 1.8);
    tuft(plants, side * 0.65, 0.036, side * 0.24, 0.29, side * 3.7, flagColors[4]);
    tuft(plants, -0.29, 0.036, side * 1.81, 0.27, side * 5.2, flagColors[2]);
    tuft(plants, 0.21, 0.036, side * 1.84, 0.25, side * 0.38);
  }
  // The curb and planting share the same instance list and draw.
  for (const g of plants.list) g.deleteAttribute('uv');
  return indexStaticTriangles(mergeGeometries([m.geometry(), ...plants.list]), { wide: true });
}

const headOffset = 0.97;
const visor = x => housing(x, 0.39, 0.25, 0.071);

// The clipped outer corners keep the visor and the lens tray inside
// the original head. Both the shadow caster and the trim use this plan.
function housing(x, w, d, cut) {
  return [
    [x - w + cut, -d], [x + w - cut, -d], [x + w, -d + cut], [x + w, d - cut],
    [x + w - cut, d], [x - w + cut, d], [x - w, d - cut], [x - w, -d + cut],
  ];
}

// Cast the shadow of the fork and tapered housings with the pole.
// The smaller fittings ride in the existing instanced metal batch.
export function lampCrown(mass, at) {
  const place = ring => ring.map(([x, z]) => at(x, z));
  const arm = place(rect(0.68, 0.058));
  mass.loft(arm, arm, 7.218, 7.326, tone.slate, { cap: true, soffit: true });
  for (const side of [-1, 1]) {
    const brace = (x, half) => place(rect(half, 0.041, side * x));
    mass.loft(brace(0.113, 0.049), brace(0.49, 0.069), 6.871, 7.218, tone.slate, { soffit: true });
    const head = side * headOffset, rim = place(visor(head));
    mass.loft(place(housing(head, 0.351, 0.213, 0.046)), rim, 7.174, 7.247, tone.recess, { soffit: true });
    mass.loft(rim, place(housing(head, 0.324, 0.194, 0.062)), 7.247, 7.39, tone.slate, { cap: true });
  }
}

function lampTrim() {
  const m = new Massing();
  slab(m, rect(0.238, 0.238), 0.68, 0.699, tone.tires);
  slab(m, rect(0.25, 0.25), 0.699, 0.731, tone.slate);
  m.loft(rect(0.168, 0.168), rect(0.122, 0.122), 0.731, 0.83, tone.recess, { cap: true });
  for (const y of [6.837, 7.189]) {
    const collar = rect(0.104, 0.104);
    m.loft(collar, collar, y, y + 0.158, tone.windows[2], { cap: true, soffit: true });
  }
  m.loft(rect(0.098, 0.098), rect(0.078, 0.078), 7.403, 7.458, tone.slate, { cap: true, soffit: true });
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const bolt = r => Array.from({ length: 6 }, (_, i) => {
        const a = i * Math.PI / 3;
        return [s * 0.203 + r * Math.cos(a), t * 0.203 + r * Math.sin(a)];
      });
      slab(m, bolt(0.038), 0.731, 0.74, tone.windows[1]);
      slab(m, bolt(0.027), 0.74, 0.768, tone.silver);
      slab(m, bolt(0.015), 0.768, 0.783, tone.slate);
    }
    slab(m, rect(0.075, 0.012, 0, s * 0.115), 1, 1.33, tone.tires);
    slab(m, rect(0.064, 0.009, 0, s * 0.125), 1.01, 1.32, tone.windows[1]);
    for (const y of [1.03, 1.29]) slab(m, rect(0.008, 0.004, 0, s * 0.136), y, y + 0.016, tone.silver);
    // A thin drip edge separates the sloped lid from the optical tray.
    const head = s * headOffset, lip = visor(head);
    m.loft(lip, lip, 7.247, 7.27, tone.windows[3], { cap: true });
    for (const u of [-0.23, -0.115, 0, 0.115, 0.23]) {
      m.loft(rect(0.03, 0.18, head + u), rect(0.018, 0.143, head + u),
        7.39, 7.452, tone.recess, { cap: true });
    }
    const bezel = housing(head, 0.335, 0.199, 0.043);
    m.loft(bezel, bezel, 7.146, 7.174, tone.tires, { soffit: true });
    // Split the banks along the centre spine. The broad silver bevels
    // catch the sky around each downward-facing diffuser.
    for (const u of [-0.21, 0, 0.21]) {
      for (const v of [-0.092, 0.092]) {
        const lens = rect(0.073, 0.06, head + u, v);
        m.loft(lens, rect(0.094, 0.081, head + u, v), 7.125, 7.146, tone.silver);
        m.loft(lens, lens, 7.116, 7.125, tone.lintel, { soffit: true });
      }
    }
  }
  return m.geometry();
}

// Share repeated corners on the rigid castings, including their normals
// and colours. The mixed island above keeps exact foliage seams.
const hardware = geometry => mergeVertices(geometry, 1e-7);

function batch(name, geometry, material, matrices) {
  const mesh = new InstancedMesh(geometry, material, matrices.length);
  mesh.name = name;
  mesh.receiveShadow = true;
  matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  return mesh;
}

export function lotFittings(stops, gates, beds, lamps, shadows, drains) {
  const group = new Group();
  const pose = ({ yaw, x, z }) => new Matrix4().makeRotationY(yaw).setPosition(x, STREET, z);
  const blocks = [], grates = drains.map(pose);
  for (const { at, side, yaw } of stops) {
    const [x, z] = at(0, 1.94 * side);
    blocks.push(new Matrix4().makeRotationY(side > 0 ? yaw : yaw + Math.PI).setPosition(x, STREET, z));
    shadows.pad(x, STREET, z, 1.7, 0.23, yaw, 0.23, 0.55);
  }
  for (const { at, half, yaw } of gates) {
    const count = Math.floor(half - 0.16);
    // Leave the centre paint exposed and stop at the surveyed clear
    // width on the narrower drives. Scale only across the entrance.
    const gap = 0.14, pitch = Math.min(1.01, (half - 0.32 - gap) / count);
    const pose = new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeScale(1, 1, pitch / 1.01));
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const [x, z] = at(1.63, side * (gap + (i + 0.5) * pitch));
        grates.push(pose.clone().setPosition(x, STREET, z));
      }
    }
  }
  if (blocks.length) {
    // Keep the finish consistent across a lot and both finishes in one draw.
    const mesh = batch('Reflector stops', hardware(stopCasting()), parkingConcrete(), blocks);
    const stone = new Color(tone.precast), paint = new Color(tone.studioPaint[2]);
    const yellow = new Color(paint.r / stone.r, paint.g / stone.g, paint.b / stone.b);
    const plain = new Color();
    stops.forEach(({ lot }, i) => mesh.setColorAt(i, lot % 5 === 1 ? yellow : plain));
    group.add(mesh);
  }
  if (grates.length) group.add(batch('Entrance channels', hardware(trenchCasting()), walkMetal(), grates));
  if (beds.length) group.add(batch('Island coping and sedges', islandCap(), parkingConcrete(), beds.map(pose)));
  if (lamps.length) group.add(batch('Lamp fittings', hardware(lampTrim()), walkMetal(), lamps.map(pose)));
  return group;
}
