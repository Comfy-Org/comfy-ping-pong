// The river view past the market roofs to Atlantic. Both buildings
// keep the mapped outer walls at grade, including the garage light well.
import { FRONTAGE as t } from '../materials.js';
import { face, around, brickFace, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

function slab(mass, ring, base, top, tone, holes = []) {
  mass.block(ring, { holes, base, top, tone, edges: false, soffit: base > 0, roof: tone });
}

// The concrete frame stands proud of the dark window wall. Each
// spandrel flares from the head below and returns into the corner cut.
function screen(mass, glass, f, base, head, bays) {
  const floors = 21, rise = (head - base) / floors;
  const { length: w, band, rect, point } = f;
  const pitch = w / bays;
  for (let i = 1; i < bays; i++) {
    const x = i * pitch;
    band(x - 0.24, x + 0.24, base, head, 1.22, t.lintel, -0.03);
  }
  for (let i = 0; i < floors; i++) {
    const y = base + rise * i;
    const back = rect(0, w, 0.32, -0.04);
    const nose = rect(0, w, 1.16, -0.04);
    mass.loft(back, nose, y, y + 0.29, t.cornice, { soffit: true });
    band(0, w, y + 0.29, y + 0.98, 1.16, t.precast, -0.04);
    band(0, w, y + 0.98, y + 1.12, 1.19, t.lintel, -0.04);
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * pitch;
      const l = j * pitch + 0.22, r = (j + 1) * pitch - 0.22;
      const tint = t.officeGlass[(j + 3 * i) % 4];
      glass.panel(point(l), point(r), y + 1.12, y + rise - 0.07, t.windows[(i + j) % 3], 0.04, tint);
      f.panel(x - 0.043, x + 0.043, y + 1.12, y + rise, t.bronze, 0.07);
    }
  }
}

export function watersideTower(mass, glass, formwork, decks, { ring, top }) {
  const base = 6.4, head = top - 11.6, rim = top - 4.1;
  // Set out from the long river elevation. Keep the square notches
  // at the corners open all the way from the plinth to the crown.
  const river = face(mass, ring[2], ring[3]);
  const inset = d => river.rect(d, river.length - d, -d, d - 32.24);
  const core = inset(1.24);
  slab(mass, ring, 0, 0.46, t.cornice);
  slab(mass, core, 0.46, head, t.recess);
  around(mass, core, f => {
    const w = f.length, bays = w > 35 ? 12 : 8;
    lights(glass, f, 0, w, 0.46, base - 0.5, bays * 3, t.bronze);
    for (let i = 1; i < bays; i++) {
      const x = w * i / bays;
      mass.loft(f.rect(x - 0.36, x + 0.36, 1.14, -0.08),
        f.rect(x - 0.26, x + 0.26, 1.2, -0.08), 0.46, base, t.precast);
    }
    f.band(0, w, 3.91, 4.08, 0.18, t.bronze);
    screen(mass, glass, f, base, head, bays);
  });
  slab(mass, ring, base - 0.54, base, t.lintel);
  slab(mass, ring, head, head + 0.34, t.lintel);
  slab(mass, ring, head + 0.34, rim, t.precast);
  around(mass, ring, f => {
    if (f.length < 3) return;
    brickFace(formwork, f.point(0), f.point(f.length), rim, t.lintel, head + 0.34, { scale: 2.4 });
    const count = Math.round(f.length / 3.6);
    for (let i = 1; i < count; i++) {
      const x = i * f.length / count;
      f.panel(x - 0.025, x + 0.025, head + 0.36, rim, t.cornice, 0.036);
    }
  });
  slab(mass, ring, rim, rim + 0.19, t.lintel);
  roofSheets(decks, ring, rim + 0.21, 2);
  // A low glazed pavilion, screened return and two offset roof planes
  // break the silhouette without raising the surveyed high point.
  const room = river.rect(9, 39, -6, -21);
  slab(mass, room, rim + 0.19, top - 0.69, t.slate);
  around(mass, room, f => lights(glass, f, 0.22, f.length - 0.22,
    rim + 0.25, top - 0.71, Math.round(f.length / 1.6), t.bronze));
  slab(mass, river.rect(8.1, 39.9, -5.1, -21.9), top - 0.69, top - 0.46, t.silver);
  slab(mass, river.rect(21, 35, -11, -26), top - 0.46, top, t.slate);
  slab(mass, river.rect(21.2, 34.8, -20, -25.8), rim + 0.19, top - 0.46, t.cornice);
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
    const w = f.length, count = Math.ceil(w / 8.6);
    const drive = loop === ring && index === 13;
    const bridge = loop === ring && index === 8;
    const bay = w / count;
    const parapet = (l, r, y) => {
      f.band(l, r, y, y + 0.93, 0.025, t.precast, -0.22);
      f.band(l, r, y + 0.93, y + 1.02, 0.046, t.lintel, -0.25);
    };
    for (let i = 0; i <= 6; i++) {
      const y = i * rise;
      if (drive && !i) {
        parapet(0, bay, y);
        parapet(2 * bay, w, y);
        f.band(bay, 2 * bay, 2.85, rise, 0.16, t.slate, -0.72);
        f.band(bay, 2 * bay, 3.44, rise, 0.21, t.silver, -0.72);
        f.band(bay + 0.53, 2 * bay, 0.025, 0.048, 0.12, t.tires, -3.41);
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
      f.band(x, Math.min(w, x + 0.53), 0.035, top - 0.92, -0.04, t.cornice, -0.84);
      if (drive && i) f.band(x, x + 0.53, 0.035, rise, -0.84, t.recess, -3.42);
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
  for (const x of [6.1, front.length - 6.1]) {
    const shaft = front.rect(x - 3.72, x + 3.72, 0.09, -6.2);
    slab(mass, shaft, 0, top + 2.26, t.cornice);
    around(mass, shaft, (f, i) => {
      brickFace(formwork, f.point(0), f.point(f.length), top + 2.26, t.lintel, 0, { scale: 2.1 });
      if (i) return;
      for (let j = 0; j <= 6; j++) {
        const y = j * rise;
        lights(glass, f, 1.25, f.length - 1.25, y + 0.18, y + rise - 0.34, 4, t.slate, j);
      }
    });
    slab(mass, front.rect(x - 3.92, x + 3.92, 0.28, -6.4), top + 2.26, top + 2.61, t.lintel);
  }
}
