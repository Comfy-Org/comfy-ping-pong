import { plan } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Set the paired doors and the fan of stone flags from the same survey
// line. Both ends of the entrance turn out to the two granite piers.
export function towerEntry(ring) {
  const { length, point } = edgeFrame(ring[2], ring[3]);
  const at = (d, depth) => point(length / 2 + d, depth);
  return [at(-3.73, -1.35), at(-2.79, -3.12), at(2.79, -3.12), at(3.73, -1.35)];
}

// The mapped footway joins a vertex of the garage to one on Atlantic.
// Span the street in one piece above the drive, with a deep steel
// floor beam and two glazed sides under the folded metal coping.
function atlanticBridge(mass, glass) {
  const { pts: [garage, tower], width } = plan.paths.find(p => p.id === 408470350);
  const { length, rect } = face(mass, garage, tower);
  const half = width / 2 + 0.23;
  const slab = (r, base, top, tone) => mass.block(rect(-0.32, length + 0.32, r, -r),
    { base, top, tone, soffit: true, edges: false });
  slab(half, 6.25, 6.92, t.slate);
  slab(half + 0.06, 6.92, 7.16, t.silver);
  slab(half - 0.13, 7.16, 9.96, t.recess);
  slab(half + 0.1, 9.96, 10.23, t.silver);
  slab(half, 10.23, 10.32, t.roofs[0]);
  for (const [a, b] of [[garage, tower], [tower, garage]]) {
    const { point, band } = face(mass, a, b);
    const outer = half - 0.13;
    glass.panel(point(0), point(length), 7.16, 9.96, t.glass, outer + 0.03, t.officeGlass[2]);
    band(0, length, 7.92, 8.04, half, t.slate, outer);
    for (let j = 0; j <= 12; j++) {
      const x = j * length / 12, r = j % 3 ? 0.041 : 0.095;
      band(x - r, x + r, 7.16, 9.96, half, t.slate, outer);
    }
  }
}

// The glass folds into full-height shadow slots at the ends of the
// broad street walls. Stop the slots one floor below the roof beam.
function curtain(glass, f, base, shoulder, head, tint, floors = 13, recessed = false) {
  const { point, length: w, band, panel } = f;
  const panes = Math.max(1, Math.round(w / 1.54));
  const rise = (shoulder - base) / floors;
  const frame = recessed ? t.tires : t.silver;
  // Reflect the skyline continuously across floors. Keep the deeply
  // set returns dark and put the sky tint above the lower reflections.
  const horizon = base + (head - base) * 0.36;
  glass.panel(point(0), point(w), base, horizon, recessed ? t.tires : t.glass, 0.034, t.lancet);
  glass.panel(point(0), point(w), horizon, head, t.lancet, 0.034, tint);
  for (let k = 0; k < floors; k++) {
    const y = base + k * rise;
    panel(0, w, y, y + 0.069, frame, 0.067);
    panel(0, w, y + 0.93, y + 0.976, t.slate, 0.061);
  }
  for (let j = 0; j <= panes; j++) {
    const x = j * w / panes;
    panel(Math.max(0, x - 0.034), Math.min(w, x + 0.034), base, head, frame, 0.078);
  }
  if (!recessed) {
    band(0, w, head - 0.19, head, 0.18, t.slate, -0.19);
    band(0, w, head - 1.74, head - 1.59, 0.14, t.silver);
  }
}

