import { FRONTAGE } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, face, lights } from './StreetFront.js';
import { accessLid } from './GranbyArts.js';
import { hallJoints } from './GranbyHall.js';
import { doors } from './NorthTrim.js';

const { bronze, cornice, lintel, masonry, paint, precast, slate, tires } = FRONTAGE;

// The three shopfronts and their sidewalk aprons share two party
// walls. The last storefront turns in to meet the gallery at Wilson.
export function shopLine(ring) {
  const [start, corner, end] = ring.slice(-3);
  const { length, point } = edgeFrame(start, corner);
  return [start, point(length * 0.54), point(length * 0.77), edgeFrame(corner, end).point(0, -1.18)];
}

// Continue the shop joints out to both brick margins of the through
// walk. Project its two bends and the curb back onto the frontage.
export function workshopAprons({ buildings, paths, roads }, { landings }, mass) {
  const ring = buildings.find(b => b.id === 407402935).ring;
  const path = paths.find(p => p.id === 1272229002);
  const road = roads.find(r => r.id === 47973198);
  const [, , ne, se] = buildings.find(b => b.id === 407402862).ring;
  shopAprons(path, road, [ne, se], landings, mass);
  shopAprons(path, road, shopLine(ring), landings, mass);
}

function shopAprons(path, road, [start, a, b, end], landings, mass) {
  const { point } = edgeFrame(start, a);
  const [x, z] = start, [u, v] = point(1);
  const station = ([px, pz]) => [(px - x) * (u - x) + (pz - z) * (v - z),
    (px - x) * (v - z) - (pz - z) * (u - x)];
  const line = pts => {
    const nodes = pts.map(station).reverse();
    return s => {
      const i = nodes.findIndex(([t]) => t >= s);
      const [l, p] = nodes[i - 1], [r, q] = nodes[i];
      return p + (s - l) * (q - p) / (r - l);
    };
  };
  const walk = line(path.pts), street = line(road.pts);
  // The hall is straight. The workshops beyond it turn back into
  // the Wilson corner on the far side of the last party wall.
  const [first] = station(a);
  let joints = [...hallJoints, first], wall = () => 0, margin = 0.32, cover;
  if (end) {
    const [second] = station(b), [last, inset] = station(end);
    joints = [first / 3, first * 2 / 3, first, second, last];
    wall = s => (s <= second ? 0 : inset * (s - second) / (last - second)) - 0.04;
    margin = 0.51;
    cover = second;
  }
  for (const outer of [false, true]) {
    // Finish the verge at the curb drop, beyond the corner window
    // but short of the pedestrian crossing at the end of the block.
    const extend = outer && !end;
    let from = extend ? -2.74 : 0;
    for (const to of extend ? [0, ...joints] : joints) {
      const width = to - from, mid = (from + to) / 2;
      const back = outer ? s => walk(s) + path.width / 2 : wall;
      const front = outer ? s => street(s) - road.width / 2 - margin : s => walk(s) - path.width / 2;
      const length = front(mid) - back(mid);
      landings.push({ width, length, files: Math.round(width / 1.56), at(t, d) {
        const s = mid - d;
        return point(s, back(s) + (front(s) - back(s)) * t / length);
      } });
      if (outer && to === cover) {
        const centre = back(mid) + (length - 0.3) / 2;
        accessLid(mass, (u, v) => point(mid + u, centre + v));
      }
      from = to;
    }
  }
}

