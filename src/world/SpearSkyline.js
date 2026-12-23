import { buildMira } from './MiraTower.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { reflectionBox } from './PierOne.js';

const MIRA = 939499092;
const TOWER = 693630796;
const PODIUM = 693630795;
const MAIN = 288714525;
const FOLSOM = 93817368;
const OFFICE = 944981401;
const LANTERN = 1487162810;
const CAP = 1487162811;
const CORNICE = 65;
const FOLSOM_PARTS = [FOLSOM, OFFICE, LANTERN, CAP];

// Replace only complete sets of mapped shells. The surrounding block, including
// the sawtooth corner and the warehouse, supplies the dark returns in the glass.
export function buildSpearSkyline(parent, list, batch, walls, solid, brickMap) {
  const byId = new Map(list.map(b => [b.id, b]));
  const modeled = new Set();
  const main = byId.get(MAIN);
  const folsom = byId.get(FOLSOM);
  const reflectors = [MAIN, OFFICE, 192305907, 1550628438, 1550628439, TOWER]
    .filter(id => byId.has(id)).map(id => {
      const b = byId.get(id);
      return reflectionBox(b.ring, id === OFFICE ? CORNICE : b.h);
    });
  const glass = new CurtainWallGlazing(reflectors);
  const m = {
    glass, stone: solid('#d9d2c7'), pearl: solid('#e1dbd8'), taupe: solid('#a6978d'),
    fascia: solid('#b3aaa4'), reveal: solid('#554e4c'), sash: solid('#383b40', .49),
    roof: solid('#797672'), brick: solid('#ffe0d7'),
  };
  m.brick.map = brickMap.clone();
  m.brick.emissiveMap = m.brick.map;
  m.brick.emissive.set('#766563');
  m.brick.map.repeat.set(.43, .43);
  m.brick.userData = { wallTiling: true, wallBasis: [1, 1] };

  if (byId.has(TOWER) && byId.has(PODIUM)) {
    buildMira(byId.get(TOWER), byId.get(PODIUM), batch, walls, solid);
    modeled.add(MIRA).add(TOWER).add(PODIUM);
  }
  if (main) {
    mainStreet(main.ring, main.h, batch, walls, m);
    modeled.add(MAIN);
  }
  if (FOLSOM_PARTS.every(id => byId.has(id))) {
    folsomStreet(folsom, byId, batch, walls, m);
    for (const id of FOLSOM_PARTS) modeled.add(id);
  }
  glass.finish(parent, 'Spear ribbon and warehouse glazing');
  return modeled;
}

// A shared recessed window plane behind the projecting floor edges. Keep the
// shader's floor coordinates continuous but give each elevation its own bays.
function glazing(w, m, lo, hi, rows, columns, depth, filter) {
  m.glass.addPanel(w, [0, w.length], [lo, hi], {
    columns: [0, columns], rows: [0, rows], depth, filter,
  });
  for (let j = 1; j < columns; j++) {
    const x = w.length * j / columns;
    w.panel(m.sash, x - .045, x + .045, lo, hi, depth + .025);
  }
}

// 221main.com exterior gallery and the view across Spear. Three broad
// podium floors run to Main. Only the cruciform shaft rises above the terrace.
// Terrace depth, band dimensions and roof equipment are photo estimates.
function mainStreet(ring, height, batch, walls, m) {
  const terrace = 14.4;
  const roof = height - 4.5;
  const shaft = ring.filter(([x, z]) => x < 90 && z < 84);
  // Return across the terrace between the two re-entrant corners.
  const corner = shaft.findIndex(([x, z]) => z > 76 && x > 86);
  shaft.splice(corner + 1, 0, [82, 78.6], [81.9, 83.3], [49.7, 82.7]);
  for (const podium of [true, false]) {
    const outline = podium ? ring : shaft;
    const bottom = podium ? 0 : terrace;
    const top = podium ? terrace : roof;
    const floors = podium ? 3 : 13;
    const pitch = (top - bottom) / floors;
    for (const w of walls(outline)) {
      const L = w.length;
      const end = Math.abs(w.tx) > .9 && L > 24;
      const face = podium || end ? m.pearl : m.taupe;
      const bays = end && !podium ? 4 : Math.max(1, Math.round(L / 7.8));
      glazing(w, m, bottom, top, floors, bays * 4, -.48, [.69,.44,.29]);
      for (let i = 1; i <= floors; i++) {
        const y = bottom + pitch * i;
        const base = y - (i === floors ? 1.92 : 1.63);
        w.box(face, 0, L, base, y, -.55, 0);
        w.panel(m.reveal, 0, L, base - .16, base, -.32);
        w.panel(m.fascia, 0, L, y - .09, y, .012);
        if (i === floors) w.box(face, 0, L, y, y + .54, -.26, .03);
      }
      // The pale projecting ends have continuous piers. Along the flanks
      // the slimmer supports sit behind the uninterrupted slab edges.
      for (let j = 0; j <= bays; j++) {
        const u = L * j / bays;
        const width = end ? .49 : .32;
        const recessed = j === 0 || j === bays ? -.04 : -.21;
        w.box(face, Math.max(0, u - width), Math.min(L, u + width),
          bottom, top, -.61, end && !podium ? .085 : recessed);
      }
    }
    batch.floor(m.roof, outline, top);
  }
  const plant = [[54,49],[78,49.4],[77.6,72],[53.6,71.6]];
  for (const w of walls(plant)) w.panel(m.fascia, 0, w.length, roof, height);
  batch.floor(m.roof, plant, height);
}

