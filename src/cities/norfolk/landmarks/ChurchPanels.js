import { FRONTAGE as t } from '../materials.js';
import { balcony, face, lights, sash } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { balconyDoor } from './ChurchStreet.js';

// The completed Church Street building has coloured sheet panels around
// the window pairs and recessed balconies, with pale lap siding between
// groups. Dimensions follow the mapped bay widths on the two long faces.
const floors = [3.64, 7.02, 10.4];

export function panelJoints({ length: w, panel }, base, top) {
  // Align the vertical joints with the jambs. The short joint between
  // paired lights stops outside the glass at each sill and head.
  for (const x of [w * 0.24, w * 0.76, w - 0.018]) {
    panel(x - 0.014, x + 0.014, base, top, t.silver, 0.029);
  }
  let seam = base;
  for (const y of floors) {
    if (y < base) continue;
    for (const h of [y + 0.6, y + 2.73]) panel(0, w, h, h + 0.028, t.silver, 0.03);
    panel(w / 2 - 0.013, w / 2 + 0.013, seam, y + 0.6, t.silver, 0.029);
    seam = y + 2.73;
  }
  panel(w / 2 - 0.013, w / 2 + 0.013, seam, top, t.silver, 0.029);
}

// On the red tower each sheet frames a single tall sash. A pale
// head caps the brick opening, with slim folded trim on the panels
// above. Break the sheet joints at the outside of each window.
export function towerWindows(glass, f, top, seed) {
  const { length: w, panel, band } = f;
  const a = w / 2 - 0.61, b = w / 2 + 0.61;
  for (const [i, y] of floors.entries()) {
    const sill = y + 0.65, head = y + 2.68;
    lights(glass, f, a, b, sill, head, 1, t.lintel, seed + i);
    panel(a, b, head - 0.68, head - 0.621, t.silver, 0.102);
    for (const x of [a, b]) band(x - 0.038, x + 0.038, sill, head, 0.116, t.lintel);
    band(a - 0.068, b + 0.068, sill - 0.087, sill, 0.17, t.lintel);
    if (!i) {
      band(a - 0.14, b + 0.14, head, head + 0.205, 0.181, t.lintel);
      band(a - 0.09, b + 0.09, sill - 0.141, sill - 0.087, 0.137, t.cornice);
    } else {
      band(a - 0.042, b + 0.042, head, head + 0.049, 0.113, t.silver);
      for (const h of [sill - 0.05, head + 0.05]) panel(0, w, h, h + 0.028, t.silver, 0.03);
    }
  }
  for (const u of [a - 0.048, b + 0.048, w - 0.018]) {
    panel(u - 0.014, u + 0.014, 7.07, top, t.silver, 0.029);
  }
}

// A continuous metal surround crosses the roof and drops down both
// exposed edges of the red tower. The canopy below turns with the glass.
export function towerFrame(f, edge, j, top) {
  const { length: w, band } = f;
  const outer = j === 1;
  if (outer) {
    const l = edge === 9 ? 0 : w - 0.37;
    band(l, l + 0.37, 3.7, top - 0.66, 1.37, t.slate);
    band(l, l + 0.37, 3.7, top - 0.66, 1.41, t.tires, 1.36);
  }
  if (edge !== 9 || j !== 0) {
    band(0, w, top - 0.66, top, 1.42, t.slate);
    band(0, w, top - 0.71, top - 0.66, 1.45, t.tires);
  }
  band(0, w, 3.45, 3.64, 2.367, t.slate, 2.3);
  // Narrow, frosted wall lights on the corner brick piers.
  if (j === 0) {
    const u = edge === 9 ? 0.147 : w - 0.147;
    band(u - 0.077, u + 0.077, 1.56, 2.38, 0.276, t.slate);
    f.panel(u - 0.054, u + 0.054, 1.62, 2.32, t.silver, 0.287, t.lintel);
  }
  if (edge !== 9 || j !== 1) {
    for (const u of [0.24, w - 0.24]) band(u - 0.047, u + 0.047, 0.41, 3.33, 0.224, t.lintel);
    for (let k = 1; k <= 2; k++) {
      const u = 0.24 + (w - 0.48) * k / 3;
      band(u - 0.031, u + 0.031, 0.41, 3.33, 0.124, t.silver);
    }
    band(0.18, w - 0.18, 0.37, 0.46, 0.22, t.precast);
  }
}

