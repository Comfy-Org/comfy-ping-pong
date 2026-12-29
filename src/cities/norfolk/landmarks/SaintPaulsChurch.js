import { FRONTAGE as t } from '../materials.js';
import { brickPanel, roofSheets } from './parts.js';
import { around, brickFace, face, sash } from './StreetFront.js';
import { bar, fanlight, roundel } from './NorthTrim.js';

// St Paul's own churchyard photographs show a traceried wheel on
// the bell tower and another above the white pedimented transept doors.
function wheel(mass, f, x, y, r) {
  roundel(mass, f, x, y, r + 0.14, 0.176, t.lintel, 24);
  roundel(mass, f, x, y, r, 0.207, t.lancet, 24);
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 5;
    bar(mass, f, x, y, x + r * Math.cos(a), y + r * Math.sin(a), 0.05, 0.24, t.lintel);
  }
  roundel(mass, f, x, y, 0.162, 0.265, t.lintel, 10);
  roundel(mass, f, x, y, 0.102, 0.278, t.bronze, 10);
}

// Only the head of an arched opening needs curved geometry.
function archHead(mass, f, x, spring, radius, depth, tone) {
  const cut = angle => {
    const w = Math.max(0.004, radius * Math.cos(angle));
    return f.rect(x - w, x + w, depth, depth - 0.062);
  };
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 16, b = a + Math.PI / 16;
    mass.loft(cut(a), cut(b), spring + radius * Math.sin(a), spring + radius * Math.sin(b), tone);
  }
}

function parishDoor(mass, f, pediment) {
  const { band, panel, rect } = f, x = f.length / 2;
  panel(x - 0.86, x + 0.86, 0.09, 3.43, t.lintel, 0.158);
  for (const s of [-1, 1]) {
    const a = x + s * 0.44;
    for (const y of [0.31, 1.12, 1.95, 2.72]) {
      panel(a - 0.328, a + 0.328, y, y + 0.535, t.cornice, 0.169);
      panel(a - 0.283, a + 0.283, y + 0.053, y + 0.486, t.lintel, 0.176);
    }
    band(x + s * 0.126 - 0.029, x + s * 0.126 + 0.029, 1.23, 1.49, 0.229, t.shop, 0.16);
    const j = x + s * 1.085;
    band(j - 0.124, j + 0.124, 0.1, 3.56, 0.213, t.precast);
    band(j - 0.165, j + 0.165, 3.34, 3.56, 0.266, t.lintel);
  }
  panel(x - 0.019, x + 0.019, 0.08, 3.43, t.bronze, 0.181);
  band(x - 1, x + 1, 3.43, 3.56, 0.214, t.lintel);
  if (pediment) {
    band(x - 1.28, x + 1.28, 3.56, 3.82, 0.36, t.lintel);
    const end = w => rect(x - w, x + w, 0.28, 0.01);
    mass.loft(end(1.3), end(0.012), 3.82, 4.65, t.precast);
    for (const s of [-1, 1]) {
      bar(mass, f, x + s * 1.38, 3.78, x, 4.73, 0.126, 0.38, t.lintel);
    }
    wheel(mass, f, x, 5.99, 1.01);
  } else {
    archHead(mass, f, x, 3.56, 1.08, 0.153, t.lintel);
    archHead(mass, f, x, 3.56, 0.92, 0.17, t.lancet);
    fanlight(mass, f, x, 3.56, 0.91, t.lintel);
  }
}

// The brick tower rises from the narrow west link. Each face has a
// pair of vents above the wheel and a stepped, recessed battlement.
function bellTower(mass, bricks, outline, base) {
  const top = 13.2;
  mass.block(outline, { base, top, tone: red, roof: t.roofs[1] });
  around(mass, outline, f => {
    const { length: w, panel, band } = f;
    brickFace(bricks, f.point(0), f.point(w), top, red, base, { rise: base });
    band(0, w, 9.47, 9.71, 0.153, t.masonry[0]);
    band(0, w, 12.82, top, 0.24, t.masonry[2]);
    band(0, w, top, top + 0.44, 0.13, t.masonry[0], -0.31);
    const n = 4;
    for (let j = 0; j <= n; j++) {
      const x = w * j / n, h = top + (j === n / 2 ? 1.23 : j % n === 0 ? 1.07 : 0.85);
      const a = Math.max(-0.1, x - 0.48), b = Math.min(w + 0.1, x + 0.48);
      band(a, b, top + 0.44, h, 0.129, t.masonry[0], -0.3);
      band(a - 0.04, b + 0.04, h, h + 0.091, 0.178, t.masonry[2], -0.35);
    }
    for (const x of [w / 2 - 0.85, w / 2 + 0.85]) {
      archHead(mass, f, x, 11.92, 0.687, 0.114, t.masonry[2]);
      archHead(mass, f, x, 11.92, 0.577, 0.128, t.precast);
      panel(x - 0.592, x + 0.592, 10.27, 11.92, t.recess, 0.136);
      for (let k = 0; k < 10; k++) {
        const y = 10.31 + k * 0.188;
        band(x - 0.572, x + 0.572, y, y + 0.112, 0.187, t.lintel, 0.118);
      }
    }
    wheel(mass, f, w / 2, 7.34, 1.07);
  });
}

