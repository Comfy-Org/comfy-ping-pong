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
  const { hotelGlass, bronze } = FRONTAGE;
  const lobby = 9.4, shoulder = 13.1, eaves = top - 3.4;
  mass.block(ring, { top: lobby, tone: lintel, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { band, panel, w } = f;
    band(0, w, lobby - 0.36, lobby + 0.16, 0.38, cornice, -0.26);
    if (i >= 8 && i <= 12) {
      band(0, w, lobby + 0.16, lobby + 0.89, 0.08, bronze, -0.22);
      band(0, w, lobby + 0.89, lobby + 1.04, 0.24, lintel, -0.28);
    }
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
  // Bronze spandrel glass runs through at each slab. The deep fins mark
  // room divisions, with thinner mullions across the view from each room.
  const dy = (eaves - shoulder) / 10;
  around(mass, wings, ({ w, panel, band }, i) => {
    const n = Math.round(w / 3.72), pitch = w / n;
    for (let k = 0; k < 10; k++) {
      const y = shoulder + k * dy;
      panel(0, w, y, y + 0.88, bronze, 0.06, hotelGlass[0]);
      band(0, w, y + 0.78, y + 0.91, 0.23, bronze);
      for (let j = 0; j < n; j++) {
        const x = j * pitch;
        const room = (k * 17 + j * 13 + i * 3 + k * j) % 23;
        const head = room < 3 ? sky : hotelGlass[1 + room % 3];
        panel(x, x + pitch, y + 0.91, y + dy - 0.09, room < 3 ? windows[2] : bronze, 0.08, head);
        if (room % 5 === 0) panel(x + 0.08, x + pitch * 0.3, y + 0.94, y + dy - 0.12, hotelGlass[0], 0.11, cornice);
      }
    }
    for (let j = 0; j < n; j++) {
      const x = pitch * j;
      band(x, x + 0.14, shoulder, eaves, 0.32, bronze);
      for (const u of [0.3, 0.7]) panel(x + pitch * u, x + pitch * u + 0.075, shoulder, eaves, bronze, 0.14);
    }
    if (i === 2 || i === 5) {
      for (const x of [0, w - 0.82]) band(x, x + 0.82, shoulder, eaves, 0.4, lintel);
    }
    band(-0.28, w + 0.28, eaves - 0.23, eaves + 0.18, 0.45, bronze, -0.28);
    band(-0.37, w + 0.37, eaves + 0.18, eaves + 0.44, 0.56, cornice, -0.33);
  });

  const core = [[-47, -258], [-30, -261], [-26, -247], [-36, -240], [-46, -242]];
  mass.block(core, { base: lobby, top: top - 1.8, tone: lintel, roof: roofs[0] });
  around(mass, core, ({ w, band, panel }, i) => {
    if (!i) return;
    for (let k = 0; k < 11; k++) {
      const y = shoulder + k * dy;
      panel(0, w, y, y + 0.055, cornice, 0.045);
    }
    for (const x of [0.52, w - 0.82]) band(x, x + 0.3, lobby, top - 1.8, 0.16, lintel);
    if (i === 1 || i === 4) {
      const x = i === 1 ? w - 2.8 : 1.15;
      band(x, x + 1.65, lobby, eaves, 0.09, bronze);
      for (let k = 0; k < 10; k++) {
        const y = shoulder + k * dy;
        panel(x + 0.13, x + 1.52, y + 0.6, y + dy - 0.12, recess, 0.12, sky);
      }
    }
    band(0, w, top - 2.27, top - 1.8, 0.26, lintel, -0.15);
  });

  // Recessed plant screens behind the parapets, stepped down on the wings.
  function screen(loop, base, cap) {
    mass.block(loop, { base, top: cap, tone: slate, roof: roofs[1] });
    around(mass, loop, ({ w, band, panel }) => {
      for (let y = base + 0.15; y < cap - 0.3; y += 0.29) panel(0, w, y, y + 0.12, roofs[1], 0.05);
      band(-0.1, w + 0.1, cap - 0.28, cap, 0.18, lintel, -0.2);
    });
  }
  screen(core.map(p => mix([-37, -250], p, 0.87)), top - 1.8, top);
  screen([[-68, -265], [-49, -262], [-50, -255], [-69, -258]], eaves, top - 1.15);
  screen([[-32, -266], [-17, -277], [-12, -271], [-27, -260]], eaves, top - 0.85);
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

// Smaller loft opposite the corner shops. Run a raised daylight monitor
// down the centre, far enough back to see the parapet from the pavement.
function brambletonLoft(mass, { ring, top }) {
  mass.block(ring, { top, tone: masonry[1], roof: roofs[1] });
  around(mass, ring, (f, side) => {
    const { w, band, panel } = f;
    band(0, w, top - 0.3, top + 0.12, 0.42, lintel, -0.4);
    band(0, w, top - 0.61, top - 0.3, 0.24, slate);
    if (w < 3) return;
    const n = Math.round(w / 4.6), bay = (w - 0.76) / n;
    band(0, w, 0, 0.68, 0.12, cornice);
    band(0, w, 4.1, 4.44, 0.34, lintel);
    for (let j = 0; j <= n; j++) {
      const a = j * bay;
      band(a, a + 0.76, 0, top - 0.62, 0.21, masonry[3]);
      band(a, a + 0.76, top - 1.26, top - 0.62, 0.38, lintel);
      if (j === n) break;
      const l = a + 0.76, r = a + bay;
      for (let k = 0; k < 3; k++) {
        if (!k && side <= 1 && j === Math.floor(n / 2)) {
          entry(f, (l + r) / 2, r - l);
          continue;
        }
        const y = 0.71 + k * 4.14;
        panel(l, r, y, y + 3.14, recess, 0.04, sky);
        for (let p = 1; p <= 3; p++) {
          const x = l + (r - l) * p / 4;
          panel(x - 0.045, x + 0.045, y, y + 3.14, slate, 0.09);
        }
        panel(l, r, y + 2.14, y + 2.24, slate, 0.09);
        band(l, r, y - 0.18, y, 0.17, lintel);
      }
    }
  });
  const { point, length } = edgeFrame(ring[0], ring[1]);
  const roof = half => [point(4, half - 11), point(length - 4, half - 11),
    point(length - 4, -half - 11), point(4, -half - 11)];
  mass.block(roof(5), { base: top, top: top + 1.9, tone: slate });
  around(mass, roof(5), ({ w, panel }) => {
    const n = Math.round(w / 2.3);
    for (let j = 0; j < n; j++) panel(w * j / n + 0.13, w * (j + 1) / n, top + 0.2, top + 1.74, windows[1], 0.08, sky);
  });
  mass.loft(roof(5.4), roof(0.1), top + 1.9, top + 4.46, slate, { cap: true, soffit: true });
}

// One continuous mapped perimeter on Granby north of Brambleton. Cut
// across the taper of the block to keep the party walls shared all the way
// through. Each parcel ends at a fraction of the original street frontage.
function granbyRow(mass, [sw, nw, ne, se]) {
  const lots = [
    // end, storeys, masonry, storefront fascia
    [0.14, 3, 0, 2], [0.22, 2, 4, 1], [0.33, 2, 2, 0],
    [0.47, 1, 3, 2], [0.56, 3, 1, 1], [0.68, 2, 0, 3],
    [0.74, 2, 4, 2], [0.88, 1, 2, 1], [1, 3, 3, 0],
  ];
  const plan = (a, b, l, r) => {
    const cross = (t, u) => mix(mix(sw, nw, t), mix(se, ne, t), u);
    return [cross(a, l), cross(b, l), cross(b, r), cross(a, r)];
  };
  lots.forEach(([end, floors, color, trim], index) => {
    const start = index ? lots[index - 1][0] : 0;
    const loop = plan(start, end, 0, 1);
    const tone = masonry[color], cap = color === 4 ? cornice : lintel;
    const top = 5.95 + (floors - 1) * 3.85 + (index % 3) * 0.42;
    mass.block(loop, { top, tone, roof: roofs[index % roofs.length] });
    around(mass, loop, (f, side) => {
      if ((side === 3 && start > 0) || (side === 1 && end < 1)) return;
      const { band, panel, w } = f;
      const n = Math.round(w / (side === 0 ? 7 : 5)), pitch = (w - 1) / n;
      band(0, w, 0, 0.54, 0.1, cornice);
      band(0, w, 4.14, 4.38, 0.32, cap);
      for (let j = 0; j < n; j++) {
        const x = 0.5 + pitch * (j + 0.5), half = pitch / 2 - 0.34;
        const a = x - half, b = x + half;
        band(a, b, 0.54, 4.14, 0.055, recess);
        if (j === Math.floor(n / 2) && side !== 0) entry(f, x, half * 2);
        else {
          for (let p = 0; p < 3; p++) {
            const l = a + p * (b - a) / 3;
            panel(l + 0.08, l + (b - a) / 3 - 0.04, 0.6, 2.99, recess, 0.09, p === 1 ? sky : windows[3]);
          }
          panel(a + 0.08, b - 0.08, 3.09, 3.5, windows[1], 0.09, shop);
        }
        band(a, b, 3.58, 4.12, 0.19, FRONTAGE.awnings[trim]);
        for (let k = 1; k < floors; k++) {
          const y = 5.08 + (k - 1) * 3.85;
          const count = index % 2 ? 3 : 2;
          band(a, b, y, y + 2.55, 0.04, recess);
          for (let p = 0; p < count; p++) {
            const l = a + p * (b - a) / count, r = a + (p + 1) * (b - a) / count;
            panel(l + 0.13, r - 0.13, y + 0.12, y + 2.42, windows[(p + j + k) % 3], 0.075, sky);
            panel(l, r, y + 1.45, y + 1.56, recess, 0.1);
            if (p) panel(l - 0.08, l + 0.08, y, y + 2.55, cap, 0.12);
          }
          band(a - 0.13, b + 0.13, y - 0.18, y, 0.29, cap);
          band(a - 0.1, b + 0.1, y + 2.55, y + 2.8, 0.18, cap);
        }
      }
      // Full-height end piers frame the raised centre of the parapet.
      for (const x of [0, w - 0.6]) {
        band(x, x + 0.6, 0, top + 0.5, 0.2, tone, -0.52);
        band(x - 0.04, x + 0.64, top + 0.5, top + 0.68, 0.3, cap, -0.61);
      }
      band(0, w, top - 0.92, top - 0.68, 0.26, recess);
      band(0, w, top - 0.68, top - 0.42, 0.48, cap);
      band(0, w, top, top + 0.16, 0.18, cap, -0.5);
      if (side && index % 2 === 0) {
        for (let step = 0; step < 2; step++) {
          const l = w * (0.17 + step * 0.1), h = top + step * 0.62;
          band(l, w - l, h, h + 0.62, 0.21, tone, -0.6);
          band(l - 0.08, w - l + 0.08, h + 0.62, h + 0.76, 0.27, cap, -0.64);
        }
      }
    });
    if (floors === 1) {
      // Long glazed roof monitors over the deep single-storey galleries.
      for (const u of [0.2, 0.55]) {
        const light = (s) => plan(start + 0.024, end - 0.024, u + s, u + 0.24 - s);
        mass.loft(light(0), light(0.05), top, top + 1.75, windows[3], { cap: true });
        mass.block(light(0.04), { base: top + 1.75, top: top + 2, tone: cornice });
      }
    } else {
      const stair = plan(start + 0.012, start + 0.044, 0.54, 0.75);
      mass.block(stair, { base: top, top: top + 2.72, tone, roof: roofs[1] });
      around(mass, stair, ({ w, band, panel }) => {
        panel(w * 0.2, w * 0.8, top + 0.92, top + 2.23, recess, 0.06, windows[1]);
        band(0, w, top + 2.54, top + 2.83, 0.19, cap, -0.21);
      });
    }
  });
}

// Queen Street Baptist Church, 413 E Brambleton. The historic sanctuary
// occupies the western arm of the mapped U. The two-storey school wraps
// behind it. Proportions interpreted from Virginia DHR survey 122-0165.
function queenStreet(mass, ring) {
  const tone = masonry[2], eaves = 12.4, ridge = 19.2;
  const front = wall(mass, ring[8], ring[9]), mid = front.w / 2;
  const nave = [ring[8], ring[9], ring[10], ring[7]];
  const annex = [...ring.slice(0, 8), ...ring.slice(10)];
  mass.block(annex, { top: 8.6, tone: masonry[0], roof: roofs[1] });
  around(mass, annex, (f, i) => {
    const { w, panel, band } = f;
    if (i === 7 || w < 3) return;
    band(0, w, 8.45, 8.83, 0.23, cornice, -0.36);
    band(0, w, 4.06, 4.28, 0.12, lintel);
    const n = Math.round(w / 4.6);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n, r = 0.36 * w / n;
      for (const y of [1.1, 5.19]) {
        if (i === 10 && j === 1 && y < 2) {
          entry(f, x, r * 2);
          continue;
        }
        panel(x - r, x + r, y, y + 2.31, recess, 0.04, sky);
        panel(x - r, x + r, y + 1.58, y + 1.68, slate, 0.07);
        panel(x - 0.06, x + 0.06, y, y + 2.31, slate, 0.07);
        band(x - r - 0.12, x + r + 0.12, y - 0.17, y, 0.18, cornice);
      }
    }
  });

  mass.block(nave, { top: eaves, tone, roof: slate });
  // Keep the ridge parallel to the sides despite the angled rear join.
  const peak = (s) => [front.point(mid - s), front.point(mid + s),
    front.point(mid + s, -25), front.point(mid - s, -25)];
  mass.loft(nave, peak(0.12), eaves, ridge, slate, { cap: true });
  mass.block(peak(0.18), { base: ridge, top: ridge + 0.22, tone: slate });

  // Nested pointed arches in thin slices of the facade. Taper the two
  // shoulders before bringing the stone and glass to separate points.
  function arch({ point, band, panel }, x, r, sill, spring, apex, out, door = false) {
    for (const inset of [0, 0.17]) {
      const d = out + (inset ? 0.04 : 0), w = r - inset;
      const color = inset ? lancet : lintel;
      const slice = (a) => [point(x - a, d), point(x + a, d), point(x + a), point(x - a)];
      band(x - w, x + w, sill + inset, spring, d, color);
      const knee = spring + (apex - spring) * 0.46;
      mass.loft(slice(w), slice(w * 0.73), spring, knee, color);
      mass.loft(slice(w * 0.73), slice(0.015), knee, apex - inset * 1.6, color, { cap: true });
    }
    if (door) {
      for (const s of [-1, 1]) {
        const t = x + s * 0.39;
        panel(t - 0.36, t + 0.36, sill, spring, FRONTAGE.bronze, out + 0.06);
      }
    } else {
      // Three lights with a reflected gradient below the tracery.
      const third = (2 * r - 0.34) / 3;
      for (let i = 0; i < 3; i++) {
        const l = x - r + 0.17 + i * third;
        panel(l, l + third, sill + 0.17, spring, i === 1 ? windows[1] : windows[2], out + 0.06, lancet);
        if (i) panel(l - 0.065, l + 0.065, sill, spring + (apex - spring) * 0.755 - 0.14, lintel, out + 0.08);
      }
      for (const y of [sill + 1.3, spring]) panel(x - r, x + r, y, y + 0.11, cornice, out + 0.08);
    }
  }

  for (const side of [wall(mass, nave[1], nave[2]), wall(mass, nave[3], nave[0])]) {
    side.band(0, side.w, 0.8, 1.12, 0.14, lintel);
    side.band(0, side.w, eaves - 0.34, eaves, 0.29, cornice);
    const bay = (side.w - 0.72) / 6;
    for (let j = 0; j <= 6; j++) {
      const a = j * bay;
      side.band(a, a + 0.72, 0, 10.98, 0.22, masonry[0]);
      side.band(a, a + 0.72, 10.98, 11.29, 0.34, lintel);
      if (j < 6) arch(side, a + 0.36 + bay / 2, 1.21, 2.15, 7.86, 10.13, 0.07);
    }
  }
  // Stepped brick gable carried above the roof, with limestone coping.
  for (let j = -5; j <= 5; j++) {
    const pitch = front.w / 11, x = mid + j * pitch, r = pitch / 2;
    const h = ridge + 0.96 - Math.abs(j) * 1.17;
    front.band(x - r, x + r, eaves - 0.15, h, 0.09, tone, -0.42);
    front.band(x - r, x + r, h, h + 0.23, 0.18, lintel, -0.5);
    if (Math.abs(j) > 2) {
      front.band(x - 0.37, x + 0.37, 0, h + 0.63, 0.19, masonry[0]);
      front.band(x - 0.43, x + 0.43, h + 0.63, h + 0.88, 0.27, lintel, -0.37);
      front.panel(x - 0.1, x + 0.1, 4.72, h - 0.26, cornice, 0.22);
    }
  }
  front.band(mid - 4.14, mid + 4.14, 0, 4.36, 0.09, masonry[0]);
  for (const x of [mid - 2.55, mid, mid + 2.55]) arch(front, x, 1.02, 0, 2.57, 3.94, 0.14, true);
  front.band(mid - 4.3, mid + 4.3, 4.36, 4.74, 0.65, lintel);
  arch(front, mid, 2.96, 5.71, 11.6, 16.55, 0.17);
  front.band(mid - 3.15, mid + 3.15, 5.44, 5.71, 0.34, lintel);

  const octagon = r => Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4;
    return front.point(mid + r * Math.cos(a), -4 - r * Math.sin(a));
  });
  mass.block(octagon(1.21), { base: ridge - 1.6, top: ridge + 1.8, tone: cornice });
  mass.loft(octagon(1.57), octagon(0.86), ridge + 1.8, ridge + 3.1, slate, { soffit: true });
  mass.loft(octagon(0.86), octagon(0.04), ridge + 3.1, ridge + 9.8, slate, { cap: true });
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
    else if (b.id === 407402895) brambletonLoft(this.mass, b);
    else if (b.id === 407403198) granbyRow(this.mass, b.ring);
    else if (b.id === 407247220) queenStreet(this.mass, b.ring);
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