export function mainStreetTower(mass, glass, decks, { ring, top }) {
  const base = 5.28, shoulder = top - 1.64;
  const centre = face(mass, ring[8], ring[9]);
  const [cx, cz] = centre.point(centre.length / 2, -20);
  const lobby = ring.map(([x, z]) => [cx + (x - cx) * 0.88, cz + (z - cz) * 0.88]);
  const entry = towerEntry(ring);
  lobby.splice(3, 0, ...entry);
  mass.block(lobby, { top: base, tone: t.recess, edges: false });
  around(mass, lobby, (f, i) => {
    const w = f.length;
    lights(glass, f, 0.06, w - 0.06, 0.23, base - 0.51, Math.ceil(w / 1.66), t.slate, i);
    f.band(0, w, 3.18, 3.33, 0.14, t.silver);
    if (i === 4) {
      doors(f, w / 2, 1.44, t.silver, 3.18);
      const hood = [f.point(-1.08, 4.7), f.point(w + 1.08, 4.7), f.point(w + 0.36), f.point(-0.36)];
      mass.block(hood, { base: 3.55, top: 3.89, tone: t.slate, edges: false, soffit: true });
      f.band(-1.09, w + 1.09, 3.82, 3.96, 4.76, t.silver, 4.63);
    } else f.band(0, w, 0, 0.26, 0.16, t.slate);
  });
  mass.block(ring, { base: base - 0.56, top: base, tone: t.tires, soffit: true, edges: false });

  // Three faceted projections climb in separate steps. Carry the
  // outside facets round the parapets and close their roofs in plan.
  const west = face(mass, ring[12], ring[13]);
  const peak = top + 1.46;
  const westReturn = 4.21;
  const beam = shoulder - (shoulder - base) / 13;
  const crowns = [
    [ring.slice(4, 8), top],
    [ring.slice(7, 11), peak],
    [[...ring.slice(10, 13), west.point(westReturn)], top],
  ];
  const shell = [];
  around(mass, ring, (f, i) => {
    const { point, length: w, band } = f;
    const head = i >= 7 && i <= 9 ? peak : i >= 4 && i <= 11 ? top : shoulder;
    const tint = i === 8 ? t.windows[0] : t.officeGlass[i % 4];
    const count = i === 2 ? 2 : Math.ceil(w / 6);
    for (let j = 0; j < count; j++) {
      const x = i === 2 ? (j ? w - 1.09 : 1.09) : (j + 0.5) * w / count;
      band(x - 0.42, x + 0.42, 0, base - 0.53, -0.42, t.tires, -1.59);
      f.panel(x - 0.36, x + 0.36, 0.14, base - 0.71, t.slate, -0.4);
    }
    shell.push(ring[i]);
    if (i !== 2 && i !== 12) {
      curtain(glass, f, base, shoulder, head, tint);
      return;
    }
    const l = i === 12 ? westReturn : 2.72, r = l + 2.87;
    const cut = [point(l), point(l, -1.76), point(r, -1.76), point(r)];
    shell.push(...cut);
    curtain(glass, face(mass, ring[i], cut[0]), base, shoulder, i === 12 ? top : head, tint);
    for (let j = 0; j < 3; j++) {
      curtain(glass, face(mass, cut[j], cut[j + 1]), base, beam, beam, t.glass, 12, true);
    }
    curtain(glass, face(mass, cut[3], ring[i + 1]), base, shoulder, head, tint);
    band(l, r, beam, shoulder, 0, t.slate, -1.76);
    curtain(glass, face(mass, cut[0], cut[3]), beam, shoulder, head, tint, 1);
  });
  mass.block(shell, { base, top: shoulder, tone: t.slate, roof: t.roofs[1], edges: false });
  roofSheets(decks, ring, shoulder + 0.024, 8);
  for (const [outline, height] of crowns) {
    mass.block(outline, { base: shoulder, top: height, tone: t.slate, edges: false });
    roofSheets(decks, outline, height + 0.026, 0);
  }
  atlanticBridge(mass, glass);
  // Set the mechanical screen back from the scalloped edge, leaving
  // a lower service terrace towards Bank Street.
  const rear = face(mass, ring[17], ring[18]);
  const screen = rear.rect(-2.8, 24.1, -5.8, -26);
  mass.block(screen, { base: shoulder, top: top + 1.82, tone: t.recess });
  roofSheets(decks, screen, top + 1.85, 0);
  // The roof steps down on both sides of the central service spine.
  const spine = rear.rect(1.7, 19.6, -12.2, -19.6);
  mass.block(spine, { base: top + 1.82, top: top + 2.74, tone: t.slate });
  roofSheets(decks, spine, top + 2.77, 0);
  for (const side of [-7.7, -21.1]) {
    for (let i = 0; i < 4; i++) {
      const a = 1.75 + 4.54 * i;
      rear.band(a, a + 4.1, top + 1.83, top + 2.21, side, t.silver, side - 2.95);
      rear.band(a + 0.22, a + 3.88, top + 2.21, top + 2.26, side - 0.22, t.recess, side - 2.73);
    }
  }
  around(mass, screen, ({ length: w, panel, band }) => {
    for (let i = 0; i < 10; i++) {
      const y = shoulder + 0.35 + i * 0.28;
      panel(0.34, w - 0.34, y, y + 0.12, t.slate, 0.06);
    }
    band(-0.15, w + 0.15, top + 1.66, top + 1.89, 0.15, t.silver, -0.18);
  });
}