// Plain headstones and low ledgers in short groups, set out in the
// nave's coordinate frame. These are representative placements. Stop
// each row before the mapped path or the next mature tree.
function churchyard(mass, wall) {
  const { rect, band } = wall;
  const groups = [
    [7, 3, 5], [10, 3, 5, 13], [13, 3, 5, 13, 15, 23, 25, 27, 29, 33, 35, 37],
    [16, 11, 13, 15, 17, 25, 27, 29, 35, 37, 39], [19, 9, 11, 15, 17, 27, 31, 33, 35, 39],
    [22, 7, 9, 11, 13, 15, 17, 19, 27, 29, 31, 33, 37, 39],
    [25, 5, 7, 9, 15, 17, 19, 27, 29], [28, 1, 3, 7, 9, 13, 15, 17, 19],
  ];
  for (const [z, ...stations] of groups) {
    for (const x of stations) {
      const k = x * 13 + z * 7, slab = k % 4 === 1;
      const tone = [t.precast, t.cornice, t.roofs[0], t.lintel, t.stone][k % 5];
      const y = 0.48 + 0.082 * (k % 6);
      if (slab) {
        band(x - 0.41, x + 0.41, 0, 0.16, z + 0.77, t.cornice, z - 0.77);
        band(x - 0.45, x + 0.45, 0.16, 0.24, z + 0.82, tone, z - 0.82);
      } else {
        band(x - 0.41, x + 0.41, 0, 0.126, z + 0.21, t.roofs[1], z - 0.21);
        const cut = r => rect(x - r, x + r, z + 0.096, z - 0.096);
        mass.block(cut(0.306), { base: 0.126, top: y, tone, edges: false });
        mass.loft(cut(0.306), cut(0.217), y, y + 0.106, tone);
        mass.loft(cut(0.217), cut(0.08), y + 0.106, y + 0.156, tone, { cap: true });
      }
    }
  }
}

// The tall nave lights and the short windows of the west vestibule
// share a brick arch and a pale sash. Keep the tracery above the glass.
const red = t.masonry[0], eaves = 7.4;
function archedLight(mass, glass, f, x, small = false) {
  const radius = small ? 0.42 : 0.83;
  const sill = small ? 1.09 : 1.32, spring = small ? 2.83 : 5.02;
  const l = x - radius, r = x + radius;
  archHead(mass, f, x, spring, radius + 0.17, 0.069, t.masonry[2]);
  archHead(mass, f, x, spring, radius, 0.095, t.lintel);
  archHead(mass, f, x, spring, radius - 0.09, 0.11, t.lancet);
  sash(glass, f, x, 2 * radius, sill, spring, 2, 0.065);
  fanlight(mass, f, x, spring, radius - 0.07, t.lintel);
  f.band(l - 0.09, r + 0.09, sill - 0.11, sill, 0.21, t.precast);
  for (const side of [-1, 1]) {
    const u = x + side * radius / 2;
    f.panel(u - 0.023, u + 0.023, sill, spring, t.lintel, 0.19);
  }
  if (!small) for (const y of [2.17, 3.06, 4.1]) f.panel(l, r, y, y + 0.05, t.lintel, 0.19);
}

// Run each roof from one brick gable to the other. Both ridges meet
// at the same height, so the intersecting slopes form their own valleys.
function pitchedRoof(mass, bricks, decks, a, b, depth) {
  const front = face(mass, a, b), half = front.length / 2;
  const back = face(mass, front.point(front.length, -depth), front.point(0, -depth));
  const rise = 4.28, high = eaves + rise;
  const section = r => front.rect(half - r, half + r, 0.17, -depth - 0.17);
  const low = section(half + 0.32), crest = section(0.045);
  mass.loft(low, crest, eaves, high, t.slate, { cap: true, soffit: true });
  for (const i of [1, 3]) {
    const j = (i + 1) % 4;
    roofSheets(decks, [low[i], low[j], crest[j], crest[i]], eaves + 0.025,
      0, 0.83, rise / (half + 0.32 - 0.045), t.windows[1]);
    const x = i === 1 ? front.length : 0;
    front.band(x - 0.29, x + 0.29, eaves - 0.22, eaves, 0.14, t.lintel, -depth - 0.14);
  }
  for (const f of [front, back]) {
    // Cut the same running bond as the wall at the rake.
    const panel = brickPanel(f.length, rise, red, { rise: eaves });
    const { position, uv } = panel.attributes;
    position.setX(0, 0);
    uv.setX(0, uv.getX(1) / 2);
    panel.setIndex([0, 2, 3]);
    const [x, z] = f.point(half, 0.19), [u, v] = f.point(half + 1, 0.19);
    bricks.add(panel, x, eaves + rise / 2, z, Math.atan2(v - z, x - u));
    for (const side of [-1, 1]) {
      bar(mass, f, half + side * (half + 0.25), eaves, half, high, 0.18, 0.26, t.lintel);
    }
    roundel(mass, f, half, 9.68, 0.32, 0.225, t.lintel);
    f.panel(half - 0.32, half + 0.32, 8.52, 9.68, t.lintel, 0.229);
  }
  return { front, back };
}

