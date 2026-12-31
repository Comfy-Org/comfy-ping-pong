// The river view past the market roofs to Atlantic. Both buildings
// keep the mapped outer walls at grade, including the garage light well.
import { FRONTAGE as t } from '../materials.js';
import { face, around, brickFace, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bridgeDrive, bridgeDriveEdge } from './WatersideHall.js';
import { doors } from './NorthTrim.js';

function slab(mass, ring, base, top, tone, holes = []) {
  mass.block(ring, { holes, base, top, tone, edges: false, soffit: base > 0, roof: tone });
}

// Main and Atlantic. The quartz frame stands six feet clear of the
// bronze curtain wall. The long sides have eleven openings, the ends
// six. Stop each run independently so the corners stay open between
// the projecting ends of the precast beams.
const projection = 1.83;
function screen(mass, glass, f, base, head, bays) {
  const { length: w, band, rect, point } = f;
  const floors = 20, rise = (head - base) / floors, pitch = w / bays;
  const end = 0.46;
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    band(x - 0.225, x + 0.225, base, head, projection, t.lintel, 0.94);
    band(x - 0.11, x + 0.11, base, head, 0.94, t.precast, -0.02);
  }
  // Continuous mullions sit behind the structural grid. The opaque
  // bronze upstand stays on the glass line, well back from the blades.
  for (let j = 1; j < 3 * bays; j++) {
    if (j % 3 === 0) continue;
    const x = j * pitch / 3;
    f.panel(x - 0.041, x + 0.041, base, head, t.bronze, 0.093);
  }
  for (let i = 0; i < floors; i++) {
    const y = base + rise * i;
    f.panel(0, w, y, y + 0.71, t.bronze, 0.077, t.slate);
    for (let j = 0; j < bays; j++) {
      const x = j * pitch;
      glass.panel(point(x + 0.08), point(x + pitch - 0.08), y + 0.69, y + rise,
        t.hotelGlass[(i + j) % 3], 0.054, t.windows[2]);
    }
    // Flare the T beam into the outer face. Each pair of blades
    // projects past the frame, with daylight between them and a
    // deeper upper blade shading the window head.
    band(-end, w + end, y, y + 0.58, projection, t.lintel, projection - 0.48);
    mass.loft(rect(-end, w + end, projection - 0.46, -0.02),
      rect(-end, w + end, projection - 0.46, projection - 0.58),
      y + 0.19, y + 0.56, t.cornice, { cap: true, soffit: true });
    for (const [drop, reach] of [[0.93, 0.46], [0.53, 0.61]]) {
      const h = y + rise - drop;
      const blade = d => rect(-end, w + end, projection + d, projection - 0.54);
      mass.loft(blade(reach - 0.12), blade(reach), h, h + 0.138, t.lintel,
        { cap: true, soffit: true });
    }
  }
}

// The entrance is a bank of three pairs of doors between sidelights.
// Carry the columns uninterrupted up through the tall lower storeys.
function colonnade(mass, glass, formwork, f, bays, main, base) {
  const { length: w, point, band, rect } = f;
  const pitch = w / bays, transom = 4.85;
  const centre = w / 2;
  for (let i = 0; i <= bays; i++) {
    const x = pitch * i;
    mass.loft(rect(x - 0.49, x + 0.49, projection, 0.42),
      rect(x - 0.35, x + 0.35, projection, 0.73), 0, base, t.precast);
    brickFace(formwork, point(x - 0.35, projection), point(x + 0.35, projection),
      base, t.lintel, 0, { scale: 2.4 });
  }
  for (let j = 0; j < bays; j++) {
    const l = j * pitch, r = l + pitch;
    if (main && Math.abs((l + r) / 2 - centre) < 1.5 * pitch - 0.01) {
      lights(glass, f, l, r, 0.06, transom, 4, t.bronze, j);
      doors(f, (l + r) / 2, 1.09, t.bronze, 2.94);
      band(l, r, 2.94, 3.09, 0.17, t.bronze);
    } else {
      band(l, r, 0, transom, 0.035, t.precast);
      brickFace(formwork, point(l, 0.035), point(r, 0.035), transom, t.precast, 0, { scale: 2.4 });
    }
    lights(glass, f, l, r, transom, base, 3, t.bronze, j);
  }
  band(0, w, transom - 0.22, transom + 0.19, 0.38, t.bronze);
  band(0, w, base - 0.56, base, projection, t.lintel, -0.04);
}

