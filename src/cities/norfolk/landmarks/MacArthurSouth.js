import { FRONTAGE } from '../materials.js';
import { brickPanel } from './parts.js';
import { deckLevel, glassBlocks, rampCuts } from './MacArthur.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';

const { masonry, roofs, precast, lintel, cornice, bronze, slate, silver, recess, tires, patina } = FRONTAGE;

// The west aisle follows City Hall, the east aisle follows the mall.
// Leave the two ends of each ramp clear and turn the formed panels
// and parking stripes with the aisle rather than the world axes.
function stalls(f, formwork, top, start, count, depths) {
  const pitch = 2.72, length = pitch * count;
  const [a, b] = f.point(0), [c, e] = f.point(1);
  for (const d of depths) {
    const [x, z] = f.point(start + length / 2, -d - 2.52);
    const mat = brickPanel(length, 5.04, silver, { scale: 6.2, offset: start, rise: d });
    formwork.add(mat.rotateX(-Math.PI / 2), x, top + 0.025, z, Math.atan2(b - e, c - a));
    for (let i = 0; i <= count; i++) {
      const t = start + pitch * i;
      f.band(t, t + 0.12, top, top + 0.052, -d, lintel, -d - 4.94);
    }
  }
}

// Solid returns under a shallow green metal hip. Keep the service
// doors on the roof and the glazed lobby flush with the street.
function lift(mass, bricks, glass, f, deck, height, depth, taper = 0) {
  const { length: w, band, point } = f;
  // The anchor meets the west tower obliquely. Pull the rear corner
  // back to the party line, carrying the same taper into the hip.
  const hip = d => [
    point(d, -d), point(w - d, -d),
    point(w - d - taper * (1 - 2 * d / depth), d - depth), point(d, d - depth),
  ];
  const shell = hip(0);
  mass.block(shell, { top: height, tone: masonry[0] });
  around(mass, shell, (wall, i) => {
    const n = wall.length;
    const low = i ? deck : 0;
    brickFace(bricks, wall.point(0), wall.point(n), height, masonry[0], low);
    wall.band(0, n, height - 0.71, height - 0.31, 0.28, precast);
    wall.band(0, n, height - 0.31, height, 0.54, lintel);
    if (i === 2) {
      const x = n / 2;
      wall.panel(x - 1.29, x + 1.29, deck + 0.06, deck + 2.72, bronze, 0.072);
      for (const side of [-1, 1]) {
        const t = x + side * 0.59;
        wall.panel(t - 0.55, t + 0.55, deck + 0.08, deck + 2.54, slate, 0.094, silver);
      }
    }
  });
  const x = w / 2, half = Math.min(3.38, x - 1.1);
  glassBlocks(f, x, half, 5.11, height - 1.02, 0.17);
  for (const edge of [x - half, x + half]) band(edge - 0.16, edge + 0.16, 0, height - 0.66, 0.25, lintel);
  lights(glass, f, x - half, x + half, 0.02, 4.67, 4, bronze);
  doors(f, x, half / 2, bronze, 2.76);
  band(x - half - 0.4, x + half + 0.4, 4.56, 5.12, 0.72, precast);
  canopy(mass, f, x - half, x + half, 3.14, 4.57, 2.14, patina);
  const inset = Math.min(depth, w - taper) * 0.49;
  mass.loft(hip(-0.57), hip(inset), height, height + 2.24, patina, { cap: true, soffit: true });
}

// Above the display cases a tall limestone screen conceals the
// deck. The deep pilasters divide pairs of openings over each awning.
function gallery(mass, glass, formwork, f, top) {
  const { length: w, point, band, panel } = f;
  const bays = 11, span = (w - 0.94) / bays;
  band(0, w, 0, top + 0.82, 0, precast, -0.46);
  band(0, w, 4.44, 5.14, 0.46, lintel);
  band(0, w, 5.14, 5.43, 0.56, cornice);
  for (let j = 0; j <= bays; j++) {
    const a = j * span;
    band(a, a + 0.94, 0, 4.44, 0.17, lintel);
    band(a, a + 0.94, 0, 0.95, 0.2, bronze);
    band(a, a + 0.94, 5.42, top + 0.56, 0.61, lintel);
    band(a - 0.17, a + 1.11, top - 0.86, top - 0.37, 0.84, precast);
    if (j === bays) break;
    const l = a + 0.94, r = a + span;
    lights(glass, f, l, r, 0.66, 3.99, 5, bronze, j);
    band(l, r, 0, 0.68, 0.13, precast);
    band(l, r, 0.65, 0.78, 0.18, patina);
    canopy(mass, f, l - 0.23, r + 0.23, 3.37, 4.41, 1.85, patina);
    brickFace(formwork, point(l), point(r), top, precast, 5.42, { scale: 2.4 });
    for (const y of [6.63, top - 1.93]) {
      band(l, r, y - 0.23, y, 0.38, lintel);
      for (let k = 0; k < 10; k++) {
        const x = l + k * (r - l) / 10;
        panel(x + 0.09, x + (r - l) / 10 - 0.09, y + 0.18, y + 0.91, recess, 0.06, cornice);
      }
    }
    for (let k = 0; k < 2; k++) {
      const x = l + k * (r - l) / 2;
      band(x + 0.22, x + (r - l) / 2 - 0.22, 7.98, top - 2.43, 0.18, cornice);
      panel(x + 0.33, x + (r - l) / 2 - 0.33, 8.12, top - 2.6, precast, 0.19, lintel);
    }
  }
  band(0, w, top - 0.37, top + 0.55, 0.75, precast, -0.56);
  band(0, w, top + 0.55, top + 0.94, 1.06, lintel, -0.69);
}

