import * as THREE from 'three';
import { FRONTAGE as t } from '../materials.js';
import { loggiaLamp, theatreEntrance } from './WellsEntrance.js';
import { brickFace, face, lights } from './StreetFront.js';
import { flyRoof, hallRoof, loggiaRoof } from './WellsRoof.js';
import { roofSheets } from './parts.js';
import { bar, doors, roundel } from './NorthTrim.js';

// Virginia DHR survey 122-0067 and the theatre's historic entrance
// photographs. The curved, suspended marquee projects from the tower.
// Keep the face and the poster cases blank.
function marquee(mass, f, centre) {
  const { point, rect } = f;
  const width = 4.85, count = 24;
  const front = u => 2.26 + 0.98 * (1 - (u / width) ** 2);
  for (let i = 0; i < count; i++) {
    const a = width * (2 * i / count - 1), b = a + 2 * width / count;
    const lip = (out, back) => [point(centre + a, front(a) + out), point(centre + b, front(b) + out),
      point(centre + b, back ?? front(b) - 0.12), point(centre + a, back ?? front(a) - 0.12)];
    mass.block(lip(0, 1.94), { base: 3.31, top: 3.84, tone: t.bronze, soffit: true, edges: false });
    // Rolled metal moulding between a narrow top bead and the fringe.
    mass.block(lip(0.068), { base: 3.28, top: 3.37, tone: t.bronze, edges: false, soffit: true });
    mass.loft(lip(0.018), lip(0.134), 3.37, 3.55, t.slate);
    mass.loft(lip(0.134), lip(0.052), 3.55, 3.77, t.roofs[1]);
    mass.block(lip(0.092), { base: 3.77, top: 3.86, tone: t.silver, edges: false });
    const x = (a + b) / 2, u = centre + x, z = front(x);
    const tip = r => rect(u - r, u + r, z + r, z - r);
    mass.loft(tip(0.021), tip(0.117), 3.08, 3.29, t.shop);
    if (i % 2) {
      f.band(u - 0.028, u + 0.028, 3.25, 3.319, z - 0.14, t.slate, 0.12);
      for (const d of [0.79, z - 0.37]) {
        f.band(u - 0.091, u + 0.091, 3.208, 3.254, d + 0.089, t.lintel, d - 0.089);
      }
    }
    mass.loft(tip(0.089), tip(0.026), 3.86, 3.986, t.bronze, { cap: true });
  }
  // The shallow hanging box is set well behind the curved fringe.
  // Retain its bronze rails and framed returns with blank opal faces.
  const l = centre - 3.78, r = centre + 3.78;
  for (const u of [l + 0.18, centre, r - 0.18]) {
    f.band(u - 0.046, u + 0.046, 3.08, 3.32, 1.86, t.bronze, 1.76);
  }
  f.band(l, r, 2.59, 3.09, 2.042, t.bronze, 1.58);
  for (const y of [2.54, 3.068]) {
    f.band(l - 0.08, r + 0.08, y, y + 0.066, 2.095, t.slate, 1.527);
    f.band(l - 0.04, r + 0.04, y + 0.019, y + 0.042, 2.108, t.shop, 2.091);
  }
  for (const u of [l, centre, r]) {
    f.band(u - 0.054, u + 0.054, 2.6, 3.07, 2.071, t.bronze, 1.558);
  }
  for (const [a, b] of [[l, centre], [centre, r]]) {
    f.panel(a + 0.08, b - 0.08, 2.645, 3.029, t.cornice, 2.055, t.lintel);
  }
  for (const u of [l, r]) {
    f.band(u - 0.071, u + 0.071, 2.645, 3.029, 1.986, t.cornice, 1.636);
  }

  // Two chain stays land on the stone bosses above the bronze screen.
  for (const offset of [-3.18, 3.18]) {
    const x = centre + offset;
    const link = z => rect(x - 0.028, x + 0.028, z + 0.039, z - 0.039);
    const anchor = front(offset) - 0.12;
    mass.loft(link(anchor), link(0.37), 3.82, 7.18, t.slate);
    for (let i = 1; i < 22; i++) {
      const d = anchor + (0.37 - anchor) * i / 22, y = 3.82 + 3.36 * i / 22;
      f.band(x - 0.04, x + 0.04, y - 0.028, y + 0.028, d + 0.051, t.silver, d - 0.051);
    }
    roundel(mass, f, x, 7.18, 0.19, 0.406, t.precast, 10);
  }
}