// The shorter frontage centres paired balconies between blue panels.
// On Church, alternate those groups with balconies flanking a gold bay.
const blueGroup = ['blue', 'bluePorch', 'bluePorch', 'blue'];
const goldGroup = ['goldPorch', 'gold', 'goldPorch'];
const repeat = ['siding', ...blueGroup, 'siding', 'siding', ...goldGroup, 'siding'];
const groups = {
  7: ['siding', ...blueGroup, 'siding'],
  8: ['siding'],
  // At Bute the last gold recess meets a grey bay, then the side entry.
  10: [...repeat, 'siding', ...blueGroup, 'siding', 'goldPorch', 'grey', 'siding'],
};

// The pale heads project beyond the brick reveals. The narrower
// public windows have pairs of lights, with four panes at the doors.
function publicGlass(glass, f, door) {
  const { length: w, panel, band } = f;
  const l = door ? 0.24 : 0.43, r = w - l;
  const panes = door ? 4 : 2;
  lights(glass, f, l, r, door ? 0.06 : 0.42, 3.22, panes, t.silver);
  band(l - 0.11, r + 0.11, 3.21, 3.38, 0.233, t.lintel);
  band(l - 0.07, r + 0.07, 3.16, 3.21, 0.142, t.cornice);
  for (const x of [l, r]) band(x - 0.055, x + 0.055, 0.33, 3.22, 0.143, t.lintel);
  band(l, r, 2.46, 2.54, 0.133, t.silver);
  for (let i = 1; i < panes; i++) {
    const u = l + i * (r - l) / panes;
    band(u - 0.035, u + 0.035, door ? 2.54 : 0.42, 3.18, 0.121, t.silver);
  }
  if (door) {
    doors(f, w / 2, (r - l) / 4, t.slate, 2.46);
    for (const u of [l, r]) band(u - 0.062, u + 0.062, 0.02, 2.54, 0.176, t.slate);
    panel(l, r, 0.06, 0.23, t.slate, 0.124);
    // Paired sconces on the brick piers outside the terrace door.
    for (const u of [0, w]) {
      band(u - 0.094, u + 0.094, 1.54, 2.41, 0.188, t.slate);
      panel(u - 0.061, u + 0.061, 1.61, 2.34, t.silver, 0.201, t.lintel);
    }
  } else band(l - 0.08, r + 0.08, 0.31, 0.42, 0.201, t.precast);
}

// Two custom bays at each end of the Church elevation.
export function panelCount(edge) {
  return groups[edge].length + (edge === 10 ? 4 : 0);
}

export function sideDoorStation(length) {
  return length - 1.5 * length / panelCount(10);
}