// St Paul's west tower joins the church through a low brick vestibule.
// The small projection towards the boulevard is the north-east vestry.
// Retain the surveyed outline at grade and split it at the two returns.
export function saintPaulsChurch(mass, bricks, glass, decks, ring) {
  const wall = face(mass, ring[7], ring[8]);
  const p = (x, d) => wall.point(x, -d);
  const link = ring.slice(3, 11);
  const seam = p(36.4, -2.3);
  const vestry = [...ring.slice(16, 20), seam];
  const main = [...ring.slice(0, 4), ...ring.slice(10, 17), seam, ...ring.slice(19)];
  churchyard(mass, wall);

  function shell(outline, top, flat) {
    mass.block(outline, { top, tone: red, roof: t.roofs[1] });
    if (flat) roofSheets(decks, outline, top + 0.025, 0);
    around(mass, outline, ({ point, length, band }) => {
      brickFace(bricks, point(0), point(length), top, red, 0, { scale: 1 });
      band(0, length, 0.56, 0.74, 0.104, t.masonry[2]);
      if (flat) {
        band(0, length, top - 0.17, top, 0.1, t.masonry[2]);
        band(0, length, top, top + 0.39, 0, red, -0.28);
        band(-0.06, length + 0.06, top + 0.39, top + 0.48, 0.06, t.masonry[2], -0.34);
      }
    });
  }
  shell(main, eaves, false);
  shell(vestry, 5.12, true);
  shell(link, 4.6, true);
  bellTower(mass, bricks, wall.rect(4.65, 10.26, -1.4, -7.06), 4.6);

  const nave = pitchedRoof(mass, bricks, decks, p(15.73, 9.77), p(15.73, -1.53), 26.22);
  const cross = pitchedRoof(mass, bricks, decks, p(27.45, -5.72), p(36.65, -5.72), 19.58);
  // Cover the two shallow returns outside the intersecting pitches.
  for (const [a, b, depth] of [[13, 14, 1.78], [22, 23, 1.43]]) {
    const f = face(mass, ring[a], ring[b]);
    const strip = d => f.rect(-0.12, f.length + 0.12, d, -depth);
    mass.loft(strip(0.18), strip(0.04 - depth), eaves, eaves + 0.68, t.slate, { cap: true });
    f.band(-0.12, f.length + 0.12, eaves - 0.22, eaves, 0.18, t.lintel);
  }
  // The little capped lantern sits over the intersection of the ridges.
  const cap = r => wall.rect(32.05 - r, 32.05 + r, -4.12 + r, -4.12 - r);
  mass.block(cap(0.72), { base: 10.93, top: 12.44, tone: t.slate });
  mass.block(cap(0.84), { base: 12.44, top: 12.59, tone: t.lintel });
  mass.loft(cap(0.84), cap(0.43), 12.59, 13.25, t.precast, { cap: true });
  mass.block(cap(0.061), { base: 13.25, top: 14.65, tone: t.lintel });
  wall.band(31.6, 32.5, 14.07, 14.19, -4.05, t.lintel, -4.19);
  wheel(mass, nave.front, nave.front.length / 2, 6.05, 1.02);
  for (const f of [cross.front, cross.back]) parishDoor(mass, f, true);
  for (const x of [2.3, 5.65, 9]) archedLight(mass, glass, nave.back, x);

  const edge = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  for (const [i, count] of [[1, 3], [11, 2], [13, 1], [17, 2], [18, 2]]) {
    const f = edge(i);
    for (let j = 0; j < count; j++) archedLight(mass, glass, f, (j + 0.5) * f.length / count, i >= 17);
  }
  for (const i of [3, 9]) {
    const f = edge(i);
    const fromTower = x => i === 9 ? x : f.length - x;
    for (const x of [2.14, 3.56, 6.41, 10.21]) archedLight(mass, glass, f, fromTower(x), true);
    const door = fromTower(8.31);
    parishDoor(mass, face(mass, f.point(door - 1.4), f.point(door + 1.4)), false);
  }
  for (const i of [5, 6, 7]) {
    const f = edge(i);
    archedLight(mass, glass, f, f.length / 2, true);
  }
}