// Pale painted brick with three broad steel display bays. The middle
// bay takes full-height glass, the last has a light diffusing backing.
export function workshopFront({ mass, brick, formwork }, glass, f, top, style) {
  const { point, length: w, band, rect } = f;
  const skin = style === 'brick' ? masonry[2] : style === 'buff' ? masonry[3] : paint[5];
  const wall = (l, r, base, head) => {
    band(l, r, base, head, 0, style === 'buff' ? cornice : skin, -1.06);
    if (style !== 'buff') {
      brickFace(brick, point(l), point(r), head, skin, base, { offset: l, rise: base });
      return;
    }
    // Carry the bedding joints through the piers at the sill and
    // head of each opening. Keep the grain continuous across each lift.
    const n = Math.ceil((r - l) / 1.48);
    for (let j = 0; j < n; j++) {
      const a = l + (r - l) * j / n + 0.008, b = l + (r - l) * (j + 1) / n - 0.008;
      let y = base;
      for (const h of [0.16, 1.12, 2.02, 2.99, 4.14, 5.89, top + 0.32]) {
        if (h <= base || h > head) continue;
        band(a, b, y + 0.007, h - 0.007, 0.033, y ? precast : slate);
        if (y) brickFace(formwork, point(a, 0.018), point(b, 0.018), h - 0.007,
          precast, y + 0.007, { scale: 1.45, offset: a, rise: y });
        y = h;
      }
    }
  };
  // The glass and its steel stops sit behind the masonry. Carry the
  // threshold back through the recess and fold the sill over its toe.
  const frame = (a, b, y, h, count, depth, door = false, pale = false) => {
    const bay = face(mass, point(a, -depth), point(b, -depth));
    const width = b - a, transom = door ? 2.42 : h - y > 1.1 ? h - 0.69 : h;
    bay.band(0, width, y, h, 0.042, tires, depth - 1.08);
    if (pale) {
      for (let i = 0; i < count; i++) bay.panel(width * i / count, width * (i + 1) / count,
        y, transom, paint[1], 0.068, lintel);
    } else lights(glass, bay, 0, width, y, transom, count, tires);
    if (transom < h) {
      lights(glass, bay, 0, width, transom, h, count, tires, 2);
      bay.band(0, width, transom - 0.036, transom + 0.036, 0.124, tires, 0.04);
    }
    for (let j = 0; j <= count; j++) {
      const x = j * width / count;
      bay.band(x - 0.032, x + 0.032, y, h, 0.121, tires, 0.04);
    }
    if (door) {
      doors(bay, width / 2, width / 2 - 0.04, bronze);
      // Split the landing at the meeting stile. A bevel closes the
      // shallow cut down to the through walk without a projecting step.
      band(a, b, 0, 0.012, 0, slate, -depth);
      for (const l of [a, a + width / 2]) {
        const pad = d => rect(l + d, l + width / 2 - d, -d, -depth + 0.14);
        mass.loft(pad(0.003), pad(0.011), 0.012, 0.026, precast, { cap: true });
      }
      bay.band(0, width, 0.012, 0.08, 0.161, slate);
      for (const x of [0.024, width - 0.024]) bay.band(x - 0.025, x + 0.025, 0.08, h, 0.154, bronze, 0.03);
    } else {
      mass.loft(rect(a, b, 0.064, -depth), rect(a, b, 0.047, -depth),
        y - 0.062, y, slate, { cap: true, soffit: true });
    }
  };

  if (style === 'showroom') {
    const pitch = w / 3;
    for (let j = 0; j < 3; j++) {
      const a = j * pitch, l = a + 0.54, r = a + pitch - 0.54;
      wall(a, l, 0, 3.72);
      wall(r, a + pitch, 0, 3.72);
      const glassStart = j ? l : l + 1.78;
      if (!j) {
        frame(l, glassStart, 0.026, 3.72, 2, 0.83, true);
        band(glassStart - 0.045, glassStart + 0.015, 0, 3.72, -0.145, tires, -0.83);
      }
      wall(glassStart, r, 0, 0.23);
      frame(glassStart, r, 0.23, 3.72, j ? 4 : 3, 0.28, false, j === 2);
      band(l - 0.09, r + 0.09, 3.72, 3.94, 0.084, lintel, -0.06);
      band(l, r, 3.66, 3.72, 0.058, cornice, -0.29);
    }
    wall(0, w, 3.72, top + 0.32);
    band(0, w, top + 0.32, top + 0.43, 0.07, lintel, -0.38);
    band(pitch, 2 * pitch, top + 0.43, top + 0.59, 0, skin, -0.32);
    band(pitch, 2 * pitch, top + 0.59, top + 0.67, 0.066, lintel, -0.38);
    return;
  }

  const mid = w / 2;
  if (style === 'buff') {
    // Two low punched lights flank a sheltered entrance. Four taller
    // lights above share a continuous dark sill and deep stone head.
    for (const side of [-1, 1]) {
      const a = side < 0 ? 0 : mid + 1.02, b = side < 0 ? mid - 1.02 : w;
      const x = (a + b) / 2;
      wall(a, x - 0.65, 0, 2.99);
      wall(x + 0.65, b, 0, 2.99);
      wall(x - 0.65, x + 0.65, 0, 1.12);
      wall(x - 0.65, x + 0.65, 2.02, 2.99);
      frame(x - 0.65, x + 0.65, 1.12, 2.02, 2, 0.23);
    }
    frame(mid - 1.02, mid + 1.02, 0.026, 2.99, 2, 0.93, true);
    wall(0, w, 2.99, 4.14);
    band(0, w, 4.07, 4.16, 0.087, bronze, -0.35);
    for (let j = 0; j < 4; j++) {
      const a = w * j / 4, b = w * (j + 1) / 4;
      wall(a, a + 0.46, 4.14, 5.89);
      wall(b - 0.46, b, 4.14, 5.89);
      frame(a + 0.46, b - 0.46, 4.14, 5.89, 1, 0.26);
    }
    wall(0, w, 5.89, top + 0.32);
  } else {
    wall(0, w, 3.33, top + 0.32);
    wall(0, 0.61, 0, 3.33);
    wall(w - 0.61, w, 0, 3.33);
    for (const [a, b] of [[0.61, mid - 1.24], [mid + 1.24, w - 0.61]]) {
      wall(a, b, 0, 0.76);
      frame(a, b, 0.76, 3.33, 2, 0.31);
      band(a, b, 0.67, 0.76, 0.114, precast, -0.3);
    }
    for (const u of [mid - 1.24, mid + 1.04]) wall(u, u + 0.2, 0, 3.33);
    frame(mid - 1.04, mid + 1.04, 0.026, 3.33, 2, 0.96, true);
    band(0.48, w - 0.48, 3.29, 3.48, 0.075, bronze, -0.18);
  }
  band(0, w, top + 0.32, top + 0.421, 0.082, cornice, -0.36);
  band(0, w, top + 0.421, top + 0.49, 0.12, lintel, -0.41);
}
