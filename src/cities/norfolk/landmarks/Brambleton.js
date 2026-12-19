import * as THREE from 'three';
import { FRONTAGE, granite, satinMetal, granbyBrick } from '../materials.js';
import { edge, edgeFrame } from './Frontage.js';
import { Parts, brickPanel } from './parts.js';

const { brick, masonry, windows, recess, slate, lintel, cornice, roofs, sky, shop, lancet } = FRONTAGE;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Short frames in metres along each mapped wall. The same normal points
// out from the plan for the city mesh and the textured panels.
function wall(mass, a, b) {
  const { point, band, length: w } = edge(mass, a, b);
  const panel = (l, r, y, h, color, depth, high) => mass.panel(point(l), point(r), y, h, color, depth, high);
  const put = (parts, geometry, t, y, depth) => {
    const [x, z] = point(t, depth);
    parts.add(geometry, x, y, z, Math.atan2(b[1] - a[1], a[0] - b[0]));
  };
  return { point, band, panel, put, w };
}

function around(mass, loop, fn) {
  loop.forEach((p, i) => fn(wall(mass, p, loop[(i + 1) % loop.length]), i));
}

// Double doors and sidelights below a floating metal hood.
function entry({ band, panel, point }, x, span, mass) {
  const a = x - span / 2, b = x + span / 2;
  band(a, b, 0, 3.34, 0.13, recess);
  for (const s of [-1, 1]) {
    const t = x + s * 0.59;
    panel(t - 0.52, t + 0.52, 0.14, 2.57, windows[2], 0.16, shop);
    panel(t - s * 0.41 - 0.04, t - s * 0.41 + 0.04, 0.87, 1.46, lintel, 0.2);
    const side = x + s * (span / 4 + 0.56), half = span / 4 - 0.68;
    panel(side - half, side + half, 0.36, 2.57, recess, 0.16, sky);
  }
  panel(a + 0.12, b - 0.12, 2.67, 3.22, windows[1], 0.16, sky);
  if (mass) {
    const hood = (d) => [point(a - 0.65, d), point(b + 0.65, d), point(b + 0.65), point(a - 0.65)];
    mass.loft(hood(2.45), hood(0.18), 3.14, 4.22, slate, { cap: true, soffit: true });
    band(a - 0.65, b + 0.65, 2.98, 3.14, 2.45, recess, 2.31);
    return;
  }
  band(a - 0.35, b + 0.35, 3.26, 3.48, 2.28, slate);
  band(a - 0.38, b + 0.38, 3.48, 3.56, 2.31, lintel);
}

/** The Monticello hotel. Two angled room wings sit well back from the
 * ballroom roof. Only the pale central core reaches the mapped 47.8 m. */
