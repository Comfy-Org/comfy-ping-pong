import { CircleGeometry, CylinderGeometry, InstancedMesh, Matrix4, PlaneGeometry } from 'three';
import { FRONTAGE, flagColors, parkingConcrete } from '../materials.js';
import { casting } from '../props/Casting.js';
import { STREET } from './Podium.js';
import { bar, roundel } from './NorthTrim.js';
import { face } from './StreetFront.js';

const { cornice, lintel, patina, precast, recess, roofs, silver, slate } = FRONTAGE;

// A pair of aggregate flags, a border under the columns and two
// replaceable warning plates. Repeat one casting along the island.
function boardingPanel(half, pitch) {
  const pieces = [];
  const strip = (l, r, a, b, y, tone) => {
    const plane = new PlaneGeometry(r - l, b - a).rotateX(-Math.PI / 2);
    pieces.push([plane.translate((l + r) / 2, y, (a + b) / 2), tone]);
  };
  const tactile = flagColors[3], rubber = FRONTAGE.paint[3];
  const boss = new CylinderGeometry(0.016, 0.026, 0.007, 6, 1, true);
  const cap = new CircleGeometry(0.016, 6, Math.PI / 2).rotateX(-Math.PI / 2);
  cap.setIndex([1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 6]);
  const fixing = cap.clone().scale(0.56, 1, 0.56);
  strip(-half, half, 0, pitch, 0.002, recess);
  for (const sign of [-1, 1]) {
    const course = (u, w, a, b, tone) => strip(sign * u - w / 2, sign * u + w / 2, a, b, 0.006, tone);
    course(0.58, 1.14, 0.008, pitch - 0.008, FRONTAGE.paint[5]);
    for (let i = 0; i < 6; i++) {
      course(1.344, 0.35, i * pitch / 6 + 0.007, (i + 1) * pitch / 6 - 0.007, FRONTAGE.brick[i % 3]);
    }
    // The yellow line follows the track lip, outside the red tiles.
    course(1.558, 0.063, 0.008, pitch - 0.008, lintel);
    course(half - 0.037, 0.074, 0, pitch, FRONTAGE.studioPaint[2]);
    // Return the nosing down the island face. The face joints follow
    // the flags on both grades, disappearing below the ramp toes.
    const riser = (bottom, top, gap, depth, tone) => {
      const plane = new PlaneGeometry(pitch - gap, top - bottom).rotateY(sign * Math.PI / 2);
      pieces.push([plane.translate(sign * (half + depth), (bottom + top) / 2, pitch / 2), tone]);
    };
    riser(-0.28, 0.002, 0, 0.002, recess);
    riser(-0.27, -0.094, 0.02, 0.005, roofs[2]);
    riser(-0.073, 0.006, 0.024, 0.008, precast);
    const center = half - 0.26, edge = sign * center;
    for (let j = 0; j < 2; j++) {
      const a = j * pitch / 2, b = a + pitch / 2;
      course(center, 0.366, a + 0.004, b - 0.004, tactile);
      for (const dx of [-0.157, 0.157]) {
        for (const z of [a + 0.029, b - 0.029]) {
          pieces.push([fixing.clone().translate(edge + dx, 0.008, z), silver]);
        }
      }
      for (let k = 0; k < 7; k++) {
        const z = a + (k + 0.5) * (b - a) / 7;
        for (const dx of [-0.135, -0.045, 0.045, 0.135]) {
          pieces.push([boss.clone().translate(edge + dx, 0.0095, z), rubber],
            [cap.clone().translate(edge + dx, 0.013, z), tactile]);
        }
      }
    }
  }
  return casting(pieces);
}

