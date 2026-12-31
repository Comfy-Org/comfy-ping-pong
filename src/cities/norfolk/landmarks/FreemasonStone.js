import { FRONTAGE as t } from '../materials.js';
import { gableBrick, gableRakes } from './FreemasonJoinery.js';
import { roofSheets } from './parts.js';
import { bar } from './NorthTrim.js';
import { face, lights } from './StreetFront.js';

// The museum has two kinds of stone: a grey block foundation and
// warmer, rock-faced sandstone framing the door and upper windows.
export function courses(f, l, r, low, high, rows, depth, grey = false) {
  const tones = grey ? [t.cornice, t.precast] : [t.stone, t.masonry[1]];
  const h = (high - low) / rows;
  const count = Math.max(1, Math.round((r - l) / (h * 1.58)));
  const w = (r - l) / count;
  for (let j = 0; j < rows; j++) {
    const y = low + h * j;
    const shift = j % 2 && count > 1 ? 0.5 : 0;
    for (let i = 0; i < count + shift; i++) {
      const a = Math.max(l, l + (i - shift) * w);
      const b = Math.min(r, l + (i + 1 - shift) * w);
      const k = (i * 7 + j * 3) % 5;
      f.band(a + 0.011, b - 0.011, y + 0.012, y + h - 0.012, depth - k * 0.009, tones[k < 2 ? 1 : 0]);
    }
  }
}

// Run a series of horizontal cuts up the arch. The inner and outer
// curves use the same elevations, so the ring keeps its width over
// the crown. Extend the soffit all the way back to the recessed doors.
function arch(mass, f, x, y, r, width, depth, back, glass) {
  const radius = r + width;
  const size = (radius, h) => Math.sqrt(Math.max(0, radius * radius - h * h));
  const strip = (h, sign) => {
    const a = size(r, h), b = size(radius, h);
    return f.rect(x + (sign < 0 ? -b : a), x + (sign < 0 ? -a : b), depth, back);
  };
  const pane = h => {
    const w = size(r, h);
    return [f.point(x - w, 0.074), f.point(x + w, 0.074)];
  };
  const steps = r < 0.6 ? 5 : 9;
  const height = j => j < steps ? r * Math.sin(j * Math.PI / (2 * steps)) : r + width * (j - steps) / 3;
  for (let i = 0; i < steps + 3; i++) {
    const a = height(i), b = height(i + 1);
    for (const sign of [-1, 1]) mass.loft(strip(a, sign), strip(b, sign), y + a, y + b, t.stone);
    if (glass && i < steps) glass.loft(pane(a), pane(b), y + a, y + b, t.windows[1]);
  }
  // Radial joints and an inset bronze lining behind the stone.
  const count = steps * 2 - 1;
  for (let i = 1; i < count; i++) {
    const a = i * Math.PI / count;
    const at = d => [x + d * Math.cos(a), y + d * Math.sin(a)];
    bar(mass, f, ...at(r), ...at(radius), 0.023, depth + 0.01, t.masonry[2]);
  }
}

// Round heads over the single broad sash, the three top lights
// and the return. The straight transom sits on the spring line.
export function roundLight(mass, glass, f, x, r, sill, spring, rim) {
  lights(glass, f, x - r, x + r, sill, spring, 1, t.bronze);
  arch(mass, f, x, spring, r, rim, 0.194, 0.026, glass);
  f.band(x - r, x + r, spring - 0.059, spring + 0.027, 0.119, t.bronze);
  f.band(x - r - rim, x + r + rim, sill - 0.131, sill, 0.205, t.stone);
  for (const s of [-1, 1]) {
    const u = x + s * (r + rim / 2);
    f.band(u - rim / 2, u + rim / 2, sill, spring, 0.152, t.stone);
    f.band(u - rim * 0.61, u + rim * 0.61, spring - 0.138, spring, 0.238, t.masonry[1]);
  }
}

