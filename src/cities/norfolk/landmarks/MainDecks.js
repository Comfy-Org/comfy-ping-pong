// The hotel survey includes its Plume Street parking wing. Set the
// ramps and the two dropped kerbs out from the same mapped door axes.
import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';
import { sidewalkCurb } from '../PlazaApproach.js';

const half = 3.92;
export const plumeDrives = [612811019, 612811018];
const first = 6.46, rise = 3.26, roof = first + rise * 4;

// The two drive nodes are slightly behind the corner chord. Recess the
// lower wall under the deck edge so both thresholds stay in the survey.
function facade(mass, ring) {
  const edge = edgeFrame(ring[9], ring[12]);
  return face(mass, edge.point(0, -0.38), edge.point(edge.length, -0.38));
}

// Split the outline at the setback on the east. The short jog opposite
// stays on the parking wing, leaving the ballroom a single rear wall.
export function mainDecks({ mass, formwork }, glass, ring) {
  const west = edgeFrame(ring[6], ring[7]);
  const joint = west.point(west.length - 18.3);
  const outline = [joint, ...ring.slice(7, 10), ...ring.slice(12, 15)];
  const front = facade(mass, ring);
  const { point, band, length: w, rect } = front;
  const left = edgeFrame(ring[9], ring[10]).length, right = w - edgeFrame(ring[11], ring[12]).length;

  // The head spans both recessed lanes. Keep the dark return and the
  // centre divider behind the pavement, under the projecting fascia.
  const cut = x => [point(x - half), point(x - half, -10), point(x + half, -10), point(x + half)];
  const westEnd = [...outline.slice(0, 3), point(0)];
  const eastEnd = [point(w), ...outline.slice(5)];
  const base = [...westEnd, ...cut(left), ...cut(right), ...eastEnd];
  mass.block(base, { top: 3.54, tone: t.recess });
  mass.block([...westEnd, ...eastEnd], { base: 3.54, top: first - 0.36, tone: t.slate, soffit: true });
  for (const x of [left, right]) {
    band(x - half, x + half, 0, 0.035, 0, t.roofs[1], -10);
    band(x - half, x + half, 0.035, 3.54, -9.8, t.tires, -10);
    band(x - 0.24, x + 0.24, 0, 3.54, -0.38, t.cornice, -5.8);
    band(x - half, x + half, 3.54, 5.6, 0.42, t.roofs[1]);
    band(x - half, x + half, 3.43, 3.54, 0.37, t.recess, -9.8);
    for (const d of [-0.58, -3.12, -6.46]) {
      band(x - half, x + half, 3.23, 3.43, d, t.slate, d - 0.44);
    }
    band(x - half - 0.36, x + half + 0.36, 3.54, 3.83, 1.12, t.slate);
    band(x - half - 0.36, x + half + 0.36, 3.83, 3.9, 1.17, t.silver);
  }
  // Translucent grilles in the wider service bays between the returns.
  for (const [a, b] of [[0, left - half], [left + half, right - half], [right + half, w]]) {
    band(a, b, 0, 5.63, 0.075, t.roofs[1]);
    brickFace(formwork, point(a, 0.075), point(b, 0.075), 5.63, t.roofs[1], 0, { scale: 2.24 });
    if (b - a < 4) continue;
    const count = Math.floor((b - a) / 5);
    for (let j = 0; j < count; j++) {
      const x = a + (j + 0.5) * (b - a) / count;
      const f = face(mass, point(x - 2.13, 0.08), point(x + 2.13, 0.08));
      lights(glass, f, 0, f.length, 0.18, 5.1, 5, t.cornice);
      for (let k = 1; k < 6; k++) f.band(0, f.length, k * 0.85, k * 0.85 + 0.085, 0.13, t.silver);
    }
  }

  // Daylight between the structural bays, with the inner piers visible
  // behind the guard walls. Leave an opening for the final sloping run.
  const ramp = rect(8, 36, -14, -20);
  for (let k = 0; k <= 4; k++) {
    const y = first + rise * k;
    mass.block(outline, { base: y - 0.36, top: y, tone: t.cornice, roof: t.roofs[1],
      holes: k === 4 ? [ramp.slice().reverse()] : [], soffit: true, edges: false });
  }
  mass.loft(rect(7.85, 8, -14, -20), rect(35.85, 36, -14, -20), roof - rise, roof, t.roofs[0]);
  for (const d of [14, 20]) {
    const rail = x => rect(x - 0.19, x, -d + 0.1, -d - 0.1);
    mass.loft(rail(8), rail(36), roof - rise + 0.84, roof + 0.84, t.lintel);
    band(8, 36, roof - 0.36, roof + 0.84, -d + 0.11, t.cornice, -d - 0.11);
  }
  for (const x of [6, 15, 24, 33, 41]) {
    for (const d of [6, 24, 32]) band(x, x + 0.56, first, roof, -d, t.cornice, -d - 0.64);
  }
  around(mass, outline, (f, i) => {
    if (i === outline.length - 1) return;
    const width = f.length;
    const n = Math.ceil(width / 8.1);
    if (i !== 3) {
      const a = i === 4 ? 0.39 : 0, b = i === 2 ? width - 0.39 : width;
      brickFace(formwork, f.point(a), f.point(b), first - 0.36, t.roofs[1], 0, { scale: 2 });
    }
    // Set the dark inner spandrel back behind the outer row of piers.
    if (width > 6) {
      for (let k = 0; k < 4; k++) {
        const y = first + k * rise;
        f.panel(2.4, width - 2.4, y, y + rise - 0.36, t.slate, -4.7, t.tires);
      }
    }
    f.band(0, width, first - 0.92, first, 0.17, t.slate);
    for (let k = 0; k <= 4; k++) {
      const y = first + rise * k;
      f.band(0, width, y - 0.24, y + 0.78, 0.08, t.cornice, -0.22);
      f.band(0, width, y + 0.78, y + 0.92, 0.13, t.lintel, -0.24);
    }
    for (let j = 0; j < n; j++) {
      const x = width * j / n;
      f.band(x, x + 0.54, first, roof, -0.08, t.precast, -0.82);
    }
  });

  // Roof stalls stop at the ramp head and the two offset stair cores.
  for (const d of [1, 26]) {
    for (let j = 0; j <= 11; j++) band(8 + j * 2.72, 8.1 + j * 2.72, roof, roof + 0.024, -d, t.lintel, -d - 5);
  }
  for (const [x, d, h] of [[1.22, 0.62, 3.47], [39.1, 30, 2.73]]) {
    const shaft = rect(x, x + 5.94, -d, -d - 7.38);
    mass.block(shaft, { base: first, top: roof + h, tone: t.cornice });
    around(mass, shaft, (f, i) => {
      brickFace(formwork, f.point(0), f.point(f.length), roof + h, t.lintel, first, { scale: 2 });
      if (i !== 0 && i !== 2) return;
      lights(glass, f, 1.16, f.length - 1.16, first, roof + h - 0.37, 3, t.slate);
    });
    band(x - 0.27, x + 6.21, roof + h, roof + h + 0.28, 0.27 - d, t.slate, -d - 7.65);
  }
  return { halls: [...ring.slice(0, 7), joint, ...ring.slice(14)], roof };
}

