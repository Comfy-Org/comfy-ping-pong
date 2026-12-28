import { PlaneGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';

// Keep the ridge and the eave at the same stations on the long walls.
// Trim the shingle courses to the surveyed portions of both lines.
// Stations remain in metres, so the pattern stays continuous and does
// not stretch on the last few metres of a row at the edge of the map.
export function rowRoof(shingles, ring, top, interval, rise = 1.78) {
  for (const i of [1, 3]) {
    const a = ring[i], b = ring[(i + 1) % 4];
    const ridge = (p, q) => p.map((v, j) => v * 0.506 + q[j] * 0.494);
    const c = ridge(a, ring[i - 1]), d = ridge(b, ring[(i + 2) % 4]);
    const eave = interval(a, b), peak = interval(c, d);
    if (!eave || !peak) continue;
    const start = Math.max(eave.start / eave.length, peak.start / peak.length);
    const end = Math.min(eave.end / eave.length, peak.end / peak.length);
    if (end <= start) continue;
    const sheet = new PlaneGeometry();
    const { position, uv } = sheet.attributes;
    for (const [j, run] of [eave, peak].entries()) {
      for (const [k, fraction] of [start, end].entries()) {
        const [x, z] = run.point(run.length * fraction);
        position.setXYZ(2 * j + k, x, top + 0.028 + j * rise, z);
        const slope = Math.hypot(edgeFrame(k ? b : a, k ? d : c).length, rise);
        uv.setXY(2 * j + k, fraction * eave.length / 4, j * slope / 2);
      }
    }
    sheet.setIndex([0, 2, 1, 1, 2, 3]);
    sheet.computeVertexNormals();
    shingles.add(sheet);
  }
}

// Each entrance has its own hardware and lower panel. On the courts
// the two leaves meet below a shared hip. Olney has single doors.
export function rowEntry(mass, f, x, paired, paint = t.bronze) {
  const { panel, band, rect } = f;
  for (const s of paired ? [-1, 1] : [1]) {
    const u = paired ? x + 0.69 * s : x;
    const y = paired ? 0.2 : 0.32, head = paired ? 2.29 : 2.19;
    panel(u - 0.39, u + 0.39, y, y + 0.67, t.recess, 0.124);
    panel(u - 0.32, u + 0.32, y + 0.061, y + 0.609, paint, 0.134);
    panel(u - 0.023, u + 0.023, paired ? 1.06 : 1.29, head, t.precast, 0.153);
    panel(u - 0.38, u + 0.38, 1.65, 1.705, t.precast, 0.156);
    const pull = u - s * 0.405;
    panel(pull - 0.039, pull + 0.039, 0.92, 1.18, t.shop, 0.16);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (paired ? 1.39 : 0.79);
    if (paired) band(u - 0.08, u + 0.08, 2.13, 2.51, 0.11, t.bronze);
    const brace = d => rect(u - 0.049, u + 0.049, d, d - 0.118);
    mass.loft(brace(0.137), brace(0.98), 2.21, paired ? 2.68 : 2.75, t.bronze);
  }
  const u = paired ? x : x + 0.88;
  band(u - 0.086, u + 0.086, 1.73, 2.03, 0.17, t.slate);
  panel(u - 0.059, u + 0.059, 1.78, 1.98, t.shop, 0.178);
}

// Overlapping weatherboards follow the surveyed width all the way up
// the gable. The boxed returns meet the long walls' two fascia bands.
export function courtGable(mass, f, top) {
  const { length: w, rect, band } = f;
  const x = w / 2, eave = -0.1, peak = 1.82;
  const course = (h, depth) => {
    const half = x * (peak - h) / (peak - eave);
    return rect(x - half, x + half, depth, 0.025);
  };
  for (let i = 0; i < 9; i++) {
    const h = i * 0.2;
    mass.loft(course(h, 0.108), course(h + 0.2, 0.054), top + h, top + h + 0.2,
      t.precast, { soffit: true });
  }
  band(0, w, top - 0.17, top + 0.035, 0.17, t.lintel);
  for (const side of [-1, 1]) {
    const rake = u => rect(x + side * u - 0.2, x + side * u + 0.2, 0.26, -0.06);
    mass.loft(rake(x), rake(0), top + eave, top + peak, t.lintel, { soffit: true, cap: true });
    const end = x + side * (x - 0.25);
    band(end - 0.55, end + 0.55, top - 0.28, top - 0.1, 0.32, t.lintel, -0.13);
    band(end - 0.58, end + 0.58, top - 0.1, top + 0.04, 0.36, t.bronze, -0.15);
  }
  attic(f, top + 0.35, 0.18);
  band(x - 0.7, x + 0.7, top + 0.065, top + 0.155, 0.29, t.lintel);
  band(x - 0.68, x + 0.68, top + 1.07, top + 1.16, 0.25, t.lintel);
}

export function courtSash({ panel }, x, y, width, height) {
  for (const s of [-1, 1]) {
    const u = x + s * width * 0.25;
    panel(u - 0.021, u + 0.021, y + 0.06, y + height - 0.06, t.lintel, 0.126);
  }
  if (y > 2) return;
  // Narrow foundation vent below the sill.
  panel(x - 0.42, x + 0.42, 0.47, 0.71, t.recess, 0.067);
  for (const h of [0.52, 0.61]) panel(x - 0.37, x + 0.37, h, h + 0.034, t.cornice, 0.081);
}

export function rainPipe({ band, panel }, x, top) {
  band(x - 0.056, x + 0.056, 0.21, top - 0.16, 0.181, t.bronze, 0.056);
  for (const y of [0.42, 3.47, top - 0.52]) panel(x - 0.082, x + 0.082, y, y + 0.068, t.cornice, 0.192);
  band(x - 0.083, x + 0.083, 0.14, 0.26, 0.26, t.slate);
}

export function attic(f, top, depth) {
  const { length: w, panel, band } = f;
  const x = w / 2;
  band(x - 0.61, x + 0.61, top - 0.24, top + 0.76, depth, t.precast);
  panel(x - 0.51, x + 0.51, top - 0.15, top + 0.66, t.recess, depth + 0.01);
  for (let k = 0; k < 6; k++) {
    const y = top - 0.124 + k * 0.131;
    band(x - 0.5, x + 0.5, y, y + 0.07, depth + 0.078, t.lintel, depth);
  }
}