function bracket(mass, f, x, y, out) {
  const part = d => f.rect(x - 0.095, x + 0.095, d, 0);
  mass.loft(part(0.28), part(out), y - 0.72, y - 0.16, t.precast);
  f.band(x - 0.137, x + 0.137, y - 0.16, y, out + 0.04, t.lintel);
}

const balcony = 8.13, setback = 1.35, spring = 10.09, radius = 1.3;

// Build a continuous running bond around the openings. Local +X runs
// from the right jamb to the left, with the arch headers laid radially.
function archedWall(bricks, f, { base, top, count, spring, radius, depth, tone, trim, oculus = false }) {
  const width = f.length, pitch = width / count;
  const [x, z] = f.point(width), [u, v] = f.point(0);
  const turn = Math.atan2(z - v, u - x);
  const solid = (shape, thickness, color, centre) => {
    const wall = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: oculus ? 20 : 10 });
    const { position, uv, normal } = wall.attributes;
    const tint = new THREE.Color(color), colors = [];
    for (let i = 0; i < position.count; i++) {
      const a = position.getX(i), b = position.getY(i);
      const side = Math.abs(normal.getZ(i)) < 0.9;
      let along = a, rise = b;
      if (centre !== undefined) {
        const dy = b - spring, radial = Math.hypot(a - centre, dy) - radius;
        if (oculus) {
          // Turn the bricks on end and mirror the joints at the spring.
          along = radial + 0.057;
          rise = 20 * (0.88 / 12) * Math.atan2(Math.abs(dy), a - centre) / Math.PI;
        } else {
          along = radius * Math.atan2(Math.max(0, dy), a - centre);
          rise = radial;
        }
      }
      if (side) {
        along = position.getZ(i);
        rise = Math.abs(normal.getY(i)) > 0.7 ? a : b;
      }
      uv.setXY(i, along / 1.76, rise / 0.88);
      colors.push(tint.r, tint.g, tint.b);
    }
    wall.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    wall.translate(0, 0, centre === undefined ? -depth : 0.035);
    bricks.add(wall, x, 0, z, turn);
  };
  const profile = new THREE.Shape();
  profile.moveTo(0, base);
  for (let i = 0; i < count; i++) {
    const mid = (i + 0.5) * pitch;
    if (oculus) {
      const opening = new THREE.Path();
      opening.absarc(mid, spring, radius, 0, Math.PI * 2, true);
      profile.holes.push(opening);
      // Join matching inner and outer chords so every bed joint
      // points at the centre, even across the crown of the ring.
      const courses = Array.from({ length: 40 }, (_, j) => {
        const at = (i, r) => new THREE.Vector2(mid + r * Math.cos(i * Math.PI / 20),
          spring + r * Math.sin(i * Math.PI / 20));
        return new THREE.Shape([at(j, radius + 0.19), at(j + 1, radius + 0.19),
          at(j + 1, radius - 0.025), at(j, radius - 0.025)]);
      });
      solid(courses, 0.11, trim, mid);
      continue;
    }
    profile.lineTo(mid - radius, base);
    profile.absarc(mid, spring, radius, Math.PI, 0, true);
    profile.lineTo(mid + radius, base);
    const rim = new THREE.Shape();
    rim.absarc(mid, spring, radius + 0.19, 0, Math.PI, false);
    rim.absarc(mid, spring, radius - 0.025, Math.PI, 0, true);
    rim.closePath();
    solid(rim, 0.11, trim, mid);
  }
  profile.lineTo(width, base);
  profile.lineTo(width, top);
  profile.lineTo(0, top);
  profile.closePath();
  solid(profile, depth + 0.05, tone);
}

