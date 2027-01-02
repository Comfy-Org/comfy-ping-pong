// The blocks on either side of Boush between Brooke and Plume.
// Surveyed outlines stay at grade. Setbacks, slab edges and projecting
// window walls start above the shopfronts.
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { bronze, hotelGlass, masonry, lintel, silver, recess, slate, roofs, cornice, precast, stone } = FRONTAGE;

function block(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, edges: false, roof: roofs[1], soffit: base > 0 });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// The ribbon windows sit behind the stone bands. Carry the warmer
// reflections into the corner lights and the vertical bay over the doors.
function mirrors(glass, f, l, r, y, head, depth, row) {
  const count = Math.max(1, Math.round((r - l) / 1.48)), pitch = (r - l) / count;
  const tint = row < 3 ? bronze : row < 7 ? hotelGlass[0] : hotelGlass[1];
  for (let j = 0; j < count; j++) {
    const x = l + pitch * j;
    const base = row < 3 ? FRONTAGE.tires : (j + row) % 5 ? tint : hotelGlass[0];
    glass.panel(f.point(x + 0.018), f.point(x + pitch - 0.018), y, head, base, depth,
      row < 3 ? hotelGlass[1] : row < 7 ? hotelGlass[2] : precast);
  }
}

// The inset display fronts turn into the piers. Keep the floor,
// bulkhead and returns inside the footprint, even at the two bends.
function shopBays(glass, f, l, r, head, door = false) {
  const { band, point, panel } = f;
  const n = door ? 1 : Math.max(1, Math.round((r - l) / 6.3));
  const step = (r - l) / n, depth = door ? -1.72 : -0.83;
  band(l, r, 0, 0.045, 0, stone, depth - 0.08);
  band(l, r, 0.045, head, depth, FRONTAGE.tires, depth - 0.15);
  band(l, r, head - 0.33, head, 0, bronze, depth);
  for (let i = 0; i < n; i++) {
    const a = l + i * step + 0.27, b = l + (i + 1) * step - 0.27;
    const count = door ? (b - a < 3 ? 2 : 4) : Math.round((b - a) / 1.24);
    const dx = (b - a) / count;
    band(a - 0.27, a, 0, head, 0, hotelGlass[0], depth - 0.08);
    band(b, b + 0.27, 0, head, 0, hotelGlass[0], depth - 0.08);
    for (let j = 0; j < count; j++) {
      const x = a + j * dx, leaf = door && (j === count / 2 - 1 || j === count / 2);
      const p = point(x + 0.036), q = point(x + dx - 0.036);
      const sill = leaf ? 0.17 : 0.44;
      glass.panel(p, q, sill, 2.68, leaf ? slate : FRONTAGE.windows[2], depth + 0.035, FRONTAGE.sky);
      glass.panel(p, q, 2.79, head - 0.4, bronze, depth + 0.035, hotelGlass[2]);
      panel(x, x + dx, 0.046, sill, bronze, depth + 0.04);
      if (leaf) {
        const t = j < count / 2 ? x + dx - 0.18 : x + 0.14;
        band(t, t + 0.04, 0.9, 1.82, depth + 0.16, silver, depth + 0.05);
      }
    }
    band(a, b, 2.68, 2.79, depth + 0.14, bronze, depth);
    if (!door) band(a, b, 0.38, 0.44, depth + 0.14, hotelGlass[1], depth);
  }
}

// The red roof sits toward City Hall, behind the central stone crest.
// Its steep outer pitches stop at a broad flat saddle. The tall end
// walls stand proud of the sheets and follow the clipped roof section.
function pavilion(mass, formwork, glass, decks, { band, rect, length }, y) {
  const x = length / 2, left = x - 9.6, right = x + 15.7;
  const eave = y + 2.72, peak = eave + 2.18;
  const front = -5.24, rear = -18.66, run = 2.26;
  const brick = hotelGlass[0], red = FRONTAGE.awnings[0];
  const platform = rect(left - 2.4, right + 1.62, front + 2.12, rear - 1.18);
  block(mass, platform, y, y + 0.19, slate);
  roofSheets(decks, platform, y + 0.21, 0, 1.12, 0, roofs[2]);
  const hall = rect(left, right, front - 0.58, rear + 0.58);
  block(mass, hall, y + 0.19, eave, bronze);
  around(mass, hall, (wall, i) => {
    const { band, length: w } = wall;
    if (i % 2) {
      // Set the shorter windows deep in the broad bronze returns.
      const mid = w / 2;
      for (const [l, r] of [[0, mid - 2.34], [mid + 2.34, w]]) {
        band(l, r, y + 0.19, eave, 0.31, brick, -0.06);
        brickFace(formwork, wall.point(l, 0.31), wall.point(r, 0.31), eave, brick, y + 0.19, { scale: 2.4 });
      }
      mirrors(glass, wall, mid - 2.34, mid + 2.34, y + 0.38, eave - 0.38, 0.06, 8);
      return;
    }
    mirrors(glass, wall, 0, w, y + 0.38, eave - 0.23, 0.05, 8);
    for (let j = 0; j <= 6; j++) {
      const t = w * j / 6;
      band(t - 0.11, t + 0.11, y + 0.19, eave, 0.27, bronze, -0.06);
    }
    band(0, w, eave - 0.23, eave, 0.61, bronze, -0.08);
  });

  const skirt = rect(left, right, front, rear);
  const saddle = rect(left, right, front - run, rear + run);
  mass.loft(skirt, saddle, eave, peak, red, { cap: true, soffit: true });
  roofSheets(decks, saddle, peak + 0.025, 0, 0.94);
  for (const i of [0, 2]) {
    roofSheets(decks, [skirt[i], skirt[i + 1], saddle[i + 1], saddle[i]],
      eave + 0.022, 0, 1.9, (peak - eave) / run, red);
    const side = i === 0 ? 1 : -1, d = i === 0 ? front : rear;
    const edge = d - side * run;
    band(left, right, peak, peak + 0.12, edge + 0.12, red, edge - 0.12);
    for (let j = 1; j < 46; j++) {
      const u = left + j * (right - left) / 46;
      const seam = v => rect(u - 0.033, u + 0.033, v + 0.096, v - 0.096);
      mass.loft(seam(d), seam(edge), eave, peak, FRONTAGE.stationBrick);
    }
  }
  for (const end of [left, right]) {
    const rake = (inset, w) => rect(end - w, end + w, front - inset, rear + inset);
    band(end - 0.32, end + 0.32, y + 0.19, eave + 0.15, front, brick, front - 0.81);
    band(end - 0.32, end + 0.32, y + 0.19, eave + 0.15, rear + 0.81, brick, rear);
    band(end - 0.32, end + 0.32, eave - 0.23, eave + 0.15, front, brick, rear);
    mass.loft(rake(0, 0.32), rake(run, 0.32), eave + 0.15, peak + 0.15, brick, { cap: true, soffit: true });
    mass.loft(rake(0, 0.34), rake(run, 0.34), eave + 0.06, peak + 0.06, bronze);
    band(end - 0.36, end + 0.36, peak + 0.15, peak + 0.24, front - run, bronze, rear + run);
  }
  // Seat the louvred plant behind the high street pitch. Keep the
  // screen far enough back to stay out of sight from the pavement.
  const well = rect(x - 4.1, x + 9.3, -10.38, -15.6);
  block(mass, well, peak + 0.03, peak + 0.83, recess);
  around(mass, well, ({ band, length }) => {
    for (let i = 0; i < 4; i++) {
      const h = peak + 0.14 + i * 0.19;
      band(0, length, h, h + 0.074, 0.08, roofs[0]);
    }
  });
  for (const u of [x - 3.5, x + 0.84, x + 5.18]) {
    band(u, u + 3.48, peak + 0.83, peak + 0.97, -11.25, slate, -14.69);
    band(u + 0.22, u + 3.26, peak + 0.97, peak + 1.01, -11.47, recess, -14.47);
  }
}