export function panelWing(mass, glass, grade, edge, j) {
  const { length: w, band, point } = grade;
  const type = groups[edge][edge === 10 ? j - 2 : j];
  const porch = type === 'bluePorch' || type === 'goldPorch';
  const pale = type === 'siding', yellow = type === 'gold' || type === 'goldPorch';
  const tone = type === 'grey' ? t.paint[1] : pale ? t.lintel : yellow ? t.masonry[3] : t.rotundaGreen;
  const d = pale ? 0.42 : 0.79;
  const wall = face(mass, point(0, d), point(w, d));
  const top = 14.56;
  band(0, w, 13.8, top, 0, tone, -1.19);
  band(0, w, top, top + 0.105, d + 0.075, t.slate, -1.22);
  band(0, w, 3.44, 3.64, d + 0.11, t.lintel);
  if (edge === 7 || edge === 8 || j === 2 || type === 'blue' || type === 'grey') {
    publicGlass(glass, grade, edge === 7 && j === 2);
  } else {
    sash(glass, grade, w / 2, 1.83, 0.88, 2.95, j);
    band(w / 2 - 1.04, w / 2 + 1.04, 0.72, 0.87, 0.189, t.precast);
  }
  if (!pale) {
    band(0, w, 13.47, 14.12, 1.43, t.slate);
    band(0, w, 14.12, top, d, t.lintel);
    band(0, w, 13.4, 13.47, 1.48, t.tires);
  }
  if (porch) {
    // The back of the recess stays on the footprint. Only the floor
    // slabs and slender pickets project past the coloured returns.
    grade.panel(0, w, 3.64, 13.47, yellow ? t.cornice : t.glass, 0.036);
    for (const x of [0, w - 0.126]) band(x, x + 0.126, 3.64, 13.4, 1.14, tone);
    for (const y of floors) {
      lights(glass, grade, w * 0.26, w * 0.74, y + 0.09, y + 2.68, 2, t.slate, j);
      grade.panel(w * 0.26, w * 0.74, y + 2, y + 2.066, t.silver, 0.101);
      balconyDoor(grade, y + 0.13);
      balcony(grade, w / 2, w - 0.43, y + 0.13, 1.09);
    }
    return;
  }
  band(0, w, 3.64, pale ? top : 13.4, d, tone);
  if (pale) {
    for (let k = 1; k * 0.23 < top - 3.64; k++) {
      const y = 3.64 + k * 0.23;
      wall.panel(0, w, y, y + 0.016, t.precast, 0.021);
    }
  } else panelJoints(wall, 3.64, 13.4);
  const half = pale && edge !== 8 ? 0.63 : w * 0.26;
  const l = w / 2 - half, r = w / 2 + half;
  for (const y of floors) {
    lights(glass, wall, l, r, y + 0.65, y + 2.68, half < 0.8 ? 1 : 2, t.lintel, j);
    wall.panel(l, r, y + 1.94, y + 2.006, t.lintel, 0.098);
    for (const x of [l, r]) wall.band(x - 0.037, x + 0.037, y + 0.65, y + 2.68, 0.103, t.lintel);
    wall.band(l - 0.065, r + 0.065, y + 0.565, y + 0.65, 0.147, t.lintel);
  }
}

// Blue open loops on small concrete feet in the completed building's
// forecourt. The two are turned differently in the corner photograph.
// Keep the bases between the hedge and the curved seat, inside the beds.
function gardenLoop(mass, { rect, band }, x, side) {
  const centre = 5.18;
  band(x - 0.36, x + 0.36, 0.01, 0.081, centre + 0.24, t.precast, centre - 0.24);
  band(x - 0.17, x + 0.17, 0.081, 0.145, centre + 0.114, t.slate, centre - 0.114);
  const angle = side > 0 ? 1.23 : -0.32;
  const section = (s, i) => {
    const r = s * (0.044 + 0.373 * Math.sin(i / 12 * Math.PI * 0.94));
    const u = x + r * Math.cos(angle), d = centre + r * Math.sin(angle);
    return rect(u - 0.037, u + 0.037, d + 0.037, d - 0.037);
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      mass.loft(section(s, i), section(s, i + 1), 0.14 + i * 0.14, 0.28 + i * 0.14,
        t.studioPaint[0], { cap: i === 11 });
    }
  }
}

// Split the low curved seat wall at the entry walk. The two arcs sit
// within the existing grass beds, on the street side of the shrubs.
export function cornerBeds(mass, f) {
  const { length: w, point } = f;
  for (const s of [-1, 1]) {
    gardenLoop(mass, f, w / 2 + s * 3.88, s);
    const arc = (i, depth) => {
      const a = (i / 8 - 0.5) * 0.91;
      return point(w / 2 + s * 3.88 + (2.64 + depth) * Math.sin(a), 3.61 + (2.64 + depth) * Math.cos(a));
    };
    for (let i = 0; i < 8; i++) {
      const strip = r => [arc(i, r), arc(i + 1, r), arc(i + 1, -r), arc(i, -r)];
      mass.block(strip(0.19), { base: 0, top: 0.44, tone: t.cornice, edges: false });
      mass.block(strip(0.23), { base: 0.44, top: 0.52, tone: t.lintel, edges: false });
    }
  }
}