const arcadeBase = 4.01, arcadeDepth = 0.29;

// The restoration photographs show paired opal globes on the broad
// brick piers, above the low posts along the edge of the brick apron.
function pierLamps(mass, f, x) {
  const { band, point } = f;
  band(x - 0.078, x + 0.078, 2.64, 2.91, 0.152, t.bronze);
  band(x - 0.26, x + 0.26, 2.76, 2.81, 0.265, t.bronze, 0.204);
  for (const s of [-1, 1]) {
    const u = x + s * 0.219;
    bar(mass, f, x, 2.68, u, 2.8, 0.036, 0.25, t.bronze);
    band(u - 0.057, u + 0.057, 2.79, 2.9, 0.296, t.bronze, 0.17);
    const globe = r => Array.from({ length: 8 }, (_, i) =>
      point(u + r * Math.cos(i * Math.PI / 4), 0.233 - r * Math.sin(i * Math.PI / 4)));
    const profile = [[2.88, 0.076], [2.95, 0.151], [3.05, 0.171], [3.16, 0.128], [3.21, 0.046]];
    for (let i = 1; i < profile.length; i++) {
      const [y, r] = profile[i - 1], [h, radius] = profile[i];
      mass.loft(globe(r), globe(radius), y, h, t.lintel, { cap: i === profile.length - 1 });
    }
  }
}

// The broad lower lights span pairs of upstairs arches. Cut the
// returns into the shell, with a deeper recess for each double exit.
// The narrow corner pier is shared by the two elevations.
function arcadeBaseCuts(mass, bricks, glass, f, divisions) {
  const { point, band, length } = f;
  const pitch = length / divisions.at(-1), cuts = [];
  const bond = (a, b, low, high, offset) =>
    brickFace(bricks, a, b, high, t.masonry[3], low, { offset, rise: low });
  let start = 0;
  for (let i = 1; i < divisions.length; i++) {
    const exit = i === 1, depth = exit ? 0.58 : 0.31;
    const l = divisions[i - 1] * pitch + (exit ? 0.39 : 0.45);
    const r = divisions[i] * pitch - (exit ? 0.29 : 0.45);
    const a = point(l), b = point(l, -depth), c = point(r, -depth), d = point(r);
    cuts.push(a, b, c, d);
    bond(point(start), a, 0, arcadeBase, -l);
    bond(a, b, 0, 3.62, -depth);
    bond(c, d, 0, 3.62, 0);
    if (i > 1) pierLamps(mass, f, (start + l) / 2);
    const reveal = face(mass, b, c), w = reveal.length;
    const sill = exit ? 0.035 : 0.63;
    lights(glass, reveal, 0, w, sill, 2.47, 2, t.bronze, i);
    lights(glass, reveal, 0, w, 2.47, 3.62, 2, t.bronze, i + 1);
    reveal.band(0, w, 2.424, 2.523, 0.127, t.bronze);
    if (exit) {
      doors(reveal, w / 2, w / 2 - 0.054, t.bronze, 2.44);
      band(l, r, 0, sill, 0.12, t.precast, -depth);
      band(l + 0.08, r - 0.08, sill, 0.043, -0.04, t.slate, -0.39);
    } else {
      band(l, r, 0, sill - 0.065, 0, t.masonry[3], -depth);
      bond(a, d, 0, sill - 0.065, -r);
      band(l, r, sill - 0.065, sill, 0.067, t.stone, -depth);
      reveal.band(w / 2 - 0.094, w / 2 + 0.094, sill, 3.62, 0.168, t.bronze);
    }
    band(l, r, 3.62, arcadeBase, 0, t.cornice, -depth);
    start = r;
  }
  bond(point(start), point(length), 0, arcadeBase, -length);
  return cuts;
}