// On Boush the tall mirror strips run past the floor slabs. The
// narrower spandrel panes turn the same corners as the vision glass.
// https://coheninvestmentgrp.com/propertymap/town-point-center/
export function townPoint(mass, formwork, glass, decks, { ring, top }) {
  const west = face(mass, ring[6], ring[8]);
  const mid = west.length / 2, podium = 4.37, roof = top - 0.84;
  const floors = 11, pitch = (roof - podium) / floors;
  const finish = hotelGlass[1];
  const corner = i => {
    const { point, length } = face(mass, ring[i], ring[i + 1]);
    return [ring[i], point(length * 0.12, 0.54), point(length * 0.88, 0.54), ring[i + 1]];
  };
  const plume = corner(5), city = corner(8);
  const outline = [ring[0], ring[2], ring[3], ...plume, ...city];
  block(mass, outline, podium, roof, bronze);
  roofSheets(decks, outline, roof + 0.028, 2, 1.12, 0, roofs[2]);

  // Keep the stone in broad, slightly bevelled courses. The bronze
  // backing shows through at the horizontal rebates and panel joints.
  function stoneFace(f, l, r, base, head, out) {
    const { point, rect, band } = f;
    const foot = rect(l, r, out - 0.085, -0.1), lip = rect(l, r, out, -0.1);
    mass.loft(foot, lip, base, base + 0.09, bronze, { soffit: true });
    band(l, r, base + 0.09, head - 0.08, out, bronze, -0.1);
    mass.loft(lip, foot, head - 0.08, head, finish, { cap: true });
    const count = Math.max(1, Math.round((r - l) / 3.15));
    const width = (r - l) / count;
    for (let i = 0; i < count; i++) {
      const t = l + i * width;
      brickFace(formwork, point(t + 0.014, out), point(t + width - 0.014, out),
        head - 0.08, finish, base + 0.09, { scale: 2.4, offset: t, rise: base });
    }
  }

  // Carry the reflected horizon up from the dark shopfronts to the
  // warmer sky at the parapet, without resetting it at every transom.
  const reflection = [FRONTAGE.tires, bronze, hotelGlass[0], hotelGlass[0], hotelGlass[1],
    hotelGlass[3], hotelGlass[2], masonry[4], silver, silver, FRONTAGE.exchangeStone, lintel];
  function ribbon(f, l, r, y, floor, depth, continuous) {
    const n = Math.max(1, Math.round((r - l) / 1.44));
    // The mirrored shafts reflect the sky past the slab edges. Keep
    // their horizontal joints level with the stone bands on both wings.
    const sill = y + 1.29;
    const low = reflection[floor], high = reflection[floor + 1];
    for (let j = 0; j < n; j++) {
      const a = f.point(l + j * (r - l) / n + 0.022), b = f.point(l + (j + 1) * (r - l) / n - 0.022);
      if (continuous) glass.panel(a, b, y + 0.036, sill - 0.04, low, depth);
      glass.panel(a, b, sill, y + pitch - 0.045, low, depth, high);
    }
  }

  // Set the ground-floor glass inside the chamfers. Close the floor,
  // head and both jambs around each splayed recess under the overhang.
  for (const turn of [plume, city]) {
    const f = face(mass, turn[0], turn[3]);
    const { band, length: w, point } = f;
    const inset = 0.88;
    band(0, w, 0, 0.18, 0, bronze, -inset);
    band(0, w, 0.18, podium, -inset, FRONTAGE.tires, -1.38);
    band(0, w, podium - 0.48, podium, 0, bronze, -inset);
    for (const x of [0, w - 0.31]) band(x, x + 0.31, 0.18, podium, 0, bronze, -1.24);
    for (let j = 0; j < 3; j++) {
      const l = 0.31 + j * (w - 0.62) / 3, r = l + (w - 0.62) / 3;
      glass.panel(point(l + 0.044), point(r - 0.044), 0.21, podium - 0.53, slate, -inset + 0.04, hotelGlass[2]);
    }
    for (let i = 1; i < turn.length; i++) {
      const bay = face(mass, turn[i - 1], turn[i]);
      for (let j = 0; j < floors; j++) ribbon(bay, 0, bay.length, podium + j * pitch, j, 0.04, true);
      bay.band(0, bay.length, roof, top, 0, bronze, -0.32);
      glass.panel(turn[i - 1], turn[i], roof + 0.035, top - 0.12, silver, 0.04, FRONTAGE.exchangeStone);
      bay.band(0, bay.length, top, top + 0.11, 0.13, slate, -0.44);
    }
  }

  // Plume has a deep covered entrance below a long suspended hood.
  // The low wings along Boush have continuous glazing between piers.
  function podiumBays(f, l, r, covered) {
    const { band, point, rect } = f;
    const bays = covered ? 3 : 2;
    const pitch = (r - l) / bays;
    const depth = covered ? 2.34 : 1.23;
    band(l, r, 0, 0.036, 0, stone, -depth);
    band(l, r, 0.036, podium, -depth, FRONTAGE.tires, -depth - 0.25);
    band(l, r, podium - 0.46, podium, 0, bronze, -depth);
    for (let i = 0; i < bays; i++) {
      const a = l + i * pitch, b = a + pitch;
      const door = covered && i === 1;
      const panes = Math.round(pitch / 2.8) * 2;
      for (let j = 0; j < panes; j++) {
        const u = a + j * pitch / panes, v = u + pitch / panes;
        const leaf = door && Math.abs(j + 0.5 - panes / 2) < 1;
        const sill = leaf ? 0.07 : 0.35;
        const p = point(u + 0.044), q = point(v - 0.044);
        glass.panel(p, q, sill, 2.65, slate, -depth + 0.04, hotelGlass[2]);
        glass.panel(p, q, 2.76, podium - 0.51, bronze, -depth + 0.04, hotelGlass[1]);
        band(u, v, 0.036, sill, 0.16 - depth, bronze, -depth);
      }
      if (i) {
        const w = covered ? 0.47 : 0.34;
        const pier = rect(a - w, a + w, 0, -depth);
        mass.loft(pier, pier, 0, podium - 0.83, bronze);
        mass.loft(pier, rect(a - w - 0.28, a + w + 0.28, 0, -depth),
          podium - 0.83, podium - 0.46, finish);
      }
    }
    if (!covered) return;
    const a = l + 0.86 * pitch, b = r - 0.86 * pitch;
    band(a, b, 3.47, 3.62, 2.16, bronze, -depth);
    band(a, b, 3.62, 3.96, 2.07, hotelGlass[0], -0.12);
    band(a - 0.06, b + 0.06, 3.96, 4.04, 2.22, slate, -0.16);
    for (let i = 0; i < 8; i++) {
      const u = a + i * (b - a) / 8;
      f.panel(u + 0.02, u + (b - a) / 8 - 0.02, 3.64, 3.94, bronze, 2.09, hotelGlass[2]);
    }
  }

  function wing(f, l, r, covered = false) {
    const { band } = f, a = l + 1.09, b = r - 1.09;
    podiumBays(f, a, b, covered);
    for (const t of [l, b]) {
      band(t, t + 1.09, 0, podium, 0, bronze, -2.48);
      stoneFace(f, t, t + 1.09, podium, top, 0.54);
    }
    for (let j = 0; j < floors; j++) {
      const y = podium + j * pitch;
      stoneFace(f, a, b, y, y + 1.29, 0.25);
      ribbon(f, a, b, y, j, 0.14, false);
    }
    stoneFace(f, a, b, roof, top, 0.36);
    band(l, r, top, top + 0.11, 0.59, bronze, -0.57);
  }
  for (const [a, b] of [[0, 2], [2, 3], [3, 5], [9, 0]]) {
    const wall = face(mass, ring[a], ring[b]);
    wing(wall, 0, wall.length, a === 3);
  }
  const half = 3.64, light = 2.61;
  wing(west, 0, mid - half);
  wing(west, mid + half, west.length);

  // The full-height central bay steps forward twice below a clipped
  // crown. Return both stone shoulders well behind the parapet.
  const { band, rect } = west;
  shopBays(glass, west, mid - light, mid + light, podium, true);
  for (const a of [mid - half, mid + light]) {
    band(a, a + half - light, 0, podium, 0, bronze, -1.78);
    stoneFace(west, a, a + half - light, podium, top + 0.28, 1.48);
  }
  band(mid - light, mid + light, podium, top, 0.96, bronze, -0.38);
  for (let j = 0; j < floors; j++)
    ribbon(west, mid - light, mid + light, podium + j * pitch, j, 1.01, true);
  band(mid - light, mid + light, podium - 0.33, podium, 1.08, bronze, -1.73);
  // The central mirror continues into a narrower transom under
  // the clipped crest. Step the stone back around the silver head.
  stoneFace(west, mid - light, mid + light, roof, top + 0.28, 1.08);
  const head = 1.54;
  glass.panel(west.point(mid - head), west.point(mid + head), roof + 0.06, top + 0.19,
    silver, 1.13, FRONTAGE.exchangeStone);
  for (const u of [mid - head, mid, mid + head]) band(u - 0.034, u + 0.034, roof, top + 0.21, 1.17, bronze, 1.04);
  const crown = (w, out) => rect(mid - w, mid + w, out, -1.62);
  mass.loft(crown(half, 1.48), crown(1.67, 1.48), top + 0.28, top + 1.63, finish, { cap: true });
  for (const side of [-1, 1]) {
    const rake = w => rect(mid + side * w - 0.08, mid + side * w + 0.08, 1.56, -1.68);
    mass.loft(rake(half), rake(1.67), top + 0.28, top + 1.63, bronze, { soffit: true });
  }
  band(mid - 1.75, mid + 1.75, top + 1.63, top + 1.74, 1.56, bronze, -1.62);
  pavilion(mass, formwork, glass, decks, west, roof + 0.03);
}