export function watersideTower(mass, glass, formwork, decks, { ring, top }) {
  const river = face(mass, ring[2], ring[3]);
  const base = 11.36, head = top - 9.87;
  // The short faces sit beyond the long ones on the mapped footprint.
  // Inset each glass plane from its own outer beam, not the corner cut.
  const core = river.rect(0.61, river.length - 0.31, -projection, -32.3 + projection);
  slab(mass, ring, 0, 0.055, t.cornice);
  slab(mass, core, 0.055, head, t.recess);
  around(mass, core, (f, i) => {
    const bays = i % 2 ? 6 : 11;
    colonnade(mass, glass, formwork, f, bays, i === 2, base);
    screen(mass, glass, f, base, head, bays);
  });
  // A solid two-storey crown closes the grid. Keep the roof equipment
  // below its parapet and follow all four re-entrant corners to the cap.
  slab(mass, ring, head, head + 0.38, t.lintel);
  slab(mass, ring, head + 0.38, top - 1.23, t.precast);
  roofSheets(decks, ring, top - 1.21, 2);
  around(mass, ring, f => {
    const w = f.length;
    f.band(0, w, top - 1.23, top - 0.17, 0, t.precast, -0.4);
    f.band(-0.06, w + 0.06, top - 0.17, top, 0.06, t.lintel, -0.47);
    brickFace(formwork, f.point(0), f.point(w), top - 0.17, t.lintel, head + 0.38, { scale: 3 });
    const count = Math.round(w / 4.5);
    for (let i = 1; i < count; i++) {
      const x = i * w / count;
      f.panel(x - 0.023, x + 0.023, head + 0.38, top - 0.17, t.cornice, 0.036);
    }
  });
  const plant = river.rect(12, 38, -9, -23);
  slab(mass, plant, top - 1.23, top - 0.48, t.slate);
  roofSheets(decks, plant, top - 0.46, 0);
}