// Dark ceramic borders frame the small geometric insets between
// the arches. Each diamond is two tapers, flush with the tile field.
function arcadeTile(mass, f, x) {
  f.band(x - 0.278, x + 0.278, 4.48, 5.99, 0.092, t.masonry[2]);
  f.panel(x - 0.216, x + 0.216, 4.57, 5.9, t.precast, 0.105);
  for (const y of [4.87, 5.235, 5.6]) {
    const rim = r => f.rect(x - r, x + r, 0.135, 0.096);
    mass.loft(rim(0.01), rim(0.143), y - 0.176, y, t.bronze);
    mass.loft(rim(0.143), rim(0.01), y, y + 0.176, t.bronze);
    f.panel(x - 0.054, x + 0.054, y - 0.064, y + 0.064, t.shop, 0.14);
  }
}

// Recess the glazing behind the brick soffits. The same stone jambs
// and divided fanlights turn the corner above the last two shops.
function arcadeWindows(mass, bricks, glass, f, top, count, r) {
  const { point, band, rect, length } = f;
  const pitch = length / count, head = 6.31, sill = 4.42;
  archedWall(bricks, f, { base: arcadeBase, top, count, spring: head, radius: r,
    depth: arcadeDepth, tone: t.masonry[3], trim: t.precast });
  const back = face(mass, point(0, -arcadeDepth), point(length, -arcadeDepth));
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch;
    // The brick opening masks the upper corners of the reflective pane.
    glass.panel(back.point(x - r), back.point(x + r), sill, head + r, t.windows[i % 3], 0.046, t.sky);
    for (const y of [sill, 5.49, head]) back.band(x - r, x + r, y, y + 0.057, 0.113, t.bronze, 0.045);
    for (const side of [-1, 1]) {
      const u = x + side * r / 3, stile = x + side * (r - 0.036);
      back.band(u - 0.02, u + 0.02, head, head + r * 0.95, 0.104, t.bronze, 0.045);
      back.band(stile - 0.028, stile + 0.028, sill, head, 0.108, t.bronze);
      bracket(mass, f, x + side * (pitch / 2 - 0.156), 7.83, 0.72);
    }
    if (i) arcadeTile(mass, f, i * pitch);
    const key = w => rect(x - w, x + w, 0.206, 0.035);
    mass.loft(key(0.072), key(0.114), head + r - 0.04, head + r + 0.23, t.lintel,
      { cap: true, soffit: true });
    const lip = d => rect(x - r - 0.17, x + r + 0.17, d, -arcadeDepth);
    band(x - r, x + r, arcadeBase, sill - 0.055, 0, t.masonry[3], -arcadeDepth);
    brickFace(bricks, point(x - r), point(x + r), sill - 0.055, t.masonry[3], arcadeBase,
      { offset: -x - r, rise: arcadeBase });
    mass.loft(lip(0.29), lip(-0.2), sill - 0.055, sill, t.lintel, { cap: true });
  }
}

// Recess the paired lights behind the open arcade. The dark transoms
// and blind lower panels remain visible through the gaps in the guard.
function loggiaBay(mass, f, x) {
  const { band, panel } = f;
  const key = w => f.rect(x - w, x + w, 0.21, 0.04);
  mass.loft(key(0.098), key(0.158), spring + radius - 0.08, spring + radius + 0.27, t.precast,
    { cap: true, soffit: true });
  const back = -setback;
  band(x - 1.09, x + 1.09, balcony, 10.83, back + 0.08, t.bronze, back);
  for (const side of [-1, 1]) {
    const u = x + side * 0.525;
    panel(u - 0.46, u + 0.46, 8.29, 8.82, t.recess, back + 0.094);
    for (const [a, b] of [[8.91, 10.17], [10.26, 10.74]]) {
      panel(u - 0.46, u + 0.46, a, b, t.lancet, back + 0.094, t.windows[3]);
    }
    panel(u - 0.02, u + 0.02, 8.91, 10.74, t.bronze, back + 0.11);
  }
  band(x - 1.17, x + 1.17, 10.83, 10.96, back + 0.17, t.stone, back);

  // Two rails tie the pickets into the piers on either side of the globe.
  for (let k = -6; k <= 6; k++) {
    const a = x + k * 0.2;
    band(a - 0.025, a + 0.025, 8.24, 8.91, 0.447, t.bronze, 0.397);
  }
  for (const y of [8.19, 8.88]) band(x - 1.37, x + 1.37, y, y + 0.075, 0.48, t.bronze, 0.36);
  for (const side of [-1, 1]) {
    const a = x + side * 1.33;
    band(a - 0.047, a + 0.047, balcony, 8.98, 0.48, t.slate, 0.035);
  }
  loggiaLamp(mass, f, x);
}