// The narrow return shares its back wall with the tower. Keep the two
// surveyed ends, folding the wall in at the entrance and at Plume.
// The exposed brick end walls continue above the recessed centre roof.
export const plumeReturn = { chamfer: 1.87, left: 8.18, right: 16.47, recess: 1.1 };

export function plumeAnnex(mass, bricks, glass, decks, { ring, top }) {
  const { point, length: w } = face(mass, ring[1], ring[2]);
  const podium = 4.37;
  const { left, right, chamfer } = plumeReturn;
  const cuts = [0, left, right, w];
  const back = t => ring[0].map((v, i) => v + (ring[3][i] - v) * t / w);
  const heights = [top + 1.24, top - 0.21, top + 0.57];
  for (let i = 0; i < 3; i++) {
    const a = cuts[i], b = cuts[i + 1], cap = heights[i];
    const inset = i === 1 ? -plumeReturn.recess : 0;
    const front = i === 2
      ? [point(a), point(w - chamfer), point(w, -chamfer)]
      : [point(a, inset), point(b, inset)];
    const shell = [back(a), ...front, back(b)];
    block(mass, shell, podium, cap - 0.51, bronze, decks);
    around(mass, shell, (wall, j) => {
      if (j === shell.length - 1) return;
      const { length, band, point: p } = wall;
      const join = (j === 0 && i > 0) || (j === front.length && i < 2);
      const tone = i === 1 ? bronze : masonry[2];
      const corner = front.length === 3 && j === 2;
      if (join) {
        // Only the cheek and the high parapet stand clear of the link.
        if (i === 1) return;
        band(0, length, 0, cap - 0.15, 0, tone, -0.21);
        brickFace(bricks, p(0), p(length), cap - 0.15, tone);
      } else {
        const pier = corner ? 0 : 0.53;
        shopBays(glass, wall, pier, length - pier, podium, i === 1);
        if (!corner) for (const t of [0, length - pier]) {
          band(t, t + pier, 0, cap - 0.15, 0, tone, -1.14);
          brickFace(bricks, p(t), p(t + pier), cap - 0.15, tone, 0, { scale: 1 });
        }
        // Deep brick spandrels stop at the diagonal glass. Keep the
        // transoms in line across the change of plane.
        for (let k = 0; k < 2; k++) {
          const y = podium + k * 3.05;
          const sill = y + (corner ? 0.07 : 0.72);
          if (!corner) {
            band(pier, length - pier, y, sill, 0.18, tone, -0.12);
            brickFace(bricks, p(pier, 0.18), p(length - pier, 0.18), sill, tone, y, { rise: y });
          }
          mirrors(glass, wall, pier, length - pier, sill, y + 2.95, 0.045, k + 4);
        }
        band(0, length, podium - 0.3, podium, i === 1 ? 1.34 : 0.27, bronze, -1.17);
        if (i === 1) band(0, length, podium - 0.36, podium - 0.3, 1.32, precast, -0.18);
        const head = podium + 6;
        band(0, length, head, cap - 0.15, 0.14, tone, -0.36);
        brickFace(bricks, p(0, 0.14), p(length, 0.14), cap - 0.15, tone, head, { rise: head });
      }
      band(0, length, cap - 0.15, cap, 0.22, cornice, -0.41);
    });
  }
}

// Set the ramp between the turning aisles, parallel to Boush. The
// penultimate slab is visible through the low end of the opening.
function parkingRoof(mass, ring, side, top, rise, city) {
  const { length: w, rect, band } = side;
  const near = city ? 26 : 10.5, far = near + 6.7;
  const start = 8, end = w - 8;
  const opening = rect(start, end, -near, -far);
  mass.block(ring, { base: top - 0.39, top, tone: recess, roof: roofs[0],
    holes: [opening.reverse()], soffit: true, edges: false });
  const section = t => rect(t, t + 0.26, -near, -far);
  mass.loft(section(start), section(end), top - rise, top, roofs[1]);
  for (const d of [near - 0.32, far]) {
    band(start, end, top - rise, top + 0.81, -d, cornice, -d - 0.32);
    band(start, end, top + 0.81, top + 0.96, -d + 0.05, lintel, -d - 0.37);
  }
  band(start - 0.3, start, top, top + 0.96, -near + 0.32, lintel, -far - 0.32);

  // Lay out the pairs back to back with a drive aisle between rows.
  // Both short ends stay clear of the stairs and the ramp outlets.
  const rows = city ? [1, 12.5, 17.6, 36.8, 41.9, 53.4] : [setback + 0.75, 20.4];
  const spaces = Math.floor((w - 13) / 2.65);
  for (const d of rows) {
    for (let j = 0; j <= spaces; j++) {
      const x = 6.5 + (w - 13) * j / spaces;
      band(x - 0.064, x + 0.064, top, top + 0.025, -d, lintel, -d - 5);
    }
  }
}

// The stair projects diagonally beyond both wings. Carry the surveyed
// trapezoid through the cornice and hip, including the skew rear edge.
// Exterior reference: https://www.norfolk.gov/Facilities/Facility/Details/2
function cornerStair(mass, formwork, glass, ring, podium, rise, floors) {
  const plan = ring.slice(0, 4);
  const centre = plan.reduce(([u, v], [x, z]) => [u + x / 4, v + z / 4], [0, 0]);
  const course = scale => plan.map(p => p.map((v, i) => centre[i] + scale * (v - centre[i])));
  const top = podium + floors * rise, eave = top + 3.72;
  const pale = FRONTAGE.exchangeStone;
  block(mass, course(0.90), podium, eave, recess);

  around(mass, plan, (f, i) => {
    const { point, band, length: w, rect } = f;
    const count = i === 1 || i === 3 ? 3 : 2, pitch = w / count;
    const cast = (l, r, y, h, d) => {
      band(l, r, y, h, d, pale, -0.72);
      brickFace(formwork, point(l, d), point(r, d), h, pale, y, { offset: l, rise: y, scale: 1.35 });
    };

    if (i !== 3) {
      const jamb = 0.47;
      for (let j = 0; j <= count; j++) {
        const x = j * pitch;
        const l = Math.max(0, x - jamb), r = Math.min(w, x + jamb);
        band(l, r, 0, 4.28, 0.09, precast, -1.86);
        band(l, r, 0, 0.46, 0.15, cornice, -1.86);
        if (j < count) shopBays(glass, f, r, x + pitch - jamb, 4.26, i === 1 && j === 1);
      }
      band(0, w, 4.22, podium, 0, precast, -1.86);
      brickFace(formwork, point(0), point(w), podium, precast, 4.22);
      if (i === 1) {
        const canopy = (d, inset) => rect(inset, w - inset, d, -0.22);
        block(mass, canopy(1.68, 0.36), 3.46, 3.61, bronze);
        mass.loft(canopy(1.73, 0.31), canopy(0.14, 1.08), 3.61, 4.13, FRONTAGE.patina, { cap: true });
      }
    }
    // Wide stone corners, paired punched lights and continuous
    // recessed spandrels. Keep the top landing open to the roof.
    const base = i === 3 ? top : podium;
    const half = 1.03;
    for (let j = 0; j <= count; j++) {
      const x = pitch * j;
      cast(Math.max(0, x - pitch / 2 + half), Math.min(w, x + pitch / 2 - half), base, eave, 0);
      if (j === count) break;
      const mid = x + pitch / 2, l = mid - half, r = mid + half;
      const inset = face(mass, point(l, -0.36), point(r, -0.36));
      for (let k = i === 3 ? floors : 0; k <= floors; k++) {
        const y = podium + k * rise, sill = y + 0.84, head = y + 2.65;
        cast(l, r, y, sill, 0);
        cast(l, r, head, k === floors ? eave : y + rise, 0);
        lights(glass, inset, 0, 2 * half, sill, head, 2, bronze, k + j);
        band(mid - 0.093, mid + 0.093, sill, head, -0.07, lintel, -0.39);
        band(l - 0.09, r + 0.09, sill - 0.14, sill, 0.16, precast, -0.39);
        band(l, r, head - 0.09, head, -0.035, cornice, -0.41);
      }
    }
  });
  block(mass, course(1.085), podium - 0.42, podium + 0.04, lintel);
  block(mass, course(1.035), top - 0.14, top + 0.09, precast);
  mass.loft(course(1), course(1.1), eave - 0.59, eave - 0.28, cornice);
  block(mass, course(1.105), eave - 0.28, eave, lintel);
  block(mass, course(1.13), eave, eave + 0.28, FRONTAGE.patina);
  mass.loft(course(1.13), course(0.43), eave + 0.28, eave + 1.72, FRONTAGE.patina);
  block(mass, course(0.44), eave + 1.72, eave + 1.83, slate);
}