// The stair climbs back into the wall, leaving the brick walk open
// between the stone cheeks and the curb. Keep the existing door axis.
export function stoneEntry(mass, glass, f, broadSash = true) {
  const { length: w, band, rect, point } = f;
  const x = w / 2, r = 1.136, y = 3.16, depth = 1.79;
  const outer = r + 0.39;
  const door = face(mass, point(0, -depth), point(w, -depth));
  arch(mass, f, x, y, r, outer - r, 0.302, -depth);
  // Spandrels close the front wall around the curved opening.
  for (const sign of [-1, 1]) {
    const section = a => {
      const u = outer * Math.cos(a);
      return rect(sign < 0 ? 0 : x + u, sign < 0 ? x - u : w, 0.061, -depth);
    };
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
      mass.loft(section(a), section(b), y + outer * Math.sin(a), y + outer * Math.sin(b), t.masonry[1]);
    }
    // Break the solid shoulders into shorter rusticated courses
    // where the ring of wedge stones narrows towards the crown.
    for (let j = 0; j < 4; j++) {
      const a = y + j * outer / 4, b = a + outer / 4;
      const radius = h => Math.sqrt(Math.max(0, outer ** 2 - (h - y) ** 2));
      const edge = h => sign < 0 ? rect(0.017, x - radius(h), 0.166, 0.054)
        : rect(x + radius(h), w - 0.017, 0.166, 0.054);
      mass.loft(edge(a + 0.01), edge(b - 0.01), a + 0.01, b - 0.01, t.stone, { cap: true });
    }
    const l = sign < 0 ? 0 : x + r, h = sign < 0 ? x - r : w;
    band(l, h, 0, y, 0.07, t.masonry[2], -depth);
    courses(f, l, h, 1.57, y, 5, 0.212);
    band(l, h, y - 0.172, y, 0.328, t.stone);
    const pier = x + sign * (r + 0.215);
    band(pier - 0.227, pier + 0.227, 0, 1.62, 0.616, t.cornice, -1.03);
    courses(f, l, h, 0.02, 1.51, 4, 0.633, true);
    band(l - 0.037, h + 0.037, 1.51, 1.63, 0.662, t.precast, -0.02);
    const leaf = x + sign * 0.52;
    door.band(leaf - 0.515, leaf + 0.515, 1.08, y, 0.036, t.bronze);
    lights(glass, door, leaf - 0.409, leaf + 0.409, 1.96, y, 1, t.bronze);
    for (const u of [leaf - 0.405, leaf + 0.405]) door.band(u - 0.036, u + 0.036, 1.12, y, 0.12, t.masonry[2]);
    for (const h of [1.22, 1.58, 1.91]) door.band(leaf - 0.451, leaf + 0.451, h, h + 0.064, 0.18, t.masonry[2]);
    const handle = x + sign * 0.13;
    door.band(handle - 0.034, handle + 0.034, 1.81, 2.1, 0.219, t.shop, 0.116);
  }
  door.band(x - r, x + r, y, y + r, 0.046, t.bronze);
  arch(mass, door, x, y, r - 0.157, 0.146, 0.153, 0.061, glass);
  door.band(x - 0.057, x + 0.057, 1.08, y + r - 0.08, 0.17, t.bronze);
  for (let j = 0; j < 6; j++) {
    band(x - r, x + r, 0, 0.186 * (j + 1), 0.644 - j * 0.276, t.cornice, -depth);
  }
  const crown = y + outer;
  band(0, w, crown, 5.61, 0.049, t.masonry[2], -depth);
  courses(f, 0, w, crown, 5.61, 3, 0.167);
  band(0, w, 5.55, 5.68, 0.231, t.stone);
  if (broadSash) roundLight(mass, glass, f, x, 0.976, 5.71, 7.074, 0.39);
  return [point(0, -depth), point(w, -depth)];
}

export function gable(mass, brick, decks, f, depth, eave, rise, red, back) {
  const { length: w, rect, point } = f;
  const x = w / 2, peak = eave + rise;
  const span = r => rect(x - r, x + r, 0, -depth);
  mass.loft(span(x), span(0.034), eave, peak, red, { cap: true, soffit: true });
  for (const end of back ? [f, face(mass, point(w, -depth), point(0, -depth))] : [f]) {
    gableBrick(brick, end, x, x, eave, rise, red, 0.028);
    const rake = gableRakes(mass, end, x, x, eave, peak);
    rake(-0.067, 0.073, 0.143, -0.13, t.masonry[2]);
    rake(0.073, 0.157, 0.162, -0.18, t.stone);
  }
  for (const s of [-1, 1]) {
    const edge = x + s * x;
    const pitch = rect(Math.min(edge, x), Math.max(edge, x), -0.048, -depth + 0.048);
    roofSheets(decks, pitch, eave + 0.069, s < 0 ? 3 : 1, 0.59, rise / x);
  }
  f.band(x - 0.085, x + 0.085, peak - 0.023, peak + 0.132, 0.057, t.patina, -depth);
}
