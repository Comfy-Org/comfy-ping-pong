import { CylinderGeometry } from 'three';
import { FRONTAGE } from '../materials.js';

const { bronze, cornice, lintel, patina, precast, silver, slate } = FRONTAGE;

// Follow the splay of the brick all the way to the door frame. Keep
// the toe inside the existing sill line and roll the cap back to the
// face of the brick, leaving a narrow shadow under the first course.
export function pierBase(mass, f, side, jamb, porch) {
  const footprint = (inset, projection) => {
    const at = (x, d) => f.point(side * x, d);
    const ring = [at(jamb + inset, projection), at(5.44 - inset, projection),
      at(5.44 - inset, -porch), at(3.39 + inset, -porch)];
    return side > 0 ? ring : ring.reverse();
  };
  const foot = footprint(0, 0.25), bed = footprint(0.024, 0.219);
  const face = footprint(0.012, 0.236), cap = footprint(0, 0.254);
  const top = footprint(0.026, 0.213);
  mass.loft(foot, foot, 0, 0.076, slate);
  mass.loft(foot, bed, 0.076, 0.108, cornice);
  mass.loft(bed, bed, 0.108, 0.51, slate);
  mass.loft(face, face, 0.121, 0.46, precast, { cap: true, soffit: true });
  mass.loft(cap, cap, 0.477, 0.525, lintel, { soffit: true });
  mass.loft(cap, top, 0.525, 0.575, cornice, { cap: true });
}

// Cut the metal saddles between the projecting stiles. Feather the
// outer lip into the paving and stop the grip ribs short of each end.
export function doorSills(mass, { band, rect }, porch) {
  const pitch = 3.4 / 3, back = 0.16 - porch;
  for (let i = -2; i < 2; i++) {
    const l = i * pitch + (i % 2 ? 0.05 : 0.077);
    const r = (i + 1) * pitch - (i % 2 ? 0.077 : 0.05);
    const saddle = d => rect(l, r, back + d, back);
    mass.loft(saddle(0.265), saddle(0.198), 0, 0.023, silver, { cap: true });
    for (const offset of [0.074, 0.113, 0.152]) {
      band(l + 0.028, r - 0.028, 0.023, 0.026, back + offset, slate, back + offset - 0.014);
    }
  }
}

// A tall lantern at each entrance jamb and a short matching one
// at the upper window. The diffusers share the existing lamp batch.
// Half-round metal hoods return to the plate against the brick.
function lantern(mass, lamps, f, x, wall, y, height, r) {
  const { band, point } = f;
  const back = wall + 0.054, bottom = y - height / 2, top = y + height / 2;
  const plate = r + 0.06;
  band(x - plate, x + plate, bottom - 0.14, top + 0.14, back, slate, wall);
  const drum = radius => Array.from({ length: 13 }, (_, i) => {
    const angle = Math.PI * i / 12;
    return point(x - radius * Math.cos(angle), back + radius * Math.sin(angle));
  });
  const [u, v] = point(x, back);
  lamps.add(new CylinderGeometry(r, r, height, 24), u, y, v);
  const lip = drum(r + 0.034), neck = drum(r - 0.037);
  mass.loft(neck, lip, bottom - 0.13, bottom - 0.046, patina, { soffit: true });
  mass.loft(lip, lip, bottom - 0.046, bottom + 0.012, bronze, { cap: true });
  mass.loft(lip, lip, top - 0.012, top + 0.046, bronze, { soffit: true });
  mass.loft(lip, neck, top + 0.046, top + 0.14, patina, { cap: true });
  for (const sign of [-1, 1]) {
    const rail = x + sign * r * 0.83;
    band(rail - 0.015, rail + 0.015, bottom, top, back + r * 0.7, bronze, back);
  }
}

export function porchLights(mass, lamps, f, front, jamb) {
  for (const side of [-1, 1]) {
    const c = side * 4.6;
    lantern(mass, lamps, f, c, 0.22, 2.01, 1.41, 0.186);
    lantern(mass, lamps, f, c, front, 8.05, 0.48, 0.254);
    // Centre the recessed lenses on the two door pairs, one per
    // coffer on each side of the brick face.
    for (const d of [-1.17, (front - 0.4) / 2]) {
      const x = side * jamb / 2;
      const [u, v] = f.point(x, d);
      const ring = r => Array.from({ length: 16 }, (_, i) => {
        const a = Math.PI * i / 8;
        return f.point(x + r * Math.cos(a), d - r * Math.sin(a));
      });
      mass.loft(ring(0.157), ring(0.185), 3.853, 3.89, slate, { soffit: true });
      lamps.add(new CylinderGeometry(0.113, 0.113, 0.017, 16), u, 3.854, v);
    }
  }
}