// Number the bays from the east end. Both the paving and the actual
// portal reveals finish on these jambs, clear of the centre support.
export function cityHallBays(width) {
  const count = 7, pitch = width / count, half = 0.5;
  return { count, pitch, half, left: 3 * pitch + half, middle: 4 * pitch, right: 5 * pitch - half };
}

function cityHallBase(mass, formwork, glass, f, podium, bays) {
  const { length: w, point, band, rect } = f;
  const { count, pitch, half, left, middle, right } = bays;
  const cast = (l, r, y, h, d, back) => {
    band(l, r, y, h, d, stone, back);
    brickFace(formwork, point(l, d), point(r, d), h, stone, y, { offset: l, rise: y, scale: 1.8 });
  };
  for (let j = 0; j <= count; j++) {
    const x = j * pitch;
    const a = Math.max(0, x - half), b = Math.min(w, x + half);
    cast(a, b, 0, podium - 0.42, 0.16, -1.82);
    band(a, b, 0, 0.44, 0.21, cornice, -1.82);
    if (j === count || (b >= left && b < right)) continue;
    shopBays(glass, f, b, x + pitch - half, 4.24);
  }
  cast(0, w, 4.24, podium - 0.42, 0.19, -1.85);
  band(0, w, podium - 0.47, podium, 0.41, lintel, -1.85);
  band(0, w, 4.14, 4.34, 0.32, precast, -1.85);

  // Carry the two shaded openings back to the core. Set the divider
  // and the deep transfer beams inside the building line.
  for (const x of [left - half, middle, right + half]) {
    band(x - half, x + half, 0, 4.16, -1.78, cornice, -9.45);
    band(x - half - 0.09, x + half + 0.09, 0, 0.22, -0.14, precast, -9.45);
  }
  for (const x of [left, middle + half]) {
    const end = x + pitch - 2 * half;
    band(x, end, 3.69, 4.22, -0.38, slate, -9.48);
    band(x, end, 4.21, podium - 0.32, -1.8, recess, -9.48);
    mass.loft(rect(x, end, 0.18, -0.45), rect(x, end, 0.32, -0.45), 3.68, 4.14, precast, { soffit: true });
    band(x, end, 0.075, 0.09, 0, roofs[1], -9.45);
  }
}

// Group the last bays on each side of the corner under a raised
// parapet. The piers and paired openings turn with the two streets.
function stairWing(mass, formwork, f, l, r, podium, rise, top, floors) {
  const { band, point } = f;
  const head = top + 2.08;
  const pier = (a, b) => {
    band(a, b, podium, head, 0.38, lintel, -0.4);
    brickFace(formwork, point(a, 0.38), point(b, 0.38), head, lintel, podium, { scale: 1.8 });
  };
  for (let j = 0; j < 4; j++) {
    const a = l + (r - l) * j / 4, b = l + (r - l) * (j + 1) / 4;
    pier(a, a + (j % 2 ? 0.4 : 0.91));
    for (let k = 0; k < floors; k++) {
      const y = podium + k * rise;
      band(a, b, y - 0.32, y + 0.76, 0.34, lintel, -0.38);
      band(a, b, y + rise - 0.64, y + rise - 0.32, 0.34, lintel, -0.38);
    }
  }
  pier(r - 0.75, r);
  band(l, r, top - 0.3, head, 0.34, lintel, -0.38);
  brickFace(formwork, point(l, 0.34), point(r, 0.34), head, lintel, top);
  band(l - 0.12, r + 0.12, head - 0.25, head, 0.56, precast, -0.48);
}

// The smaller deck faces Boush broadside. Pull the open spans back
// between two brick end bays, including the actual floor and roof edges.
const setback = 1.35;
function quaySlabs(ring, { length: w, point }) {
  const l = w / 6, r = w - l;
  return [...ring.slice(0, 10), point(l), point(l, -setback),
    point(r, -setback), point(r), ...ring.slice(10)];
}

function quayBays(mass, bricks, formwork, f, along, podium, rise, top) {
  const { length: w, point, band } = f;
  const spans = along ? 6 : 1, pitch = w / spans;
  const brick = masonry[0];
  function skin(batch, l, r, low, high, depth, tone) {
    brickFace(batch, point(l, depth), point(r, depth), high, tone, low,
      { rise: low, offset: l, scale: batch === bricks ? 1 : 1.6 });
  }
  for (let j = 0; j <= spans; j++) {
    const x = j * pitch, end = j <= 1 || j >= spans - 1;
    const half = end ? 0.61 : 0.35;
    // Carry the long elevation past the return so the two plinths
    // meet outside the mapped corner. Stop coping inside each pier.
    const lap = along ? 0.2 : 0;
    const l = Math.max(-lap, x - half), r = Math.min(w + lap, x + half);
    const out = end ? 0.15 : -setback + 0.24;
    const head = top + (end ? 1.66 : 1.13);
    const back = j === 0 || j === spans ? -0.61 : -1.98;
    band(l, r, 0, head, out, end ? brick : precast, back);
    skin(end ? bricks : formwork, l, r, 0.48, head, out, end ? brick : precast);
    band(l, r, 0, 0.48, out + 0.04, slate, out - 0.18);
    band(l - 0.06, r + 0.06, head, head + 0.18, out + 0.08, lintel, back - 0.06);
    if (along && j > 0 && j < spans) {
      // Beams span from the outside piers back to the inner aisle.
      band(l, r, 0, top, -6.6, precast, -7.21);
      for (let k = 0; k <= 3; k++) {
        const y = podium + k * rise;
        band(l, r, y - 0.81, y - 0.39, -1.94, cornice, -8.4);
      }
    }
  }
  for (let j = 0; j < spans; j++) {
    const end = j === 0 || j === spans - 1;
    const l = j * pitch + 0.3, r = (j + 1) * pitch - 0.3;
    const d = end ? 0 : -setback;
    for (let k = -1; k <= 3; k++) {
      const y = k < 0 ? 0.075 : podium + k * rise;
      const low = k < 0 ? y : y - 0.43;
      const sill = y + (end ? (k === 3 ? 1.42 : 0.77) : 0.43);
      band(l, r, low, sill, d + 0.04, end ? brick : precast, d - 0.34);
      skin(end ? bricks : formwork, l, r, low, sill, d + 0.04, end ? brick : precast);
      band(l, r, sill, sill + 0.13, d + 0.11, lintel, d - 0.4);
      if (end && k === 3) continue;
      // Open metal guards sit behind the coping, clear of the masonry.
      for (const h of end ? [1.13] : [0.83, 1.13]) {
        band(l, r, y + h, y + h + 0.07, d - 0.12, silver, d - 0.2);
      }
      for (let i = 1; i < 4; i++) {
        const a = l + pitch * i / 4;
        band(a - 0.04, a + 0.04, sill + 0.13, y + 1.13, d - 0.12, silver, d - 0.2);
      }
    }
  }
}