export function wellsFront(mass, f, left, top) {
  const { length: w, band } = f;
  const tower = (w - left) / 3;
  const centre = (w + left) / 2;
  // Recessed upper loggia, stone balcony and pierced guard.
  band(left, w, 7.76, 8.02, 0.51, t.stone);
  band(left - 0.05, w + 0.05, 8.02, balcony, 0.57, t.precast, -setback);
  for (let j = 0; j < 3; j++) {
    const x = left + (j + 0.5) * tower;
    loggiaBay(mass, f, x);
  }
  for (let j = 0; j <= 3; j++) {
    const x = left + j * tower;
    band(x - 0.17, x + 0.17, balcony, top, 0.17, t.masonry[1]);
    band(x - 0.24, x + 0.24, balcony, 8.45, 0.23, t.stone);
    band(x - 0.27, x + 0.27, 8.45, 8.54, 0.28, t.precast);
    band(x - 0.38, x + 0.38, spring - 0.18, spring - 0.09, 0.21, t.stone);
    band(x - 0.46, x + 0.46, spring - 0.09, spring, 0.27, t.precast, -0.5);
    for (const d of [-0.147, 0.147]) bracket(mass, f, x + d, top, 0.92);
  }
  loggiaRoof(mass, f, left, top);
  marquee(mass, f, centre);
}

// The circular stage vents are set back inside the brick reveals.
// Pitch each blade down towards the street and clip both edges to
// the chord at their respective heights. The centre stile sits behind.
function flyVent(mass, bricks, f, base, top, y) {
  const { rect, panel, band, length: w } = f;
  const x = w / 2, depth = 0.38, radius = 0.88;
  archedWall(bricks, f, { base, top, count: 1, spring: y, radius, depth,
    tone: t.masonry[2], trim: t.masonry[0], oculus: true });
  panel(x - radius, x + radius, y - radius, y + radius, t.tires, -depth);
  band(x - 0.038, x + 0.038, y - radius, y + radius, -0.26, t.bronze, -depth);
  const chord = (dy, d) => {
    const half = Math.sqrt(radius ** 2 - dy ** 2);
    return rect(x - half, x + half, d, d - 0.035);
  };
  for (let i = -5; i <= 5; i++) {
    const low = i * 0.15 - 0.046, high = low + 0.092;
    mass.loft(chord(low, -0.065), chord(high, -0.24), y + low, y + high, t.bronze,
      { cap: true, soffit: true });
    const lip = chord(low, -0.059);
    mass.loft(lip, lip, y + low - 0.021, y + low + 0.002, t.roofs[1], { soffit: true });
  }
}