// Keep daylight through the deck slot and a deep reveal behind each
// pale parapet. The upper floor is open to the sky, with two projecting
// stair enclosures facing the water.
export function watersideGarage(mass, glass, formwork, { ring, holes, top }) {
  const rise = (top - 1.02) / 6;
  slab(mass, ring, 0, 0.035, t.roofs[1], holes);
  for (let i = 1; i <= 6; i++) {
    const y = i * rise;
    slab(mass, ring, y, y + 0.32, t.roofs[1], holes);
  }
  for (const loop of [ring, ...holes]) around(mass, loop, (f, index) => {
    const w = f.length;
    const drive = loop === ring && index === bridgeDriveEdge ? bridgeDrive(w) : null;
    const bridge = loop === ring && index === 8;
    const count = drive?.count ?? Math.ceil(w / 8.6);
    const bay = w / count;
    const parapet = (l, r, y) => {
      f.band(l, r, y, y + 0.93, 0.025, t.precast, -0.22);
      if (loop === ring && w > 3) {
        brickFace(formwork, f.point(l, 0.025), f.point(r, 0.025), y + 0.93, t.exchangeStone, y,
          { scale: 2.16, offset: l, rise: y });
        f.band(l, r, y + 0.3, y + 0.37, 0.07, t.cornice, 0.018);
      }
      f.band(l, r, y + 0.93, y + 1.02, 0.076, t.lintel, -0.25);
    };
    for (let i = 0; i <= 6; i++) {
      const y = i * rise;
      if (drive && !i) {
        const { left, right, post } = drive;
        parapet(0, left, y);
        parapet(right, w, y);
        for (const a of [left - post, right]) {
          f.band(a, a + post, 0, rise, 0.14, t.lintel, -0.93);
        }
        f.band(left, right, 2.85, rise, 0.16, t.slate, -1.38);
        mass.loft(f.rect(left - post, right + post, 0.17, -0.04),
          f.rect(left - post, right + post, 0.84, -0.04), 3.13, 3.44, t.cornice);
        f.band(left - post, right + post, 3.44, rise, 0.87, t.silver, -0.72);
        f.band(left, right, 0.025, 0.048, 0.12, t.tires, -3.41);
      } else if (bridge && i === 2) {
        // Leave the full truss width open beside the western stair.
        // The deck bears on the projecting concrete sill.
        const a = w - 2 * bay, b = w - bay;
        parapet(0, a, y);
        parapet(b, w, y);
        f.band(a, b, y - 0.66, y + 0.29, 1.14, t.cornice, -0.6);
        f.band(a, b, y + rise - 0.18, y + rise + 0.72, 1.12, t.slate, -0.52);
        for (const u of [a, b - 0.54]) f.band(u, u + 0.54, y, y + rise, 0.96, t.precast, -0.16);
      } else parapet(0, w, y);
      if (i === 6 || w < 3) continue;
      f.band(0, w, y + rise - 0.39, y + rise, -0.24, t.cornice, -0.64);
      if (loop === ring) {
        // The ramp and the inner bank of columns sit in deep shade.
        f.panel(0, w, y + (i ? 0.32 : 0.035), y + rise, t.slate, -3.4, t.tires);
        if (bridge && i === 2) {
          f.band(0, w - 2 * bay, y + 1.36, y + 1.42, -0.13, t.silver, -0.21);
          f.band(w - bay, w, y + 1.36, y + 1.42, -0.13, t.silver, -0.21);
        } else if (w > 6 && (!drive || i)) {
          f.band(0, w, y + 1.36, y + 1.42, -0.13, t.silver, -0.21);
        }
      }
    }
    for (let i = 0; i < count; i++) {
      const x = i * bay;
      const end = Math.min(w, x + (drive?.post ?? 0.53));
      f.band(x, end, 0.035, top - 0.92, -0.04, t.cornice, -0.84);
      if (drive && i) f.band(x, end, 0.035, rise, -0.84, t.recess, -3.42);
    }
  });
  const front = face(mass, ring[8], ring[9]);
  // The uppermost parking bays run square to the long parapet.
  for (let i = 0; i <= 25; i++) {
    const x = 10 + i * 2.82;
    front.band(x, x + 0.095, top - 0.70, top - 0.68, -0.54, t.lintel, -5.38);
  }
  const rear = face(mass, ring[0], ring[1]);
  for (let i = 0; i <= 32; i++) {
    const x = 6 + i * 2.82;
    rear.band(x, x + 0.095, top - 0.70, top - 0.68, -0.54, t.lintel, -5.38);
  }
  // Keep the west stair entirely in the end bay. Its old return
  // projected into the truss opening beside the landing.
  const lastBay = front.length / Math.ceil(front.length / 8.6);
  for (const x of [lastBay / 2, front.length - lastBay / 2]) {
    const shaft = front.rect(x - 3.72, x + 3.72, 0.09, -6.2);
    slab(mass, shaft, 0, top + 2.26, t.cornice);
    around(mass, shaft, (f, i) => {
      brickFace(formwork, f.point(0), f.point(f.length), top + 2.26, t.lintel, 0, { scale: 2.1 });
      if (i) return;
      for (const a of [0.08, f.length - 0.96]) {
        f.band(a, a + 0.88, 0, top + 2.26, 0.09, t.lintel, -0.12);
        f.band(a, a + 0.88, rise - 0.51, top + 2.26, 0.38, t.lintel, -0.12);
      }
      for (let j = 0; j <= 6; j++) {
        const y = j * rise;
        lights(glass, f, 1.25, f.length - 1.25, y + 0.18, y + rise - 0.34, 4, t.slate, j);
      }
    });
    const rim = d => front.rect(x - 3.72 - d, x + 3.72 + d, 0.48 + d, -6.2 - d);
    mass.loft(rim(0), rim(0.37), top + 2.26, top + 2.51, t.cornice, { soffit: true });
    slab(mass, rim(0.37), top + 2.51, top + 2.69, t.lintel);
    slab(mass, rim(-0.29), top + 2.69, top + 2.78, t.roofs[1]);
  }
}