// Plume steps down from the red brick Atlantic building to the low
// postal hall, then back up to the pale paired windows at Bank.
export function plumeRow(mass, glass, bricks, decks, { id, ring }) {
  const atlantic = id === 833942974, post = id === 833942973;
  const top = atlantic ? 16.6 : post ? 7.92 : 12.42;
  const tone = atlantic ? t.stationBrick : post ? t.masonry[1] : t.masonry[4];
  mass.block(ring, { top, tone, roof: t.roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.034, 1);
  around(mass, ring, (f, i) => {
    const { length: w, band, point, panel } = f;
    if (w < 2) return;
    brickFace(bricks, point(0), point(w), top, tone);
    const front = atlantic || post ? i === 2 : i === 4 || i === 5;
    const count = post ? (front ? 5 : 4) : atlantic ? Math.round(w / 3.15) : Math.max(2, Math.round(w / 4));
    const pitch = (w - (post ? 1.6 : 0.88)) / count;
    const entrance = front ? Math.floor(count / 2) : -1;
    if (front) {
      const centre = (post ? 0.8 : 0.44) + (entrance + 0.5) * pitch;
      band(0, centre - 1.07, 0, 0.49, 0.09, t.cornice);
      band(centre + 1.07, w, 0, 0.49, 0.09, t.cornice);
    } else band(0, w, 0, 0.49, 0.09, t.cornice);
    band(-0.12, w + 0.12, top, top + 0.44, 0.12, tone, -0.34);
    band(-0.18, w + 0.18, top + 0.44, top + 0.55, 0.18, t.cornice, -0.39);
    if (post) {
      if (i === 0) return;
      // A deep stone cornice bridges the tall, dark entrance bays.
      for (let j = 0; j < count; j++) {
        const x = 0.8 + (j + 0.5) * pitch;
        const door = j === entrance;
        lights(glass, f, x - 1.13, x + 1.13, door ? 0.04 : 0.8, 5.67, 2, t.bronze, j);
        if (door) doors(f, x, 1.08, t.bronze, 3.03);
        band(x - 1.14, x + 1.14, 3.14, 3.31, 0.14, t.bronze);
      }
      for (let j = 0; j <= count; j++) {
        const x = 0.8 + j * pitch;
        band(x - 0.4, x + 0.4, 0.12, 6.29, 0.24, t.precast, -0.05);
        band(x - 0.51, x + 0.51, 5.96, 6.31, 0.33, t.lintel);
      }
      band(-0.25, w + 0.25, 6.26, 7.09, 0.26, t.precast);
      band(-0.49, w + 0.49, 7.09, 7.38, 0.5, t.lintel);
      return;
    }
    const lintel = atlantic ? t.lintel : t.precast;
    const floors = atlantic ? 3 : 2;
    const sharedWall = atlantic && i === 3;
    for (let j = 0; j < count; j++) {
      const x = 0.44 + pitch * (j + 0.5);
      const door = j === entrance;
      const half = pitch / 2 - (atlantic ? 0.46 : 0.3);
      if (!sharedWall) {
        lights(glass, f, x - half, x + half, door ? 0.03 : 0.48, 3.76, atlantic ? 2 : 3, t.bronze, j);
        if (door) doors(f, x, Math.min(half, 1.04), t.bronze, 2.8);
        band(x - half, x + half, 2.81, 2.95, 0.15, t.bronze);
      }
      if (front && !atlantic) {
        const pier = x - pitch / 2;
        band(pier - 0.3, pier + 0.3, 0, top - 0.66, 0.17, tone);
        for (let k = 1; k <= 5; k++) panel(pier - 0.3, pier + 0.3, k * 0.62, k * 0.62 + 0.045, t.cornice, 0.19);
      }
      // Single wide sash with a stepped stone head on Atlantic,
      // slender pairs separated by a brick mullion on Bank.
      for (let k = sharedWall ? 1 : 0; k < floors; k++) {
        const y = 4.91 + 3.65 * k;
        const h = atlantic ? 0.78 : 0.47;
        for (const u of atlantic ? [x] : [x - 0.64, x + 0.64]) {
          lights(glass, f, u - h, u + h, y, y + 2.43, 1, t.bronze, k + j);
          panel(u - h, u + h, y + 1.32, y + 1.41, t.slate, 0.083);
          band(u - h - 0.1, u + h + 0.1, y - 0.13, y, 0.19, lintel);
          if (atlantic) {
            band(u - 0.92, u + 0.92, y + 2.43, y + 2.69, 0.16, t.precast);
            band(u - 0.42, u + 0.42, y + 2.69, y + 2.91, 0.2, lintel);
          }
        }
      }
    }
    band(-0.14, w + 0.14, 3.87, 4.18, 0.16, t.cornice);
    if (atlantic) band(-0.23, w + 0.23, 11.67, 11.89, 0.26, lintel);
    band(-0.18, w + 0.18, top - 1.21, top - 0.84, 0.19, t.precast);
    band(-0.38, w + 0.38, top - 0.84, top - 0.59, 0.4, lintel);
    if (front) {
      for (const x of [0.43, w - 0.43]) {
        band(x - 0.39, x + 0.39, top - 0.59, top + 0.81, 0.2, tone, -0.43);
        band(x - 0.44, x + 0.44, top + 0.81, top + 0.94, 0.26, t.cornice, -0.49);
      }
    }
  });
}