// The inset ends face the two paths off the main walk. Carry the
// stair glazing past the roof slab to a hipped metal lantern.
function quayStair(mass, bricks, glass, f, podium, rise, top) {
  const { length: w, point, band, rect } = f;
  const high = top + 3.48;
  band(0, w, 0, high, 0, recess, -0.46);
  for (const l of [0, w - 0.91]) {
    band(l, l + 0.91, 0, high, 0.18, masonry[0], -0.54);
    brickFace(bricks, point(l, 0.18), point(l + 0.91, 0.18), high, masonry[0], 0, {});
  }
  lights(glass, f, 0.91, w - 0.91, 0.06, podium - 0.44, 4, bronze);
  band(0.91, w - 0.91, 2.38, 2.5, 0.13, bronze);
  for (const x of [w / 2 - 0.14, w / 2 + 0.14]) band(x - 0.03, x + 0.03, 0.87, 1.54, 0.16, silver, 0.06);
  band(0.49, w - 0.49, podium - 0.46, podium - 0.19, 2.12, FRONTAGE.patina);
  for (let k = 0; k < 4; k++) {
    const y = podium + k * rise;
    lights(glass, f, 0.91, w - 0.91, y - 0.18, y + rise - 0.42, 4, bronze, k);
  }
  for (let i = 1; i < 4; i++) {
    const a = 0.91 + (w - 1.82) * i / 4;
    band(a - 0.055, a + 0.055, podium - 0.19, high, 0.26, bronze);
  }
  band(0, w, top + 2.94, high, -0.46, masonry[0], -5.48);
  band(-0.35, w + 0.35, high, high + 0.25, 0.57, lintel, -5.84);
  mass.loft(rect(-0.35, w + 0.35, 0.57, -5.84), rect(0.94, w - 0.94, -0.81, -4.46),
    high + 0.25, high + 1.52, FRONTAGE.patina, { cap: true });
}

// The Boush elevation changes section beside the stair tower. A deep
// punched wing gives way to long open decks between capped piers.
// The deck itself stops behind both faces, including the roof slab.
const galleryDepth = 1.12;
export const galleryBays = 7, galleryDoors = [1, 5];
function citySlabs(ring, { length, point }) {
  return [...ring.slice(0, 4), point(0.35), point(0.35, -galleryDepth),
    point(length - 0.35, -galleryDepth), point(length - 0.35), ...ring.slice(4)];
}

function boushGallery(mass, formwork, glass, f, podium, rise, floors) {
  const { length: w, band, rect, point } = f;
  const top = podium + floors * rise, pitch = w / galleryBays;
  const back = -galleryDepth - 0.13, pale = FRONTAGE.exchangeStone;
  const cast = (l, r, y, h, d, tone, inside = back) => {
    band(l, r, y, h, d, tone, inside);
    brickFace(formwork, point(l, d), point(r, d), h, tone, y, { offset: l, rise: y, scale: 1.8 });
  };

  // The stone base returns along the deep shop reveals. Split the
  // transoms at the same points as the piers supporting the decks.
  for (let j = 0; j <= galleryBays; j++) {
    const x = j * pitch, l = Math.max(0, x - 0.57), r = Math.min(w, x + 0.57);
    cast(l, r, 0, podium - 0.44, 0.16, stone, -1.86);
    band(l, r, 0, 0.45, 0.21, cornice, -1.86);
    if (j === galleryBays) break;
    const end = x + pitch - 0.57;
    shopBays(glass, f, r, end, 4.24, galleryDoors.includes(j));
    cast(r, end, 4.24, podium - 0.44, 0.02, stone, -1.86);
    band(r, end, 4.19, 4.37, 0.3, precast, -0.16);
  }
  band(0, w, podium - 0.52, podium, 0.41, lintel, back);

  // The supporting rows continue under the floor plates. From the
  // approach the second row is visible through several bays at once.
  for (let j = 0; j <= galleryBays; j++) {
    const x = j * pitch;
    const l = Math.max(0, x - 0.39), r = Math.min(w, x + 0.39);
    if (j > 0 && j < galleryBays) {
      band(l, r, podium, top, -6.45, precast, -7.16);
      for (let k = 1; k <= floors; k++) {
        const y = podium + k * rise;
        band(l, r, y - 0.9, y - 0.37, back, cornice, -9.62);
      }
    }
    if (j < 2) continue;
    if (j === 4 || j === 6) {
      cast(x - 0.54, x + 0.54, podium, top + 1.94, 0.36, pale);
      band(x - 0.65, x + 0.65, top + 1.94, top + 2.15, 0.48, precast, back);
      mass.loft(rect(x - 0.57, x + 0.57, 0.41, -0.76), rect(x - 0.08, x + 0.08, -0.1, -0.26),
        top + 2.15, top + 2.81, FRONTAGE.patina, { cap: true });
    } else if (j > 2) {
      cast(l, r, podium, top + 1, j === galleryBays ? 0.02 : -0.86, precast);
    }
  }

  const wing = 2 * pitch;
  for (let k = 0; k <= floors; k++) {
    const y = podium + k * rise;
    cast(wing, w, y - 0.48, y + 0.91, -0.36, pale);
    band(wing, w, y + 0.91, y + 1.04, -0.27, silver, back);
    if (k === floors) break;
    band(wing, w, y + 1.26, y + 1.33, -0.59, slate, -0.67);
    for (let j = 0; j < 4; j++) {
      const l = j * pitch / 2, r = l + pitch / 2;
      cast(l, r, y - 0.64, y + 0.89, 0.06, pale);
      band(l, r, y + 0.89, y + 1, 0.15, precast, back);
      band(l + pitch / 4 - 0.09, l + pitch / 4 + 0.09, y + 1, y + rise - 0.64,
        -0.22, silver, -0.54);
    }
  }
  for (let j = 0; j <= 4; j++) {
    const x = j * pitch / 2, half = j % 2 ? 0.29 : 0.55;
    cast(Math.max(0, x - half), x + half, podium, top + 1.85, 0.32, pale);
  }
  cast(0, wing, top - 0.64, top + 1.85, 0.06, pale);
  band(-0.08, wing + 0.63, top + 1.85, top + 2.14, 0.51, precast, back - 0.09);
}

// The service lane ends on the splayed bay, south of the long wall.
// Fold the concrete beams round that corner above the clear opening.
function quayDrive(mass, formwork, { length: w, point, band }, splay, podium, rise, top) {
  const spans = splay ? 1 : 5;
  const concrete = (a, b, y, h, d) => {
    band(a, b, y, h, d, precast, -.49);
    brickFace(formwork, point(a, d), point(b, d), h, precast, y, { rise: y, offset: a, scale: 1.6 });
  };
  for (let j = 0; j <= spans; j++) {
    const x = w * j / spans, half = splay ? 1.07 : .41;
    const l = Math.max(0, x - half), r = Math.min(w, x + half);
    const high = top + (j % 2 ? 1.22 : 1.57);
    concrete(l, r, .07, high, .19);
    band(l - .04, r + .04, high, high + .16, .26, cornice, -.54);
    if (j === spans) continue;
    const end = w * (j + 1) / spans - half;
    for (let k = splay ? 0 : -1; k <= 3; k++) {
      const y = k < 0 ? .08 : podium + k * rise;
      concrete(r, end, k < 0 ? y : y - .46, y + .69, .025);
      band(r, end, y + .69, y + .82, .12, cornice, -.53);
      band(r, end, y + 1.05, y + 1.13, -.18, silver, -.26);
      if (k < 3) {
        const beam = podium + (k + 1) * rise;
        band(r, end, beam - .77, beam - .39, -.47, slate, -1.08);
        band(r, end, beam - .88, beam - .39, -3.22, cornice, -3.64);
      }
    }
  }
}

