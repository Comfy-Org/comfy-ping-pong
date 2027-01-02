import { PlaneGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';

// The four short Young Terrace rows in order along Virginia Beach
// Boulevard, starting at Salter. The court walk links the same ends.
export const boulevardRows = [407246884, 407246864, 407247416, 407246889];

// Keep the ridge and the eave at the same stations on the long walls.
// Trim the shingle courses to the surveyed portions of both lines.
// Stations remain in metres, so the pattern stays continuous and does
// not stretch on the last few metres of a row at the edge of the map.
export function rowRoof(shingles, ring, top, interval, rise = 1.78, { clipRafters = false } = {}) {
  for (const i of [1, 3]) {
    const a = ring[i], b = ring[(i + 1) % 4];
    const ridge = (p, q) => p.map((v, j) => v * 0.506 + q[j] * 0.494);
    const c = ridge(a, ring[i - 1]), d = ridge(b, ring[(i + 2) % 4]);
    const eave = interval(a, b), peak = interval(c, d);
    if (!peak || (!eave && !clipRafters)) continue;
    // At the Salter shop the far eave lies entirely outside the
    // circle. Cut both rafters at the border and keep the courses
    // level by measuring the remaining slope back from the ridge.
    const cuts = eave ? null : [interval(a, c), interval(b, d)];
    if (cuts && (peak.start || peak.end < peak.length || cuts.some(cut => !cut))) continue;
    const lower = eave ?? edgeFrame(a, b);
    const start = eave ? Math.max(eave.start / eave.length, peak.start / peak.length) : 0;
    const end = eave ? Math.min(eave.end / eave.length, peak.end / peak.length) : 1;
    if (end <= start) continue;
    const sheet = new PlaneGeometry();
    const { position, uv } = sheet.attributes;
    for (const [j, run] of [lower, peak].entries()) {
      for (const [k, fraction] of [start, end].entries()) {
        const cut = j === 0 && cuts?.[k];
        const height = cut ? cut.start / cut.length : j;
        const [x, z] = cut ? cut.point(cut.start) : run.point(run.length * fraction);
        position.setXYZ(2 * j + k, x, top + 0.028 + height * rise, z);
        const slope = Math.hypot(edgeFrame(k ? b : a, k ? d : c).length, rise);
        uv.setXY(2 * j + k, fraction * lower.length / 4, height * slope / 2);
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

export function courtSash(back, wall, x, y, width, height) {
  for (const s of [-1, 1]) {
    const u = x + s * width * 0.25;
    back.panel(u - 0.021, u + 0.021, y + 0.06, y + height - 0.06, t.lintel, 0.126);
  }
  if (y > 2) return;
  // The vent stays on the outer brick even when the sash is inset.
  wall.panel(x - 0.42, x + 0.42, 0.47, 0.71, t.recess, 0.067);
  for (const h of [0.52, 0.61]) wall.panel(x - 0.37, x + 0.37, h, h + 0.034, t.cornice, 0.081);
}

// The housing authority's Young Terrace exterior shows paired white
// sashes with a broad centre stile. Split each half of the sliding
// sash again, keeping the existing meeting rail and reflected glass.
export function boulevardSash({ panel, band }, x, y, w, h) {
  const l = x - w / 2, r = x + w / 2;
  const frame = t.paint[0];
  for (const u of [l, r]) panel(u - 0.033, u + 0.033, y, y + h, frame, 0.079);
  const stile = w > 1 ? 0.052 : 0.018;
  panel(x - stile, x + stile, y, y + h, frame, 0.141);
  for (const fraction of [0.28, 0.78]) {
    const v = y + fraction * h;
    panel(l, r, v - 0.017, v + 0.017, frame, 0.132);
  }
  band(l - 0.045, r + 0.045, y - 0.051, y + 0.026, 0.204, t.lintel, 0.051);
  panel(l - 0.033, r + 0.033, y + h - 0.04, y + h + 0.03, frame, 0.087);
}

// Dark lower screens and a shallow metal surround in front of the
// painted leaves. Keep the handles on the centre pair of stiles.
export function screenPair(mass, { panel, band, rect }, x) {
  for (const s of [-1, 1]) {
    const u = x + s * 0.69;
    panel(u - 0.422, u + 0.422, 0.2, 0.97, t.tires, 0.144, t.windows[2]);
    for (const d of [u - 0.441, u + 0.441]) {
      band(d - 0.028, d + 0.028, 0.13, 2.394, 0.184, t.slate, 0.082);
    }
    for (const y of [0.13, 0.964, 2.32]) {
      panel(u - 0.429, u + 0.429, y, y + 0.078, t.slate, 0.173);
    }
    const pull = u - s * 0.393;
    panel(pull - 0.056, pull + 0.056, 0.918, 1.188, t.slate, 0.192);
    band(pull - 0.067, pull + 0.067, 1.031, 1.078, 0.213, t.silver, 0.121);

    // Cap each diagonal hip from the outer corner to the short ridge.
    const hip = (offset, d) => rect(x + s * offset - 0.034, x + s * offset + 0.034, d + 0.033, d - 0.041);
    mass.loft(hip(1.69, 1.17), hip(0.83, 0.14), 2.81, 3.383, t.tires, { cap: true });
  }
  band(x - 1.69, x + 1.69, 2.714, 2.802, 1.193, t.tires, 1.126);
}

// A folded gutter runs under the shingle edge. Its outlets kick
// back to the brickwork above the small upstairs windows.
export function courtGutter(mass, { length, rect, band }, top) {
  mass.loft(rect(0, length, 0.408, 0.251), rect(0, length, 0.49, 0.251),
    top - 0.188, top - 0.048, t.tires, { soffit: true });
  band(0, length, top - 0.048, top + 0.016, 0.517, t.bronze, 0.315);
}

export function courtOutlet(mass, f, x, top) {
  const outlet = d => f.rect(x - 0.056, x + 0.056, d, d - 0.125);
  mass.loft(outlet(0.181), outlet(0.427), top - 0.54, top - 0.305, t.bronze);
  f.band(x - 0.071, x + 0.071, top - 0.31, top - 0.184, 0.441, t.tires, 0.29);
  rainPipe(f, x, top - 0.38);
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