// RAMSA, Gap Inc. Offices. The outer polygon is the six-storey warehouse
// base. The nested parts describe the setback office mass and its two caps.
// Use the 15-storey composition from the elevations, with estimated pitches.
function folsomStreet(site, byId, batch, walls, m) {
  // Omit the thin forecourt strip along Spear. Keep the light wells on
  // the two side elevations and avoid tiny collinear entrance segments.
  const base = site.ring.filter(([x, z]) => z < 0 || (z > 6 && z < 10 && (x < 74 || x > 149)));
  const tower = byId.get(OFFICE).ring;
  const lantern = byId.get(LANTERN).ring;
  const crown = byId.get(CAP).ring;
  const terrace = 27, step = 39.6;
  function tier(ring, lo, hi, floors, pale = false) {
    for (const w of walls(ring)) {
      const L = w.length;
      if (L < 3) {
        w.panel(pale ? m.stone : m.brick, 0, L, lo, hi);
        continue;
      }
      const bays = Math.max(1, Math.round(L / (pale ? 4.25 : 5.4)));
      const pitch = (hi - lo) / floors;
      const pier = pale ? m.stone : m.brick;
      glazing(w, m, lo, hi, floors, bays * (pale ? 1 : 3), -.39, [.64,.58,.52]);
      for (let j = 0; j <= bays; j++) {
        const u = L * j / bays;
        const width = j === 0 || j === bays ? .72 : pale ? .46 : .32;
        const left = Math.max(0, u - width), right = Math.min(L, u + width);
        if (lo === 0) w.box(m.stone, left, right, 0, 2 * pitch, -.48, .06);
        w.box(pier, left, right, lo || 2 * pitch, hi, -.46, .045);
      }
      for (let j = 1; j <= floors; j++) {
        const y = lo + pitch * j;
        const ledge = j === floors || (lo === 0 && j === 2);
        w.box(pale || (lo === 0 && j <= 2) ? m.stone : pier, 0, L, y - 1.06, y, -.45, 0);
        w.box(m.stone, 0, L, y - (ledge ? .55 : .18), y + .04, -.03, ledge ? .46 : .12);
        w.panel(m.reveal, 0, L, y - 1.18, y - 1.06, -.23);
      }
    }
    batch.floor(m.roof, ring, hi);
  }
  tier(base, 0, terrace, 6);
  // Tall stone surround of the waterfront atrium, centered under the lantern.
  const front = walls(base).find(w => w.tx < -.99 && w.length > 70);
  if (front) {
    const c = front.length / 2;
    const half = 9;
    m.glass.addPanel(front, [c - half, c + half], [0, terrace], {
      columns: [0, 12], rows: [0, 6], depth: .58, filter: [.58,.64,.64],
    });
    for (const dx of [-9, -3, 3, 9]) {
      const width = Math.abs(dx) === 9 ? 1.4 : .62;
      front.box(m.stone, c + dx - width, c + dx + width, 0, terrace + .85, 0, 1.38);
    }
    for (const y of [8.7, 22.3, terrace + .85]) {
      front.box(m.stone, c - 10.4, c + 10.4, y - 1.45, y, 0, 1.42);
    }
    front.box(m.stone, c - 10.6, c + 10.6, terrace + .85, terrace + 1.26, 0, 1.65);
  }
  // The lower three floors of the shaft have a wider shoulder.
  const shoulder = tower.map(([x, z]) => [112 + (x - 112) * 1.17, z]);
  tier(shoulder, terrace, step, 3);
  tier(tower, step, CORNICE, 6);
  // A short limestone attic stands back from the brick parapet. The
  // outer course follows the office walls around the atrium notch.
  for (const w of walls(tower)) w.box(m.stone, 0, w.length, CORNICE, CORNICE + .78, -.32, .12);
  const attic = [[91,4], [91.4,-31], [130.8,-30.6], [130.4,4.3]];
  for (const w of walls(attic)) {
    w.panel(m.stone, 0, w.length, CORNICE, CORNICE + 3.8);
    w.box(m.fascia, 0, w.length, CORNICE + 3.5, CORNICE + 3.8, -.04, .31);
  }
  batch.floor(m.roof, attic, CORNICE + 3.8);
  // Project the two mapped caps towards the water to meet the forward face
  // of the shaft in the Embarcadero elevation. The offset is estimated.
  const offset = (ring, dz) => ring.map(([x, z]) => [x, z + dz]);
  tier(offset(lantern, -11), terrace, 69, 10, true);
  tier(offset(crown, -11), 69, 76, 1, true);
  tier(offset(crown.map(([x, z]) => [112 + (x - 112) * .64, -36 + (z + 36) * .64]), -11), 76, 80, 1, true);
}