// The two parking buildings share an open section. Span each floor
// between piers, with a deep setback to the dark core. The larger
// structure has a stone shop base and a diagonal glazed stair tower.
export function boushDeck(mass, formwork, glass, decks, { id, ring, top }, bricks) {
  const city = id === 407402959;
  // Count the exposed roof as the last level at City Hall. The
  // enclosed stair continues one storey higher than the parking.
  const floors = city ? 5 : 3;
  const podium = city ? 5.86 : 3.54;
  const rise = (top - podium) / (city ? floors + 1 : floors);
  if (city) top -= rise;
  const core = city
    ? [[-270, 616], [-244, 615], [-242, 657], [-267, 659]]
    : [[-336, 628], [-326, 628], [-326, 664], [-337, 664]];
  const wall = city ? lintel : precast;
  block(mass, core, 0, top - rise, recess);
  // Dark soffits and a floor just inside the open bays give the
  // leading edges depth even when outside the shadow camera.
  block(mass, ring, 0, 0.075, slate);
  const side = city ? face(mass, ring[3], ring[4]) : face(mass, ring[9], ring[10]);
  const slabs = city ? citySlabs(ring, side) : quaySlabs(ring, side);
  for (let i = 0; i < floors; i++) {
    const y = podium + i * rise;
    block(mass, slabs, y - 0.39, y, recess);
  }
  parkingRoof(mass, slabs, side, top, rise, city);

  around(mass, ring, (f, i) => {
    if (city && i < 3) return; // handled together by cornerStair
    if (city && i === 3) return boushGallery(mass, formwork, glass, f, podium, rise, floors);
    if (!city && (i === 2 || i === 3)) return quayDrive(mass, formwork, f, i === 2, podium, rise, top);
    if (!city && (i === 7 || i === 11)) return quayStair(mass, bricks, glass, f, podium, rise, top);
    if (!city && i >= 8 && i <= 10) return quayBays(mass, bricks, formwork, f, i === 9, podium, rise, top);
    const { length: w, point, band } = f;
    const tower = city ? i === 5 || i === 6 : i === 0 || i === 6 || i === 12;
    const stoneBase = city ? stone : cornice;
    const high = tower ? top + 2.94 : top + 0.92;
    if (tower) {
      // Close the tower faces to the depth of the return walls.
      band(0, w, 0, podium, 0, stoneBase, -0.52);
      const n = Math.max(1, Math.round(w / 4));
      const cladding = city ? wall : masonry[0];
      band(0, w, podium, top, 0, city ? wall : cladding, -0.52);
      brickFace(city ? formwork : bricks, point(0), point(w), high, cladding, podium);
      if (!city) {
        band(0, w, podium - 0.32, podium, 0.14, lintel, -0.23);
        for (let j = 1; j < n; j++) {
          const x = w * j / n;
          band(x - 0.26, x + 0.26, podium, high - 0.39, 0.19, masonry[0]);
          brickFace(bricks, point(x - 0.26, 0.19), point(x + 0.26, 0.19),
            high - 0.39, masonry[0], podium, { offset: x - 0.26 });
        }
      }
      for (let j = 0; j < n; j++) {
        const l = j * w / n, r = (j + 1) * w / n;
        lights(glass, f, l + 0.6, r - 0.6, 0.42, podium - 1.4, 2, bronze);
        for (let k = 0; k < floors; k++) {
          const y = podium + k * rise;
          lights(glass, f, l + 0.52, r - 0.52, y + 0.76, y + rise - 0.39, 3, silver, k);
        }
      }
      band(0, w, top + 0.15, top + 0.45, 0.21, cornice, -0.61);
      band(0, w, high - 0.39, high, 0.21, lintel, -0.64);
      return;
    }
    const cityHall = city && i === 8 ? cityHallBays(w) : null;
    if (cityHall) cityHallBase(mass, formwork, glass, f, podium, cityHall);
    const n = cityHall?.count ?? Math.max(1, Math.round(w / 7.9));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const l = j * pitch, r = l + pitch;
      if (city && !cityHall) {
        band(l, r, 0, podium - 0.39, 0, stoneBase, -0.32);
        brickFace(formwork, point(l), point(r), podium - 0.45, stoneBase);
        lights(glass, f, l + 0.66, r - 0.66, 0.32, 4.06, 4, bronze, j);
      }
      if (!city) {
        band(l, r, 0.07, 0.98, 0.08, precast, -0.26);
        band(l, r, 0.98, 1.12, 0.12, lintel, -0.3);
      }
      // Centre the upper piers over the shop jambs and drive divider.
      const start = cityHall && j ? l - 0.31 : l;
      band(start, start + 0.62, cityHall ? podium : 0, high, 0.16, wall, -0.7);
      if (city && !cityHall) band(l, l + 0.79, 0, podium, 0.19, stoneBase, -0.74);
      // Tall piers break the skyline between the open bays.
      if (cityHall && j > 1 && j < n - 1 && j % 2 === 0) {
        band(start - 0.2, start + 0.82, podium, top + 1.86, 0.41, lintel, -0.68);
        brickFace(formwork, point(start - 0.2, 0.41), point(start + 0.82, 0.41), top + 1.86,
          lintel, podium, { scale: 1.8 });
        band(start - 0.28, start + 0.9, top + 1.86, top + 2.08, 0.49, precast, -0.78);
        mass.loft(f.rect(start - 0.21, start + 0.83, 0.42, -0.71), f.rect(start + 0.27, start + 0.35, -0.1, -0.18),
          top + 2.08, top + 2.65, FRONTAGE.patina);
      }
      // The punched wings have their own supports in front of the slab.
      const wing = cityHall && j >= n - 2;
      if (!wing) band(l + pitch / 2, l + pitch / 2 + 0.3, podium, top, -0.23, cornice, -0.62);
    }
    band(w - 0.56, w, cityHall ? podium : 0, high, 0.16, wall, -0.58);
    for (let k = 0; k <= floors; k++) {
      const y = podium + k * rise;
      band(0, w, y - 0.32, y + 0.87, 0.09, wall, -0.27);
      band(0, w, y + 0.87, y + 0.98, 0.14, silver, -0.33);
    }
    if (cityHall) {
      stairWing(mass, formwork, f, w - 2 * pitch, w, podium, rise, top, floors);
    } else if (city) {
      band(0, w, podium - 0.56, podium, 0.34, stoneBase, -0.42);
      band(0, w, 4.1, 4.36, 0.33, stoneBase, -0.4);
    }
  });
  if (city) {
    cornerStair(mass, formwork, glass, ring, podium, rise, floors);
    block(mass, [ring[5], ring[6], ring[7], [-221.4, 610], [-235.8, 610]], top, top + 2.94, wall, decks);
  } else {
    for (const i of [6, 12]) {
      const f = face(mass, ring[i], ring[(i + 1) % ring.length]);
      // Step the stair enclosure up above the landing on the quay
      // side. Return the glass and cap onto the open deck.
      const w = f.length;
      block(mass, f.rect(0, w, 0, -5.86), top, top + 2.94, wall, decks);
      const back = face(mass, f.point(w, -5.86), f.point(0, -5.86));
      const bays = Math.round(w / 4);
      for (const wall of [f, back]) {
        for (let j = 0; j < bays; j++) {
          const x = (j + 0.5) * w / bays;
          lights(glass, wall, x - 1.42, x + 1.42, top + 0.67, top + 2.36, 3, slate, j);
        }
        wall.band(0, w, top + 2.55, top + 2.94, 0.22, lintel, -0.38);
      }
      const l = i === 6 ? 0.54 : w - 6.34;
      block(mass, f.rect(l, l + 5.8, -0.32, -5.46), top + 2.94, top + 4.32, slate, decks);
      f.band(l - 0.2, l + 6, top + 4.22, top + 4.47, -0.12, cornice, -5.66);
    }
  }
}