// The DHR survey describes a separate red brick auditorium behind
// the buff arcade. The eastern three of nine bays carry the fly loft.
// Follow the skew between the two streets and the kink in the rear wall.
export function wellsBlock(mass, bricks, decks, glass, ring) {
  const front = face(mass, ring[3], ring[4]);
  const width = front.length, tower = width - 10.5;
  const top = 12.2, arcade = 8.87, hall = 17.45, loft = 23.8;
  const blend = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
  const rear = x => blend(ring[2], ring[0], x / width);
  const line = x => blend(front.point(x), rear(x), 0.2);
  const cut = width / 3;
  const corner = line(0), step = line(cut), end = line(width);
  const block = (outline, height, tone, base = 0) => {
    mass.block(outline, { base, top: height, tone, roof: t.roofs[1], edges: false });
    roofSheets(decks, outline, height + 0.027, 0);
  };
  // The upper arches and parapet keep the original street line.
  // Each lower opening steps back behind the shared corner pier.
  const shops = [ring[3], front.point(tower), line(tower), corner];
  const side = face(mass, corner, ring[3]);
  const street = face(mass, ring[3], shops[1]);
  const displays = arcadeBaseCuts(mass, bricks, glass, street, [0, 1, 3, 5, 7, 9, 11]);
  const returns = arcadeBaseCuts(mass, bricks, glass, side, [0, 1, 2]);
  mass.block([ring[3], ...displays, ...shops.slice(1), ...returns], { top: arcadeBase, tone: t.recess, edges: false });
  mass.block([front.point(arcadeDepth, -arcadeDepth), front.point(tower, -arcadeDepth),
    line(tower), side.point(0, -arcadeDepth)], { base: arcadeBase, top: arcade, tone: t.recess, edges: false });
  roofSheets(decks, shops, arcade + 0.027, 0);
  arcadeWindows(mass, bricks, glass, street, arcade, 11, 0.77);
  arcadeWindows(mass, bricks, glass, side, arcade, 2, 0.84);
  const base = [front.point(tower), ring[4], end, line(tower)];
  const entries = theatreEntrance(mass, glass, front, tower);
  mass.block([base[0], ...entries, ...base.slice(1)], { top: 3.31, tone: t.recess, edges: false });
  mass.block(base, { base: 3.31, top: balcony, tone: t.masonry[3], soffit: true, edges: false });
  // Leave solid end returns to close the balcony at both party walls.
  const upper = [base[0], front.point(tower + 0.32), front.point(tower + 0.32, -setback),
    front.point(width - 0.32, -setback), front.point(width - 0.32), ...base.slice(1)];
  mass.block(upper, { base: balcony, top, tone: t.recess, edges: false });
  roofSheets(decks, base, top + 0.027, 0);
  archedWall(bricks, face(mass, base[0], ring[4]), { base: balcony, top, count: 3, spring, radius,
    depth: 0.49, tone: t.brick[0], trim: t.masonry[1] });
  brickFace(bricks, line(tower), base[0], top, t.brick[0], arcade, { rise: arcade });
  // The common wall is exposed above the auditorium roof. Stop
  // the solid backing at the vent storey on all four elevations.
  const split = blend(ring[2], ring[1], cut / (ring[2][0] - ring[1][0]));
  const stage = [corner, step, split, ring[2]];
  const ventBase = hall + 0.51, ventHead = loft - 0.93;
  mass.block(stage, { top: ventBase, tone: t.masonry[0], edges: false });
  block(stage, loft, t.masonry[0], ventHead);
  flyRoof(mass, stage, loft);
  block([step, end, ring[0], ring[1], split], hall, t.masonry[0]);
  brickFace(bricks, ring[4], end, top, t.masonry[3]);
  brickFace(bricks, front.point(tower), ring[4], balcony, t.brick[0], 3.31, { rise: 3.31 });

  // The early street view shows nine blind panels with a sawtooth
  // brick head and a pale diamond under each dip in the parapet.
  function bays(a, b, count, base, height, street = false) {
    const f = face(mass, a, b);
    const { band, point, rect, length: w } = f, pitch = w / count;
    const brick = (l, r, y, high, out, tone = t.masonry[0]) => {
      band(l, r, y, high, out, t.masonry[0]);
      brickFace(bricks, point(l, out), point(r, out), high, tone, y, { offset: l, rise: y });
    };
    brickFace(bricks, a, b, height === loft ? ventBase : height, t.masonry[2], base, { rise: base });
    if (!base) {
      band(0, w, 0, 0.62, 0.18, t.stone);
      brick(0, w, 0.62, 1.17, 0.15, t.masonry[1]);
      band(0, w, 1.17, 1.31, 0.21, t.cornice);
    }
    if (base < hall) {
      for (let i = 0; i <= count; i++) {
        const x = pitch * i;
        const l = Math.max(0, x - 0.285), r = Math.min(w, x + 0.285);
        brick(l, r, base || 1.31, hall - 1.42, 0.234);
        if (i === count) continue;
        const right = x + pitch - 0.285, centre = x + pitch / 2;
        band(r, right, hall - 1.68, hall - 1.42, 0.115, t.masonry[2]);
        const teeth = Math.round((right - r) / 0.43);
        for (let j = 0; j < teeth; j++) {
          const u = r + (right - r) * (j + 0.5) / teeth;
          // Keep the distant party-wall returns in the same shadow band.
          if (street) {
            band(u - 0.108, u + 0.108, hall - 1.74, hall - 1.42, 0.22, t.masonry[0], 0.08);
          } else {
            f.panel(u - 0.108, u + 0.108, hall - 1.68, hall - 1.42, t.masonry[0], 0.14);
          }
        }
        const diamond = radius => rect(centre - radius, centre + radius, 0.266, 0.18);
        mass.loft(diamond(0.01), diamond(0.33), hall - 0.96, hall - 0.48, t.stone);
        mass.loft(diamond(0.33), diamond(0.01), hall - 0.48, hall, t.precast);
      }
      brick(0, w, hall - 1.42, hall + 0.36, 0.195);
    }

    // The fly loft rises above the eastern three bays. The renovation
    // photos show a single large recessed field on the short elevation.
    if (height === loft) {
      if (base < hall) band(0, w, hall + 0.36, hall + 0.51, 0.245, t.masonry[2]);
      const bottom = base === hall ? hall : hall + 0.51;
      const piers = count === 3 ? [0, 3] : [0, 2, count - 2, count];
      for (const i of piers) {
        brick(Math.max(0, i * pitch - 0.48), Math.min(w, i * pitch + 0.48), bottom, ventHead, 0.205);
      }
      flyVent(mass, bricks, f, ventBase, ventHead, loft - 3.13);
      band(0, w, loft - 1.1, ventHead, 0.144, t.masonry[2]);
      brick(0, w, ventHead, loft + 0.36, 0.195);
    }

    // The low coping steps up over each pier. Only the broad corner
    // shoulders break the skyline on the taller stage house.
    band(0, w, height + 0.36, height + 0.47, 0.25, t.stone, -0.24);
    const shoulder = height === loft ? 1.04 : 0.51;
    for (let i = 0; i <= count; i++) {
      if (height === loft && i > 0 && i < count) continue;
      const l = Math.max(0, i * pitch - shoulder), r = Math.min(w, i * pitch + shoulder);
      band(l, r, height + 0.35, height + 0.74, 0.26, t.masonry[0], -0.25);
      band(l - 0.04, r + 0.04, height + 0.74, height + 0.85, 0.31, t.stone, -0.3);
    }
  }
  bays(ring[2], corner, 7, 0, loft, true);
  bays(corner, step, 3, arcade, loft, true);
  bays(step, end, 6, arcade, hall, true);
  bays(end, ring[0], 6, 0, hall);
  bays(ring[0], ring[1], 2, 0, hall);
  bays(ring[1], split, 4, 0, hall);
  bays(split, ring[2], 3, 0, loft);
  bays(step, split, 6, hall, loft);
  // A shallow pitched cover runs from the fly wall to the west
  // parapet. Inset the ridgeline from both ends of the auditorium.
  const roof = (x, v) => blend(line(x), rear(x), v);
  const course = (a, b) => [roof(a, b), roof(width - a + cut, b),
    roof(width - a + cut, 1 - b), roof(a, 1 - b)];
  hallRoof(mass, decks, course(cut + 0.4, 0.038), course(cut + 4.2, 0.49), hall + 0.03, hall + 2.46);
  return { front, top, towerStart: tower, corner };
}