// End the last panel precisely at each change of grade. Shear along
// the mapped track axis so the joints stay square across both ramps.
export function boardingSurface(at, first, last, run, rise, half) {
  const stops = [first, first + run, last - run, last];
  const heights = [0, rise, rise, 0];
  const counts = [3, 34, 3], pitch = run / counts[0];
  const panels = new InstancedMesh(boardingPanel(half, pitch), parkingConcrete(), counts.reduce((a, b) => a + b));
  const matrix = new Matrix4();
  let index = 0;
  counts.forEach((count, i) => {
    const dz = (stops[i + 1] - stops[i]) / count, dy = (heights[i + 1] - heights[i]) / count;
    for (let j = 0; j < count; j++) {
      const z = stops[i] + j * dz, [x] = at(0, z);
      matrix.set(1, 0, (at(0, z + dz)[0] - x) / pitch, x,
        0, 1, dy / pitch, STREET + heights[i] + j * dy,
        0, 0, dz / pitch, z,
        0, 0, 0, 1);
      panels.setMatrixAt(index++, matrix);
    }
  });
  panels.name = 'Monticello boarding flags and tactile edges';
  panels.receiveShadow = true;
  return panels;
}

// Frame a round louvred vent under the rake. The projecting bands
// follow the standing seams back to the two folded eaves.
function pediment(mass, f, h) {
  const { band } = f;
  band(-1.91, 1.91, h + 3.716, h + 3.785, 0.21, silver, 0.14);
  band(-1.77, 1.77, h + 3.81, h + 3.889, 0.153, lintel);
  for (const side of [-1, 1]) {
    bar(mass, f, side * 1.85, h + 3.85, 0, h + 4.87, 0.107, 0.171, lintel);
    bar(mass, f, side * 1.52, h + 3.89, 0, h + 4.73, 0.045, 0.058, cornice);
    for (let j = 0; j < 6; j++) {
      const x = side * (0.44 + j * 0.169);
      band(x - 0.011, x + 0.011, h + 3.89, h + 4.7 - Math.abs(x) * 0.55, 0.017, cornice);
    }
  }
  const y = h + 4.224;
  roundel(mass, f, 0, y, 0.31, 0.068, cornice, 20);
  roundel(mass, f, 0, y, 0.278, 0.104, lintel, 20);
  roundel(mass, f, 0, y, 0.223, 0.115, recess, 20);
  for (let i = -2; i <= 2; i++) {
    const w = Math.sqrt(0.218 ** 2 - (i * 0.078) ** 2);
    band(-w, w, y + i * 0.078 - 0.019, y + i * 0.078 + 0.019, 0.151, patina, 0.108);
  }
}

// Pendant lights flank the aisle. Turn the rounded diffuser, its
// rolled lip and the short suspension stem in the shelter batch.
function pendant(mass, at, x, z, rise) {
  const ring = r => Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5;
    return at(x + r * Math.cos(angle), z + r * Math.sin(angle));
  });
  const opal = flagColors[4];
  let lower = ring(0.045), base = 2.81;
  for (const [top, r, tone] of [
    [2.85, 0.118, opal], [2.92, 0.15, opal], [3.01, 0.146, opal],
    [3.08, 0.11, opal], [3.11, 0.11, silver], [3.16, 0.041, slate],
    [3.43, 0.027, slate], [3.49, 0.092, silver],
  ]) {
    const upper = ring(r);
    mass.loft(lower, upper, rise + base, rise + top, tone, { soffit: base === 2.81 });
    lower = upper;
    base = top;
  }
}

// The white column jackets have a bevel above the plinth and a
// matching flare under the capital. Keep the pipe side unobstructed.
function jacket(mass, at, box, x, z, rise) {
  const square = r => [at(x - r, z - r), at(x + r, z - r), at(x + r, z + r), at(x - r, z + r)];
  const bevel = (a, b, y, top) => mass.loft(square(a), square(b), rise + y, rise + top, lintel);
  bevel(0.218, 0.186, 0.16, 0.207);
  box(x, z, 0.386, 0.386, 0.285, 0.047, lintel);
  box(x, z, 0.346, 0.346, 0.332, 0.105, FRONTAGE.paint[5]);
  bevel(0.173, 0.144, 0.437, 0.482);
  for (const dx of [-0.129, 0.129]) {
    for (const dz of [-0.129, 0.129]) box(x + dx, z + dz, 0.054, 0.054, 0.451, 2.218, FRONTAGE.paint[0]);
  }
  bevel(0.144, 0.169, 2.64, 2.679);
  box(x, z, 0.338, 0.338, 2.679, 0.089, FRONTAGE.paint[5]);
  box(x, z, 0.366, 0.366, 2.768, 0.044, lintel);
  bevel(0.144, 0.18, 3.01, 3.09);
}