// The upper floor steps back from the balcony stacks. Follow the
// offsets in the surveyed plan rather than bridging them with a ridge.
function harbourRoof(mass, bricks, glass, decks, ring, cap, top) {
  const { point, rect } = face(mass, ring[0], ring[9]);
  const outline = [
    [3, 4], [7, 4], [7, 2.1], [23, 2.1], [23, 3.7], [37, 3.7],
    [37, 2.2], [46, 2.2], [46, 4], [51, 4], [54, 28], [15, 35],
    [11, 35], [11, 38], [2.6, 38], [2.6, 27], [4.4, 27], [4.4, 20],
    [1.7, 20], [1.7, 11], [3, 11],
  ].map(([x, d]) => point(x, -d));
  block(mass, outline, cap, top, masonry[0], decks);
  around(mass, outline, (f, i) => {
    const { point, length: w, band } = f;
    brickFace(bricks, point(0), point(w), top, masonry[0], cap, { rise: cap });
    // Solid returns frame the recessed bands of glass on all four sides.
    if (w > 4) {
      const n = Math.ceil(w / 5.8), pitch = (w - 0.84) / n;
      for (let j = 0; j < n; j++) {
        const a = 0.63 + j * pitch, b = a + pitch - 0.42;
        lights(glass, f, a, b, cap + 0.29, top - 0.51, 3, bronze, j + i);
        band(a - 0.14, a, cap, top - 0.36, 0.29, masonry[2]);
      }
      band(0, w, top - 0.44, top - 0.32, 0.54, bronze);
      band(0, w, top - 0.32, top, 0.57, lintel);
    }
    band(-0.08, w + 0.08, top, top + 0.15, 0.1, slate, -0.24);
  });

  // Run the brick lift overrun across the spine, with the lower
  // screened plant tucked behind its shoulders on the street side.
  const core = rect(18, 33, -13, -22);
  block(mass, core, top, top + 2.46, masonry[2], decks);
  around(mass, core, ({ length: w, point, band }) => {
    brickFace(bricks, point(0), point(w), top + 2.46, masonry[2], top);
    band(-0.13, w + 0.13, top + 2.34, top + 2.55, 0.13, cornice, -0.32);
  });
  for (const x of [11, 33]) {
    const screen = rect(x, x + 7, -14.5, -21);
    block(mass, screen, top, top + 1.48, recess, decks);
    around(mass, screen, ({ length: w, band }, i) => {
      if (i === (x === 11 ? 1 : 3)) return;
      for (let j = 0; j < 5; j++) {
        const y = top + 0.22 + j * 0.28;
        band(0, w, y, y + 0.14, 0.09, slate);
      }
    });
  }
}

// The cross drive on Brooke lines up with the deep, two-storey entrance.
// The open sides of the shelter leave a straight walk to the glass doors.
export const harbourEntry = { centre: 23.76, nose: 8.26 };
function harbourShelter(mass, glass, { rect, point, band }) {
  const { centre: x, nose } = harbourEntry;
  const doors = face(mass, point(x - 3.1, -1.84), point(x + 3.1, -1.84));
  lights(glass, doors, 0, 6.2, .04, 2.73, 4, silver);
  lights(glass, doors, 0, 6.2, 2.8, 4.83, 4, silver);
  for (const u of [0, 1.55, 3.1, 4.65, 6.2]) doors.band(u - .056, u + .056, 0, 4.9, .13, lintel);
  doors.band(0, 6.2, 2.65, 2.86, .19, lintel);
  for (const u of [2.94, 3.26]) doors.band(u - .04, u + .04, .87, 1.49, .22, lintel);
  doors.band(1.55, 4.65, .02, .22, .17, silver);
  band(x - 3.18, x + 3.18, 4.87, 5.06, .32, precast, -2.18);
  const tone = FRONTAGE.awnings[1];
  mass.loft(rect(x - 2.2, x + 2.2, nose, -1.94), rect(x - .12, x + .12, nose, -1.94),
    3.39, 4.09, tone, { cap: true, soffit: true });
  band(x - 2.2, x + 2.2, 3.09, 3.39, nose, tone, nose - .13);
  for (const sign of [-1, 1]) {
    const a = x + sign * 1.95;
    band(a - .12, a + .12, 2.99, 3.16, nose - .14, lintel, -1.91);
    band(a - .25, a + .25, 3.11, 3.39, nose - .13, tone, -1.92);
    for (const d of [1, 4.66, nose - .4]) {
      band(a - .085, a + .085, 0, 3, d + .085, lintel, d - .085);
      band(a - .14, a + .14, 0, .19, d + .14, silver, d - .14);
      if (sign > 0) band(x - 1.93, x + 1.93, 3.01, 3.23, d + .07, silver, d - .07);
    }
  }
}

// Broad brick parapets, alternating projecting bays and recessed
// balcony floors. Carry the returns back to the inset glazing line.
function harbourFront(mass, bricks, glass, f, east, lobby, rise, cap) {
  const { length: w, point, band } = f;
  const x = harbourEntry.centre;
  const cuts = east ? [0, 5.8, w] : [0, 5.7, 10, 15.6, x - 3.55, x + 3.55, 31.4, 36.6, 40, w];
  const brick = (a, b, low, high, d) => {
    band(a, b, low, high, d, masonry[0], -2.22);
    brickFace(bricks, point(a, d), point(b, d), high, masonry[0], low, { rise: low, offset: a });
  };
  for (let j = 0; j < cuts.length - 1; j++) {
    const a = cuts[j], b = cuts[j + 1], left = a + .48, right = b - .42;
    const entry = !east && j === 4;
    const out = east ? .71 : [.26, 0, .46, .09, .32, .68, 1.39, .62, 1.32][j];
    const high = cap + (out > 1 ? 1.46 : entry ? 1.12 : .63);
    const back = face(mass, point(left, -2.06), point(right, -2.06));
    for (const [l, r] of [[a, left], [right, b]]) {
      brick(l, r, 0, lobby, 0);
      brick(l, r, lobby, high, out);
      const u = l === a ? r : l;
      const p = point(u, out), q = point(u, -2.11);
      brickFace(bricks, l === a ? p : q, l === a ? q : p, cap, masonry[2], lobby, { rise: lobby });
    }
    if (entry) {
      harbourShelter(mass, glass, f);
      brick(left, right, 4.94, lobby + rise, out);
    } else {
      brick(left, right, 0, .62, -.37);
      const base = face(mass, point(left, -.37), point(right, -.37));
      lights(glass, base, 0, right - left, .62, 3.2, 3, silver, j);
      brick(left, right, 3.2, lobby, 0);
    }
    for (let k = entry ? 1 : 0; k < 8; k++) {
      const y = lobby + k * rise;
      lights(glass, back, 0, right - left, y, y + rise - .3, 3, lintel, j + k);
      band(left, right, y - .26, y, out, precast, -2.22);
      const sill = y + (j % 3 === 1 ? .23 : .78);
      brick(left, right, y - .25, sill, out);
      for (let h = sill + .08; h < y + 1.19; h += .2) {
        band(left, right, h, h + .05, out - .07, lintel, out - .15);
      }
      const mid = (left + right) / 2;
      band(mid - .035, mid + .035, sill, y + 1.2, out - .08, silver, out - .15);
    }
    brick(left, right, cap - .33, high, out);
    band(a - .025, b + .025, high, high + .14, out + .08, cornice, -2.26);
  }
}

// Harbour Place. Keep the mapped base and step the brick blades out
// between the pale balcony rails, including the short returns to Boush.
export function harbourPlace(mass, bricks, glass, decks, { ring, top }) {
  const cap = top - 3.28, lobby = 4.64, rise = (cap - lobby) / 8;
  const shell = ring.flatMap((a, i) => {
    if (i !== 10 && i !== 14) return [a];
    const { point, length } = face(mass, a, ring[i + 1]);
    return [a, point(.32), point(.32, -2.18), point(length - .32, -2.18), point(length - .32)];
  });
  block(mass, shell, 0, cap, masonry[2], decks);
  around(mass, ring, (f, i) => {
    if (i === 10 || i === 14) return harbourFront(mass, bricks, glass, f, i === 14, lobby, rise, cap);
    const { length: w, point, band } = f;
    const deep = [2, 4, 6, 9, 15, 17, 21, 25].includes(i);
    const parapet = cap + (deep ? 0.46 : 0.94);
    band(0, w, cap, parapet, 0, masonry[0], -0.31);
    band(-0.04, w + 0.04, parapet, parapet + 0.13, 0.07, cornice, -0.37);
    brickFace(bricks, point(0), point(w), parapet, masonry[0], 0, { rise: 0 });
    if (w < 2) return;
    const bays = Math.max(1, Math.round(w / 5.26));
    const pitch = w / bays;
    const blade = (l, r, depth) => {
      band(l, r, lobby - 0.32, parapet, depth, masonry[2], -0.06);
      brickFace(bricks, point(l, depth), point(r, depth), parapet, masonry[0],
        lobby - 0.32, { rise: lobby - 0.32, offset: l });
      band(l - 0.04, r + 0.04, parapet, parapet + 0.13, depth + 0.07, cornice, 0.07);
    };
    const projection = j => {
      if (!deep || (bays >= 4 && j % 4 === 2)) return 0.28;
      return j % 2 ? 1.34 : 1.76;
    };
    for (let j = 0; j < bays; j++) {
      const l = j * pitch, r = l + pitch;
      lights(glass, f, l + 0.45, r - 0.45, 0.35, lobby - 0.5, 3, bronze, j);
      const depth = projection(j), balcony = depth > 1;
      blade(l, l + 0.4, j ? Math.max(depth, projection(j - 1)) : depth);
      if (j === bays - 1) blade(r - 0.4, r, depth);
      const a = l + 0.4, b = r - (j === bays - 1 ? 0.4 : 0);
      const bars = Math.ceil((b - a) / 0.18);
      for (let k = 0; k < 8; k++) {
        const y = lobby + k * rise;
        lights(glass, f, a + 0.08, b - 0.08, y + (balcony ? 0.05 : 1.08),
          y + rise - 0.6, 3, bronze, k + j);
        if (!balcony) {
          band(a, b, y + 0.94, y + 1.08, 0.18, cornice);
          continue;
        }
        band(a, b, y - 0.24, y, depth, cornice);
        f.panel(a, b, y, y + 0.16, lintel, depth);
        band(a, b, y + 0.98, y + 1.08, depth, lintel, depth - 0.13);
        for (let n = 0; n < bars; n++) {
          const x = a + (n + 0.5) * (b - a) / bars;
          f.panel(x - 0.022, x + 0.022, y + 0.16, y + 0.98, lintel, depth - 0.05);
        }
      }
      band(a, b, cap - 0.41, cap, depth, masonry[0]);
    }
    band(0, w, lobby - 0.41, lobby - 0.32, 0.32, cornice);
  });
  harbourRoof(mass, bricks, glass, decks, ring, cap, top);
}