function hotel(mass, { ring, top }) {
  const lobby = 9.4, shoulder = 13.1, eaves = top - 3.4;
  mass.block(ring, { top: lobby, tone: lintel, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { band, panel, w } = f;
    band(0, w, lobby - 0.36, lobby + 0.16, 0.27, cornice, -0.26);
    band(0, w, lobby - 0.52, lobby - 0.36, 0.19, slate);
    if (i === 9 || i === 10 || i === 14 || i === 6) {
      const n = Math.round(w / 1.95);
      band(0, w, 0.27, lobby - 0.36, 0.045, recess);
      for (let j = 0; j < n; j++) {
        const a = j * w / n, b = (j + 1) * w / n;
        panel(a + 0.05, b - 0.05, 0.36, 3.55, windows[j % 3], 0.07, j % 3 ? sky : shop);
        panel(a + 0.05, b - 0.05, 3.55, 4.78, cornice, 0.08);
        panel(a + 0.05, b - 0.05, 4.78, lobby - 0.45, recess, 0.07, sky);
        panel(a + 0.05, b - 0.05, 2.68, 2.78, recess, 0.1);
        panel(a + 0.05, b - 0.05, 4.64, 4.78, slate, 0.1);
        band(a, a + 0.09, 0.32, lobby - 0.36, 0.19, slate);
      }
      if (i === 14 || i === 6) entry(f, w / 2, 6.6);
      else {
        for (const s of [-1, 1]) {
          const t = w / 2 + s * 0.98;
          panel(t - 0.92, t + 0.92, 0.06, 2.62, recess, 0.2, windows[1]);
          panel(t - s * 0.76 - 0.04, t - s * 0.76 + 0.04, 0.87, 1.42, shop, 0.22);
        }
        band(w / 2 - 2, w / 2 + 2, 2.64, 2.78, 0.26, slate);
      }
    } else {
      band(0, w, 0, 0.55, 0.11, cornice);
      band(0, w, 4.12, 4.25, 0.1, cornice);
      const joints = Math.round(w / 3);
      for (let j = 1; j < joints; j++) {
        const t = j * w / joints;
        panel(t - 0.02, t + 0.02, 4.25, lobby - 0.52, cornice, 0.05);
      }
      if (w > 12) entry(f, w / 2, 5.6, mass);
    }
  });

  // Six corners of the upper floor plates, inside the shoulders of the
  // irregular site. The two long south elevations meet behind the core.
  const wings = [[-70, -274], [-45, -270], [-20, -287], [-8, -271], [-36, -250], [-73, -256]];
  const skirt = wings.map((p) => mix([-40, -263], p, 1.057));
  mass.block(skirt, { base: lobby, top: shoulder, tone: recess, roof: roofs[1] });
  mass.block(wings, { base: shoulder, top: eaves, tone: slate, roof: roofs[0] });
  around(mass, skirt, ({ w, panel, band }) => {
    const n = Math.round(w / 1.4);
    for (let i = 0; i < n; i++) panel(i * w / n + 0.08, (i + 1) * w / n, lobby + 0.22, shoulder - 0.26,
      i % 4 === 1 ? windows[2] : cornice, 0.07, i % 4 === 1 ? sky : lintel);
    band(0, w, shoulder - 0.28, shoulder, 0.24, slate);
  });
  around(mass, wings, ({ w, panel, band }) => {
    const n = Math.round(w / 3.72), pitch = w / n;
    const dy = (eaves - shoulder) / 10;
    // Each room has a narrow opening light in a three-part bronze frame.
    for (let j = 0; j < n; j++) {
      const x = j * pitch;
      for (let p = 0; p < 3; p++) {
        const l = x + pitch * p / 3, r = l + pitch / 3;
        band(l, l + 0.09, shoulder, eaves, 0.23, recess);
        for (let k = 0; k < 10; k++) {
          const y = shoulder + k * dy;
          const blind = (k + 7 * j + 3 * p) % 5;
          panel(l + 0.09, r, y + 0.06, y + 0.91, cornice, 0.075, lintel);
          panel(l + 0.09, r, y + 0.98, y + dy - 0.08, blind ? roofs[blind - 1] : windows[1], 0.08, blind ? lintel : sky);
          if (p === 1) panel(l + 0.09, r, y + 1, y + 1.62, recess, 0.12);
        }
      }
    }
    band(0, w, eaves - 0.12, eaves + 0.2, 0.24, recess, -0.28);
  });
  const core = [[-47, -258], [-30, -261], [-26, -247], [-36, -240], [-46, -242]];
  mass.block(core, { base: lobby, top, tone: lintel, roof: roofs[0] });
  around(mass, core, ({ w, band }) => {
    band(0, w, top - 0.27, top, 0.12, cornice);
    for (let k = 0; k < 10; k++) {
      const h = shoulder + k * (eaves - shoulder) / 10;
      band(0, w, h, h + 0.042, 0.035, cornice);
    }
  });
  mass.block([[-55, -271], [-32, -274], [-31, -264], [-54, -261]], { base: eaves, top: top - 1.42, tone: cornice, roof: roofs[1] });
}