// The crossing stays at grade. Recess the back wall and beams so
// the driveway runs into shadow instead of meeting a painted door.
function passage(mass, f, depth) {
  const { band, length: w, rect } = f;
  band(0, w, 0, 0.026, 0, roofs[1], -depth);
  band(0, w, 0, 4.3, 0.02 - depth, tires, -depth - 0.08);
  for (const x of [0, w - 0.7]) {
    band(x, x + 0.7, 0, 4.3, 0.1, cornice, -depth);
    band(x, x + 0.7, 0.74, 4.3, 0.14, lintel, -0.08);
  }
  for (const t of [0.84, depth / 2, depth - 0.3]) {
    band(0, w, 3.79, 4.31, -t, slate, -t - 0.26);
    band(w / 2 - 1.1, w / 2 + 1.1, 3.72, 3.79, -t, lintel, -t - 0.13);
  }
  const lip = d => rect(0, w, d, -0.2);
  mass.loft(lip(0.2), lip(0.78), 3.57, 4.29, precast, { soffit: true });
  band(0, w, 4.29, 4.63, 0.82, lintel, -0.31);
}

// The floors are continuous around the bends. Keep the voids
// between them open right through to the second line of columns.
function openBays(f, formwork, top, entry = false) {
  const { length: w, point, band, panel } = f;
  const n = Math.max(1, Math.round(w / 8.6)), dx = w / n;
  for (let i = 0; i <= n; i++) {
    const a = Math.max(0, Math.min(w - 0.79, i * dx - 0.395));
    band(a, a + 0.79, 0, top + 1.15, 0.16, lintel, -0.87);
    band(a - 0.06, a + 0.85, top + 1.15, top + 1.39, 0.35, cornice, -0.93);
    if (i === n) break;
    const x = (i + 0.5) * dx;
    band(x - 0.44, x + 0.44, entry ? 4.64 : 0, top - 0.36, -4.7, cornice, -5.56);
  }
  for (let i = entry ? 1 : 0; i <= 5; i++) {
    const y = deckLevel(i, top);
    band(0, w, y, y + 0.93, 0.082, precast, -0.43);
    brickFace(formwork, point(0, 0.083), point(w, 0.083), y + 0.92, precast, y + 0.06, { scale: 2.5 });
    band(0, w, y + 0.93, y + 1.12, 0.24, lintel, -0.48);
    if (i === 5) break;
    const ceiling = deckLevel(i + 1, top);
    band(0, w, ceiling - 0.51, ceiling, 0.14, cornice, -0.37);
    panel(0, w, y + 1.34, y + 1.42, silver, 0.11);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * dx;
      band(x - 0.86, x + 0.86, ceiling - 0.55, ceiling - 0.37, -3.37, lintel, -3.53);
    }
  }
}

// The change of deck height leaves a cross aisle beside the lift.
// Climb along the joint and turn through the gap in the coping.
function transferRamp(mass, seam, lower, top) {
  const { band, rect, length } = seam;
  const start = 18, crest = 72, end = 85, width = 11.2;
  for (const [a, b] of [[0, crest], [end, length]]) {
    band(a, b, top, top + 1.07, 0.15, precast, -0.29);
    band(a, b, top + 1.07, top + 1.24, 0.32, lintel, -0.41);
  }
  const wedge = (a, b, lift, tone) => mass.loft(rect(start, crest, b, a),
    rect(crest - 0.02, crest, b, a), lower + lift, top + lift, tone, { cap: true });
  wedge(0, width - 0.42, 0, roofs[1]);
  band(start, crest, lower, lower + 1.11, width, precast, width - 0.42);
  wedge(width - 0.42, width, 1.11, precast);
  wedge(width / 2 - 0.06, width / 2 + 0.06, 0.036, lintel);
  mass.block(rect(crest, end, width, 0), { base: lower, top, tone: cornice, roof: roofs[1] });
  band(crest, end, top, top + 1.11, width, lintel, width - 0.42);
  band(end - 0.42, end, top, top + 1.11, width, lintel);
}