export function shelterTrim(mass, at, start, end, rise) {
  const across = z => face(mass, at(0, z), at(1, z));
  pediment(mass, across(start - 0.47), rise);
  pediment(mass, face(mass, at(0, end + 0.47), at(-1, end + 0.47)), rise);
  const pitch = (end - start) / 4;
  const box = (x, z, w, d, y, h, tone) =>
    across(z).band(x - w / 2, x + w / 2, rise + y, rise + y + h, d / 2, tone, -d / 2);

  // Slatted soffits, recessed light trays and diagonal knee braces.
  // Each tray stays above the bottom of the existing crossbeams.
  for (let j = 0; j < 4; j++) {
    const z = start + (j + 0.5) * pitch;
    for (let i = -5; i <= 5; i++) {
      box(i * 0.214, z, 0.203, pitch - 0.19, 3.488, 0.046, precast);
    }
    for (const x of [-0.856, 0.856]) pendant(mass, at, x, z, rise);
    box(0, z, 0.44, 2.21, 3.412, 0.082, slate);
    box(0, z, 0.375, 2.12, 3.373, 0.044, silver);
    box(0, z, 0.293, 2.04, 3.353, 0.026, lintel);
    for (const d of [-0.93, 0, 0.93]) box(0, z + d, 0.34, 0.036, 3.34, 0.04, silver);
  }
  for (let j = 0; j <= 4; j++) {
    const z = start + j * pitch;
    for (const sign of [-1, 1]) {
      const x = sign * 1.36;
      bar(mass, across(z), sign * 1.226, rise + 2.742, sign * 0.67, rise + 3.253, 0.114, 0.057, lintel);
      jacket(mass, at, box, x, z, rise);
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * 1.36, z = (start + end) / 2;
    box(sign * 1.85, z, 0.16, end - start + 1.31, 3.639, 0.083, patina);
    box(sign * 1.913, z, 0.061, end - start + 1.32, 3.718, 0.093, silver);
    // Feed the eaves into the outside faces of the end columns.
    // The shoes and straps fit within the width of the plinth.
    for (const t of [start, end]) {
      const pipe = x + sign * 0.184;
      box(pipe, t, 0.063, 0.085, 0.45, 2.69, patina);
      for (const y of [0.59, 1.67, 2.58]) box(pipe, t, 0.072, 0.118, y, 0.045, silver);
      bar(mass, across(t), pipe, rise + 3.09, sign * 1.85, rise + 3.64, 0.089, 0.044, patina);
      box(sign * 1.85, t, 0.182, 0.218, 3.554, 0.13, patina);
    }
    // Set the glazing beads and clamps out from the actual clear
    // openings. The end posts take up more room than the mullions.
    const a = start + (sign < 0 ? 1 : 2) * pitch;
    for (let i = 0; i < 4; i++) {
      const l = a + i * pitch / 4 + (i === 0 ? 0.143 : 0.043);
      const r = a + (i + 1) * pitch / 4 - (i === 3 ? 0.143 : 0.043);
      const u = (l + r) / 2;
      for (const t of [l, r]) box(x, t, 0.07, 0.043, 0.35, 2.74, silver);
      for (const y of [0.36, 1.048, 1.16, 2.468, 2.58, 3.058]) {
        box(x, u, 0.072, r - l, y, 0.022, slate);
      }
      for (const y of [1.36, 1.471]) box(x, u, 0.045, r - l - 0.045, y, 0.044, silver);
      for (const y of [0.36, 2.415]) {
        box(x, u, 0.09, 0.088, y, 0.075, slate);
        box(x, u, 0.102, 0.033, y + 0.022, 0.031, silver);
      }
    }
  }
}