// Streamlined station at Monticello. The long wing faces Brambleton.
// Ease the three short corner facets into a continuous curved window band.
function terminal(mass, ring, metal, dark, brickwork) {
  const curve = [];
  for (let j = 0; j <= 12; j++) {
    const t = j / 12;
    const a = mix(ring[5], ring[6], t), b = mix(ring[6], ring[7], t), c = mix(ring[7], ring[8], t);
    curve.push(mix(mix(a, b, t), mix(b, c, t), t));
  }
  const plan = [...ring.slice(0, 5), ...curve];
  const [a, b] = [mix(ring[4], ring[5], 0.56), mix(ring[8], ring[0], 0.16)];
  const corner = [a, ...curve, b];
  const buff = masonry[3], base = masonry[2];
  mass.block(plan, { top: 8.35, tone: buff, roof: roofs[1] });
  mass.block(corner, { base: 8.35, top: 10.15, tone: buff, roof: roofs[0] });
  around(mass, plan, ({ band, w, put }) => {
    put(brickwork, brickPanel(w, 8.35, buff), w / 2, 4.175, 0.02);
    band(0, w, 0, 0.93, 0.1, base);
    band(0, w, 8.24, 8.47, 0.11, cornice, -0.19);
    for (const h of [0.64, 0.84, 3.94, 4.14, 7.91]) band(0, w, h, h + 0.048, 0.124, h < 1 ? cornice : lintel);
  });
  around(mass, corner, ({ band, w, put }) => {
    put(brickwork, brickPanel(w, 1.8, buff), w / 2, 9.25, 0.02);
    band(0, w, 10.04, 10.31, 0.18, lintel, -0.2);
  });

  const ribbon = ({ w, band, panel }, bottom, top, panes) => {
    panel(0, w, bottom, top, lancet, 0.11, sky);
    band(0, w, bottom - 0.12, bottom, 0.17, lintel);
    band(0, w, top, top + 0.11, 0.17, lintel);
    for (let j = 0; j < panes; j++) {
      const x = j * w / panes;
      panel(x, x + 0.058, bottom, top, lintel, 0.15);
    }
    for (let k = 1; k < 3; k++) {
      const y = bottom + k * (top - bottom) / 3;
      panel(0, w, y, y + 0.046, cornice, 0.16);
    }
  };
  for (let i = 1; i < corner.length; i++) {
    const f = wall(mass, corner[i - 1], corner[i]);
    const n = Math.ceil(f.w / 1.35);
    ribbon(f, 1.07, 3.67, n);
    ribbon(f, 6.33, 7.46, n);
  }
  const front = wall(mass, ring[4], a);
  entry(front, front.w / 2, 8.9);
  front.put(dark, new THREE.CircleGeometry(1.03, 36), front.w / 2, 5.84, 0.07);
  front.put(metal, new THREE.TorusGeometry(1.04, 0.105, 6, 36), front.w / 2, 5.84, 0.13);
  front.band(front.w / 2 - 0.04, front.w / 2 + 0.04, 4.84, 6.84, 0.15, cornice);
  front.band(front.w / 2 - 1, front.w / 2 + 1, 5.8, 5.88, 0.15, cornice);

  const side = wall(mass, b, ring[0]);
  // The stepped vertical fin has an inset metal spine and a projecting cap.
  for (let k = 0; k < 3; k++) {
    side.band(0.24 * k, 1.48 - 0.24 * k, 3.7 + k * 0.04, 13.8 + k * 0.39, 1.55 - k * 0.22, k === 1 ? base : buff, -0.7);
  }
  side.band(0.58, 0.87, 4, 14.57, 1.59, slate, 0.18);
  side.band(0, 1.52, 14.57, 14.82, 1.63, cornice, -0.74);
  for (const f of [side, wall(mass, ring[0], ring[1]), wall(mass, ring[3], ring[4])]) {
    const n = Math.floor((f.w - 2) / 5.25), pitch = (f.w - 2) / n;
    for (let j = 0; j < n; j++) {
      const t = 1.47 + pitch * (j + 0.5);
      const span = pitch * 0.41;
      ribbon(wall(mass, f.point(t - span), f.point(t + span)), 1.07, 3.48, 4);
      f.panel(t - 1, t + 1, 5.24, 6.98, recess, 0.065, sky);
      f.band(t - 1.15, t + 1.15, 5.12, 5.24, 0.22, lintel);
      f.panel(t - 0.04, t + 0.04, 5.24, 6.98, buff, 0.1);
    }
    f.band(0, f.w, 3.74, 3.93, 0.38, base);
    f.band(0, f.w, 3.6, 3.74, 0.41, lintel);
  }
  // A low monitor and ventilator above the waiting room.
  const at = side.point;
  const rect = (l, r, near, far) => [at(l, near), at(r, near), at(r, far), at(l, far)];
  mass.block(rect(5, 30, -6, -13), { base: 8.35, top: 9.64, tone: windows[2] });
  mass.block(rect(4.6, 30.4, -5.6, -13.4), { base: 9.64, top: 9.9, tone: cornice, soffit: true });
  mass.block(rect(32, 35, -8, -10), { base: 8.35, top: 10.3, tone: base });
  const depot = wall(mass, ring[1], ring[2]);
  depot.band(0, depot.w, 4.24, 4.63, 2.9, slate);
  ribbon(depot, 0.98, 3.82, 38);
  ribbon(depot, 6.2, 7.24, 38);
}