// Split the two plates at the jog alongside the central lift lobby.
// Keep the original perimeter for the street and camera colliders.
export function southGarage(mass, bricks, glass, { ring, top }, formwork) {
  const wall = i => face(mass, ring[i], ring[i + 1]);
  const axis = face(mass, ring[26], ring[28]);
  const joint = wall(0).point(ring[23][0] - ring[0][0]);
  const lower = top - 2.6;
  const west = [joint, ...ring.slice(23), ring[0]];
  // Chamfer the slab ends to follow the mouths of both driveways.
  const corner = wall(13).point(5.17);
  const left = wall(21).point(wall(21).length - 4.7), right = wall(22).point(4.7);
  const returns = [...ring.slice(10, 13), corner, ...ring.slice(14, 22), left, right, ring[23]];
  const east = [joint, ...ring.slice(1, 10), ...returns];
  const drive = wall(26).length;
  const cut = t => axis.point(drive + t);
  const westCore = [joint, ...ring.slice(23, 26), axis.point(0, -0.46), axis.point(drive - 4.5, -0.46),
    axis.point(drive - 4.5, -10), axis.point(drive + 4.5, -10), cut(4.5), ...ring.slice(28), ring[0]];
  const back = [[246, 457.23], [246, 518], [198, 518], [185, 528], [150, 535], [138.06, 540]];
  const eastCore = [joint, ...ring.slice(1, 10), ...back];
  const plate = (outline, core, y, ramp) => {
    const cuts = rampCuts(mass, y, deckLevel(4, y), [ramp]);
    mass.block(core, { holes: cuts.core, top: y - 0.38, tone: recess, edges: false });
    mass.block(outline, { holes: cuts.slab, base: y - 0.38, top: y, tone: cornice, roof: roofs[3], soffit: true });
  };
  plate(west, westCore, lower, face(mass, axis.point(19, -40), axis.point(76, -40)));
  plate(east, eastCore, top, face(mass, [161, 489], [221, 489]));
  stalls(axis, formwork, lower, 13, 27, [12, 23.6, 28.8, 54, 65.6, 70.8]);
  stalls(axis, formwork, lower, 4, 26, [82.4, 87.6]);
  const straight = face(mass, [138, 454], [246, 454]);
  stalls(straight, formwork, top, 11, 32, [9.3, 21, 26.2, 49, 60.7, 65.9]);

  // The side facing the lower deck gets a brick skin.
  const seam = face(mass, ring[23], joint);
  brickFace(bricks, ring[23], joint, top, masonry[1], lower);
  transferRamp(mass, seam, lower, top);
  for (let i = 0; i < 10; i++) {
    const f = i ? wall(i) : face(mass, joint, ring[1]);
    f.band(0, f.length, top, top + 1.09, 0.03, precast, -0.38);
  }
  gallery(mass, glass, formwork, face(mass, ring[26], cut(-4.5)), lower);
  const portal = face(mass, cut(-4.5), cut(4.5));
  passage(mass, portal, 10);
  portal.band(0, 9, 4.64, lower - 0.38, -9.86, recess, -10);
  for (let i = 2; i < 5; i++) {
    const y = deckLevel(i, lower);
    portal.band(0, 9, y - 0.38, y, 0, slate, -10);
  }
  portal.band(0, 9, 4.25, 4.64, 0, cornice, -10);
  openBays(portal, formwork, lower, true);
  lift(mass, bricks, glass, face(mass, cut(4.5), ring[28]), lower, lower + 4.56, 8, 2.73);
  lift(mass, bricks, glass, wall(24), lower, top + 4.22, 12);

  // Only the outer strip needs the intermediate slabs. Follow the
  // sawtooth plan through the corner to the longer Cumberland wall.
  const aisle = [...returns, ...back.slice().reverse()];
  mass.block(aisle, { top: 0.016, tone: slate, roof: roofs[1], edges: false });
  for (let k = 1; k < 5; k++) {
    const y = deckLevel(k, top);
    mass.block(aisle, { base: y - 0.38, top: y, tone: slate, roof: roofs[1], soffit: true, edges: false });
  }
  const mouth = face(mass, left, right);
  passage(mass, mouth, 11);
  openBays(mouth, formwork, top, true);
  openBays(face(mass, ring[21], left), formwork, top);
  openBays(face(mass, right, ring[23]), formwork, top);
  lift(mass, bricks, glass, wall(18), top, top + 3.36, 9.8);
  for (const i of [14, 15, 16, 17, 19, 20]) openBays(wall(i), formwork, top);
  const side = wall(10);
  lift(mass, bricks, glass, face(mass, ring[10], side.point(11.6)), top, top + 3.96, 8.88);
  openBays(face(mass, side.point(11.6), ring[11]), formwork, top);
  const jamb = wall(11);
  jamb.band(0, jamb.length, 0, top + 1.12, 0.05, precast, -0.68);
  const entry = face(mass, ring[12], corner);
  passage(mass, entry, 9.5);
  openBays(entry, formwork, top, true);
  openBays(face(mass, corner, ring[14]), formwork, top);
}