// Slope the blades back into the opening, leaving a dark air gap
// behind the bottom lip. The wider vents have a central stiffener.
function louvres(mass, { rect, panel, band }, l, r, sill, head, depth) {
  panel(l, r, sill, head, FRONTAGE.tires, -depth + 0.015);
  const rows = Math.round((head - sill) / 0.26), pitch = (head - sill) / rows;
  for (let j = 0; j < rows; j++) {
    const y = sill + j * pitch;
    mass.loft(rect(l, r, -0.09, -0.13), rect(l, r, 0.07 - depth, 0.03 - depth),
      y + 0.02, y + pitch * 0.83, slate, { soffit: true, cap: true });
  }
  if (r - l > 2) {
    const x = (l + r) / 2;
    band(x - 0.046, x + 0.046, sill, head, -0.055, bronze, -depth);
  }
}

// The ventilated monitor sits between two pitches. Scale each hip
// about the same centre so the sheet courses meet at all four ridges
// even where the north and south walls aren't quite parallel.
function pumpRoof(mass, decks, scale) {
  function hip(lower, upper, base, top) {
    mass.loft(lower, upper, base, top, FRONTAGE.patina, { cap: true });
    around(mass, lower, ({ point, length }, i) => {
      const [x, z] = point(0), [u, v] = point(0, -1);
      const [a, b] = upper[i], run = (a - x) * (u - x) + (b - z) * (v - z);
      const plane = [lower[i], point(length), upper[(i + 1) % 4], upper[i]];
      roofSheets(decks, plane, base + 0.025, 0, 1.65, (top - base) / run, FRONTAGE.patina);
    });
  }
  const rim = scale(1);
  block(mass, rim, 5.82, 6.01, slate);
  const monitor = scale(0.53);
  hip(rim, scale(0.51), 6.01, 7.15);
  block(mass, monitor, 7.07, 8.17, bronze);
  around(mass, monitor, ({ band, panel, length: w }) => {
    panel(0.1, w - 0.1, 7.19, 8.1, FRONTAGE.tires, 0.03);
    for (const y of [7.26, 7.48, 7.7, 7.92]) band(0.08, w - 0.08, y, y + 0.09, 0.11, slate);
    const count = Math.round(w / 1.72);
    for (let j = 0; j <= count; j++) {
      const t = 0.09 + (w - 0.18) * j / count;
      band(t - 0.086, t + 0.086, 7.13, 8.17, 0.15, bronze);
    }
  });

  const ridge = face(mass, monitor[0], monitor[1]);
  const mid = ridge.length / 2;
  const eaves = ridge.rect(-0.45, ridge.length + 0.45, 0.43, -5.7);
  block(mass, eaves, 8.15, 8.31, slate);
  const cap = ridge.rect(mid - 1.13, mid + 1.13, -2.55, -2.72);
  hip(eaves, cap, 8.31, 9.54);
  block(mass, cap, 9.54, 9.63, bronze);
}

// The mapped bump on Boush is a lower service bay. Fold the wall
// around the door recess and turn the cast surround into both jambs.
function pumpEntrance(mass, bricks, decks, f) {
  const { length: w, band, point } = f;
  const l = 0.74, r = w - l, mid = w / 2;
  const back = -2.14;
  const wall = [point(0, back), point(0), point(l), point(l, -0.54), point(r, -0.54), point(r), point(w), point(w, back)];
  block(mass, wall, 0, 3.26, masonry[2]);
  around(mass, wall, ({ length, point }, i) => {
    if (i !== 3 && i !== 7) brickFace(bricks, point(0), point(length), 3.26, masonry[2], 0, {});
  });
  for (const x of [l, r]) band(x - 0.12, x + 0.12, 0, 3.26, 0.06, precast, -0.55);
  for (const x of [l, mid]) {
    band(x, x + mid - l, 0, 3.25, -0.44, slate, -0.55);
    band(x + 0.08, x + mid - l - 0.08, 0.12, 3.13, -0.407, FRONTAGE.patina, -0.46);
  }
  band(0, w, 3.26, 3.57, 0.11, precast, back);
  band(0, w, 3.57, 4.58, -0.41, bronze, back);
  for (const x of [0, w - 0.43]) band(x, x + 0.43, 3.57, 4.58, 0, precast, -0.42);
  louvres(mass, f, 0.43, w - 0.43, 3.57, 4.58, 0.41);
  block(mass, f.rect(-0.12, w + 0.12, 0.21, back), 4.58, 4.79, slate, decks);
}

export function quayHouse(mass, bricks, formwork, decks, { ring }) {
  const base = ring.slice(0, 4);
  const centre = base.reduce(([x, z], [u, v]) => [x + u / 4, z + v / 4], [0, 0]);
  const scale = k => base.map(p => p.map((v, i) => centre[i] + k * (v - centre[i])));
  const rim = scale(0.925);
  const sill = 1.94, head = 5.03;
  block(mass, base, 0, 1.16, cornice);
  around(mass, base, ({ point, length }) => {
    brickFace(formwork, point(0), point(length), 1.16, cornice, 0, { scale: 1.72 });
  });
  mass.loft(base, rim, 1.16, 1.39, precast);
  // Trace one continuous recessed shell. Omit the middle opening
  // on the street side where the lower bay joins the main volume.
  const wall = [];
  around(mass, rim, (f, i) => {
    const { point, length: w, band } = f;
    wall.push(rim[i]);
    for (const [low, high] of [[1.39, sill], [head, 5.61]]) {
      brickFace(bricks, point(0), point(w), high, masonry[2], low, { rise: low });
    }
    let start = 0;
    const pitch = (w - 0.76) / 3;
    const vents = i === 3 ? [[0.76, 2.71], [w - 2.07, w - 0.76]]
      : [0, 1, 2].map(j => [0.76 + pitch * j, pitch * (j + 1)]);
    for (const [l, r] of vents) {
      const depth = 0.48;
      wall.push(point(l), point(l, -depth), point(r, -depth), point(r));
      for (const [a, b, offset] of [[point(start), point(l), start],
        [point(l), point(l, -depth), l], [point(r, -depth), point(r), r - depth]]) {
        brickFace(bricks, a, b, head, masonry[2], sill, { offset, rise: sill });
      }
      louvres(mass, f, l, r, sill, head, depth);
      band(l - 0.12, r + 0.12, sill - 0.17, sill, 0.115, precast);
      band(l - 0.16, r + 0.16, head, head + 0.22, 0.085, cornice);
      start = r;
    }
    brickFace(bricks, point(start), point(w), head, masonry[2], sill, { offset: start, rise: sill });
  });
  block(mass, rim, 1.39, sill, masonry[2]);
  block(mass, wall, sill, head, masonry[2]);
  block(mass, rim, head, 5.61, masonry[2]);
  mass.loft(rim, base, 5.61, 5.82, precast);
  pumpRoof(mass, decks, scale);
  pumpEntrance(mass, bricks, decks, face(mass, ring[5], ring[6]));
}