// The former newspaper office has a tall ground storey, narrow paired
// lights and a shallow attic above the four occupied floors.
function pilot(mass, { ring, top }) {
  mass.block(ring, { top, tone: cornice, roof: roofs[0] });
  around(mass, ring, (f, i) => {
    const { band, panel, w } = f;
    if (w < 4) return;
    const main = i >= 9 && i <= 11;
    const n = Math.max(1, Math.round(w / (main ? 4.7 : 6.3)));
    const pitch = w / n;
    band(0, w, 0, 0.64, 0.14, roofs[1]);
    band(0, w, 4.13, 4.46, 0.32, lintel);
    band(0, w, top - 0.78, top - 0.58, 0.27, roofs[1]);
    band(0, w, top - 0.58, top - 0.34, 0.38, lintel);
    band(0, w, top - 0.34, top + 0.52, 0.17, cornice, -0.32);
    band(0, w, top + 0.52, top + 0.68, 0.31, lintel, -0.36);
    for (let j = 0; j < n; j++) {
      const x = pitch * (j + 0.5);
      const portal = i === 10 && j === Math.floor(n / 2);
      if (portal) {
        entry(f, x, pitch - 0.6);
        band(x - pitch / 2, x + pitch / 2, top + 0.68, top + 1.45, 0.35, lintel, -0.35);
      }
      if (main) {
        band(j * pitch, j * pitch + 0.36, 0.64, top - 0.78, 0.19, lintel);
        band(x - 0.15, x + 0.15, 4.5, top - 0.8, 0.15, cornice);
      }
      for (let k = 0; k < 4; k++) {
        if (portal && !k) continue;
        const y = k ? 5.07 + 3.31 * (k - 1) : 0.86;
        const h = y + (k ? 2.14 : 2.94);
        for (const s of [-1, 1]) {
          const t = x + s * pitch * 0.18, half = pitch * (main ? 0.126 : 0.149);
          panel(t - half, t + half, y, h, recess, 0.06, windows[(j + k) % 4]);
          panel(t - half, t + half, h - 0.73, h - 0.66, cornice, 0.09);
          if (main) band(t - half - 0.1, t + half + 0.1, y - 0.13, y, 0.21, lintel);
        }
      }
    }
  });
}

// Long, shallow residential rows east of St. Paul's. Follow each mapped
// rectangle's long axis, including where the rows turn end-on to the road.
function housing(mass, { ring, top, id }, brickwork) {
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const loop = len(ring[0], ring[1]) > len(ring[1], ring[2]) ? ring : [...ring.slice(1), ring[0]];
  const [a, b, c, d] = loop;
  const eaves = 5.93, ridge = Math.max(top, 8.14);
  const tone = brick[id % brick.length];
  mass.block(loop, { top: eaves, tone, edges: false });
  // Hip each end and give the roof a shadow line below the fascia.
  const left = mix(a, d, 0.5), right = mix(b, c, 0.5);
  const corners = loop.map((p, i) => mix(i === 0 || i === 3 ? left : right, p, 1.09));
  const high = [mix(a, d, 0.493), mix(b, c, 0.493), mix(c, b, 0.493), mix(d, a, 0.493)];
  const hip = 3.9 / len(a, b);
  const opposite = [high[1], high[0], high[3], high[2]];
  const peak = high.map((p, i) => mix(p, opposite[i], hip));
  mass.loft(corners, peak, eaves, ridge, id % 2 ? slate : roofs[1], { cap: true, soffit: true });
  around(mass, loop, ({ w, put, panel, band }, i) => {
    put(brickwork, brickPanel(w, eaves, tone), w / 2, eaves / 2, 0.02);
    band(0, w, eaves - 0.21, eaves, i % 2 ? 0.12 : 0.45, lintel);
    band(0, w, 0, 0.42, 0.1, cornice);
    const n = Math.round(w / 3.35), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      for (const y of [0.86, 3.78]) {
        if (y < 1 && !(i % 2) && j % 4 === 1) {
          band(x - 0.71, x + 0.71, 0, 2.43, 0.13, lintel);
          panel(x - 0.57, x + 0.57, 0, 2.31, id % 2 ? lancet : slate, 0.17);
          band(x - 0.99, x + 0.99, 2.6, 2.82, 1.08, slate);
          continue;
        }
        panel(x - 0.79, x + 0.79, y, y + 1.54, lintel, 0.06);
        panel(x - 0.69, x + 0.69, y + 0.1, y + 1.44, recess, 0.095, sky);
        panel(x - 0.7, x + 0.7, y + 0.78, y + 0.86, lintel, 0.12);
        band(x - 0.86, x + 0.86, y - 0.1, y, 0.19, lintel);
      }
    }
  });
}