// Plume narrows at the library. Follow both gutter slopes through the
// paired curb cuts. The concrete through walk stays level over the brick.
export function plumeAprons({ buildings, roads }, { promenade, borders }, mass, kerbs, asphalt) {
  const ring = buildings.find(b => b.id === 408470351).ring;
  const front = facade(mass, ring);
  const line = x => {
    const slope = x < -121.9 ? 2.3 / 24.6 : 1.46 / 18.56;
    return [x, 743.55 - slope * (x + 121.9)];
  };
  const edge = (a, b) => {
    const stations = [a, b].map(x => d => [x, line(x)[1] + d]);
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  };
  let start = -146.5;
  for (const [j, id] of plumeDrives.entries()) {
    const door = ring[10 + j];
    const drive = roads.find(r => r.id === id);
    const centre = drive.pts[1][0];
    const offset = edgeFrame(ring[9], door).length;
    const limit = half + 1.26;
    edge(start, centre - limit);
    start = centre + limit;
    const left = line(centre - limit), right = line(centre + limit);
    const mouth = [left, [centre - half - 0.46, left[1] + 0.18],
      [centre - half, left[1] + 0.5], [centre + half, right[1] + 0.5],
      [centre + half + 0.46, right[1] + 0.18], right];
    asphalt.shape([...mouth, [right[0], right[1] - 1], [left[0], left[1] - 1]]);
    promenade.shape([...mouth, front.point(offset + half, -0.4), front.point(offset - half, -0.4)]);
    for (const side of [-1, 1]) {
      const run = side < 0 ? mouth.slice(0, 3) : mouth.slice(3).reverse();
      kerbs.ribbon([...run, front.point(offset + side * half)], 0.34, false);
    }
  }
  return line(start);
}