const rows = new Set([407247021, 407247034, 407247099, 407247036, 407246978, 407247067,
  407247103, 407247050, 407247019, 407247032, 407246934, 407247183, 407247120, 407247076]);

/** Flat paving keeps the entire hotel court and residential paths open. */
export function brambletonGround(plan, grass, walks) {
  grass.shape([[-51, -227], [-19, -237], [4, -191], [-49, -178]]);
  // Keep a walkable green in the outline of the pool court. The two
  // flanking paths link the parking aisles to the ballroom doors.
  const court = [[-51, -232], [-17, -240], [1, -197], [-44, -186]];
  const green = [[-42, -215], [-32, -218], [-21, -220], [-8, -201], [-37, -194]];
  walks.shape(court, [green]);
  const west = [[-69, -148], [-63, -181], [-59, -206], [-57.7, -231.4]];
  const east = [[32, -173], [17, -192], [2, -213], [-11.8, -242.7]];
  for (const path of [west, east]) walks.ribbon(path, 1.95, false);
  walks.ribbon([west[2], [-45, -209]], 2.1, false);
  walks.ribbon([east[2], [-10, -210]], 2.1, false);
  walks.ribbon([west[3], [-34, -225], east[3]], 3.2, false);

  for (const b of plan.buildings) {
    if (!rows.has(b.id)) continue;
    for (let i = 0; i < b.ring.length; i++) {
      const a = b.ring[i], c = b.ring[(i + 1) % b.ring.length];
      const { length: w, point } = edgeFrame(a, c);
      if (w < 20) {
        grass.shape([point(0), point(w), point(w, 4), point(0, 4)]);
        continue;
      }
      grass.shape([point(0), point(w), point(w, 5), point(0, 5)]);
      walks.ribbon([point(0, 4.6), point(w, 4.6)], 1.35);
      const n = Math.round(w / 3.35);
      for (let j = 1; j < n; j += 4) {
        const t = (j + 0.5) * w / n;
        walks.ribbon([point(t), point(t, 4.6)], 1.4, false);
      }
    }
  }
}

export class Brambleton {
  metal = new Parts();
  dark = new Parts();
  brickwork = new Parts();

  constructor(mass) {
    this.mass = mass;
  }

  add(b) {
    if (b.id === 407402442) hotel(this.mass, b);
    else if (b.id === 407402449) terminal(this.mass, b.ring, this.metal, this.dark, this.brickwork);
    else if (b.id === 407403104) pilot(this.mass, b);
    else if (rows.has(b.id) && b.ring.length === 4) housing(this.mass, b, this.brickwork);
    else return false;
    return true;
  }

  build(y) {
    const group = new THREE.Group();
    group.name = 'Brambleton Avenue';
    group.position.y = y;
    group.add(this.metal.mesh(satinMetal(), 'Terminal oculus rim'), this.dark.mesh(granite(), 'Terminal oculus'),
      this.brickwork.mesh(granbyBrick(), 'Terminal and residential masonry'));
    return group;
  }
}
