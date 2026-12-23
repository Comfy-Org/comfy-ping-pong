import * as THREE from 'three';
import { FRONTAGE, granbyBrick, terraceShingles } from '../materials.js';
import { brickFace } from './StreetFront.js';
import { edge, edgeFrame } from './Frontage.js';
import { busTerminal } from './BusTerminal.js';
import { queenStreet } from './QueenStreet.js';
import { youngSchool } from './YoungSchool.js';
import { pilotPlace, pilotAnnex } from './PilotPlace.js';
import { Parts } from './parts.js';
import { courtRows, terraceRows, rowDoors, youngTerrace } from './YoungTerrace.js';

const { windows, recess, slate, lintel, cornice, roofs, sky, shop } = FRONTAGE;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Short frames in metres along each mapped wall. The same normal points
// out from the plan for the city mesh and the textured panels.
function wall(mass, a, b) {
  const { point, band, length: w } = edge(mass, a, b);
  const panel = (l, r, y, h, color, depth, high) => mass.panel(point(l), point(r), y, h, color, depth, high);
  return { point, band, panel, w };
}

function around(mass, loop, fn) {
  loop.forEach((p, i) => fn(wall(mass, p, loop[(i + 1) % loop.length]), i));
}

// Double doors and sidelights below a floating metal hood.
function entry({ band, panel, point }, x, span, mass) {
  const a = x - span / 2, b = x + span / 2;
  band(a, b, 0, 3.34, 0.13, recess);
  for (const s of [-1, 1]) {
    const t = x + s * 0.59;
    panel(t - 0.52, t + 0.52, 0.14, 2.57, windows[2], 0.16, shop);
    panel(t - s * 0.41 - 0.04, t - s * 0.41 + 0.04, 0.87, 1.46, lintel, 0.2);
    const side = x + s * (span / 4 + 0.56), half = span / 4 - 0.68;
    panel(side - half, side + half, 0.36, 2.57, recess, 0.16, sky);
  }
  panel(a + 0.12, b - 0.12, 2.67, 3.22, windows[1], 0.16, sky);
  if (mass) {
    const hood = (d) => [point(a - 0.65, d), point(b + 0.65, d), point(b + 0.65), point(a - 0.65)];
    mass.loft(hood(2.45), hood(0.18), 3.14, 4.22, slate, { cap: true, soffit: true });
    band(a - 0.65, b + 0.65, 2.98, 3.14, 2.45, recess, 2.31);
    return;
  }
  band(a - 0.35, b + 0.35, 3.26, 3.48, 2.28, slate);
  band(a - 0.38, b + 0.38, 3.48, 3.56, 2.31, lintel);
}

/** The Monticello hotel. Two angled room wings sit well back from the
 * ballroom roof. Only the pale central core reaches the mapped 47.8 m. */
function hotel(mass, { ring, top }, formwork, panes) {
  const { hotelGlass, bronze, silver, precast } = FRONTAGE;
  const lobby = 10.8, shoulder = 15.25, eaves = top - 6.6;
  // Keep the surveyed plinth at grade. The curtain wall curves back
  // between the two end pavilions, leaving a stone terrace at its foot.
  const plinth = 3.14, crown = lobby + 1.08;
  const bow = Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    return mix(mix(ring[9], ring[10], t), mix(ring[10], ring[11], t), t);
  });
  const ballroom = [...ring.slice(0, 9), ...bow, ...ring.slice(12)];
  // Recess both stair flights into the ledge between the chord and
  // the bow. Rise to a shared landing inside the mapped footprint.
  const terrace = ring.slice(0, 9);
  for (const i of [9, 10]) {
    const { point, band, w } = wall(mass, ring[i], ring[i + 1]);
    const steps = 18, run = 6.4, offset = 2.65;
    const start = i === 9 ? offset : w - offset - run;
    const end = start + run;
    terrace.push(ring[i], point(start), point(start, -1.25), point(end, -1.25), point(end));
    band(0, start, plinth - 0.24, plinth, 0.19, lintel);
    band(end, w, plinth - 0.24, plinth, 0.19, lintel);
    // From the foot of the bow the two flights climb outwards. The
    // sloping steel stringers and rails stop inside the plinth line.
    const rail = (x, d) => [point(x - 0.095, d), point(x + 0.095, d),
      point(x + 0.095, d - 0.075), point(x - 0.095, d - 0.075)];
    for (const d of [0.05, -1.12]) {
      const at = t => (i === 10 ? start + t * run : end - t * run);
      for (const y of [0.2, 1.02]) {
        mass.loft(rail(at(0), d), rail(at(1), d), y, y + plinth, bronze, { cap: true, soffit: true });
      }
      for (let j = 0; j <= 6; j++) {
        const t = at(j / 6), y = j * plinth / 6;
        band(t - 0.036, t + 0.036, y, y + 1.05, d, bronze, d - 0.075);
      }
    }
    for (let j = 0; j < steps; j++) {
      const x = start + run * j / steps;
      const y = plinth * (i === 10 ? j + 1 : steps - j) / steps;
      band(x, x + run / steps, 0, y, 0.06, cornice, -1.25);
      band(x, x + run / steps, y - 0.046, y, 0.1, lintel, 0.06);
    }
  }
  terrace.push(...ring.slice(11));
  mass.block(terrace, { top: plinth, tone: lintel, roof: cornice });
  mass.block(ballroom, { base: plinth, top: lobby, tone: lintel, roof: roofs[1] });
  mass.block([...bow, [-50, -238], [-23, -245]], { base: lobby, top: crown, tone: bronze, roof: roofs[0] });

  function glass({ band, point, w }, base, cap, n) {
    const panel = (a, b, y, h, tone, d, high) => panes.panel(point(a), point(b), y, h, tone, d, high);
    band(0, w, base, cap, 0.05, bronze);
    for (let j = 0; j < n; j++) {
      const x = j * w / n, a = x + 0.09, b = (j + 1) * w / n;
      panel(a, b, base + 0.09, 5.69, recess, 0.08, sky);
      panel(a, b, 5.76, 7.09, hotelGlass[1], 0.08, precast);
      panel(a, b, 7.16, cap - 1.12, windows[2], 0.08, silver);
      panel(a, b, cap - 1.05, cap - 0.13, hotelGlass[2], 0.08, precast);
      const overDoor = base < 1 && Math.abs(x - w / 2) < 3.3;
      band(x, a, overDoor ? 3.56 : base, cap, 0.23, bronze);
    }
  }
  for (let i = 1; i < bow.length; i++) {
    const f = wall(mass, bow[i - 1], bow[i]);
    glass(f, plinth, crown, 1);
    if (i === 9 || i === 10) {
      f.band(0, f.w, plinth, plinth + 0.12, 0.18, bronze);
      f.band(0, f.w, 5.38, 5.52, 0.18, bronze);
      const pull = i === 9 ? f.w - 0.16 : 0.25;
      f.panel(pull - 0.03, pull + 0.03, 4, 4.72, silver, 0.19);
    }
    f.band(-0.03, f.w + 0.03, crown, crown + 0.15, 0.28, cornice, -0.24);
  }
  around(mass, ring, (f, i) => {
    const { band, panel, w } = f;
    if (i === 9 || i === 10) return;
    if (i === 0 || i === 1) {
      glass(f, 0.21, lobby, 4);
      entry(f, w / 2, 4.36);
    } else if (i === 14 || i === 6) {
      glass(f, 0.27, lobby, Math.round(w / 1.95));
      entry(f, w / 2, 6.6);
    } else {
      brickFace(formwork, f.point(0), f.point(w), lobby, FRONTAGE.exchangeStone, 0, { scale: 1.4 });
      band(0, w, 0, 0.55, 0.11, cornice);
      band(0, w, 5.46, 5.68, 0.18, lintel);
      if (i === 8 || i === 11) {
        // The solid wings rise in a single rake to meet the glass.
        const end = i === 8 ? w : 0;
        const course = span => {
          const a = end ? w - span : 0, b = a + span;
          return [f.point(a, 0.055), f.point(b, 0.055), f.point(b, -0.53), f.point(a, -0.53)];
        };
        mass.loft(course(w), course(0.14), lobby, crown, lintel, { cap: true });
        const lip = t => [f.point(t - 0.12, 0.21), f.point(t + 0.12, 0.21),
          f.point(t + 0.12, -0.55), f.point(t - 0.12, -0.55)];
        mass.loft(lip(w - end), lip(end), lobby, crown + 0.13, cornice, { cap: true });
        entry(f, w * (i === 8 ? 0.31 : 0.69), 4.8, mass);
        return;
      }
      if (w > 12) entry(f, w / 2, 5.6, mass);
      const joints = Math.round(w / 3);
      for (let j = 1; j < joints; j++) {
        const t = j * w / joints;
        panel(t - 0.02, t + 0.02, 5.68, lobby, cornice, 0.05);
      }
    }
    band(0, w, lobby, lobby + 0.15, 0.2, cornice, -0.25);
  });

  // A cantilever follows the inside of the arrival loop. Both glazed
  // entrance bays remain clear below the fascia, including the drive.
  const canopy = Array.from({ length: 17 }, (_, i) => {
    const a = 1.04 - i * 0.128;
    return [-48.39 + 8.6 * Math.sin(a), -290.82 + 8.6 * Math.cos(a)];
  });
  canopy.push([-59, -274.1], [-39, -274.1]);
  canopy.reverse();
  mass.block(canopy, { base: 4.28, top: 4.86, tone: bronze, roof: roofs[1], soffit: true });
  around(mass, canopy, ({ w, band }) => band(-0.04, w + 0.04, 4.44, 4.89, 0.095, cornice));

  // Local coordinates across the two wings, measured back from the
  // point of the lift shaft. Keep the vee parallel to the two long
  // walls of the mapped podium, even on the set-back mechanical floor.
  const at = (x, back) => [-35.6 + 0.97 * x - 0.243 * back, -238 - 0.243 * x - 0.97 * back];
  const plate = (left, right, front, rear) => {
    const p = (x, d) => at(x, d + 0.41 * Math.abs(x));
    // Cut each end square to its wing, leaving only a narrow
    // overhang above the glazed end of the ballroom.
    const inset = (rear - front) * 0.41 / (1 + 0.41 ** 2);
    return [p(inset - left, rear), p(0, rear), p(right - inset, rear),
      p(right, front), p(0, front), p(-left, front)];
  };
  const wings = plate(33.6, 35.9, 10.65, 31.15);
  const skirt = plate(35.1, 37.6, 9.28, 32.4);
  mass.block(skirt, { base: lobby, top: shoulder, tone: bronze, roof: roofs[1], soffit: true });
  mass.block(wings, { base: shoulder, top: eaves, tone: bronze, roof: roofs[0] });

  // Three lights per room, the bronze room dividers project past the
  // glass. Stop the forward bays at the shaft so each room stays whole.
  const floors = 8, dy = (eaves - shoulder) / floors;
  const shaft = 9.45;
  function rooms(loop, base, count, height) {
    around(mass, loop, ({ w, point, panel, band }, i) => {
      const cut = shaft * Math.hypot(1, 0.41);
      const l = i === 4 ? cut : 0, r = i === 3 ? w - cut : w;
      const bays = Math.round((r - l) / 3.95), pitch = (r - l) / bays;
      for (let j = 0; j < bays; j++) {
        const x = l + j * pitch, end = x + pitch, pane = pitch / 3;
        for (let k = 0; k < count; k++) {
          const y = base + k * height, head = y + height;
          const tint = (j * 7 + k * 3 + i) % 11;
          panel(x, end, y + 0.047, y + 0.99, hotelGlass[2], 0.06, precast);
          panes.panel(point(x), point(end), y + 1.055, head - 0.046,
            tint < 2 ? hotelGlass[3] : cornice, 0.072, tint < 2 ? silver : precast);
          if (count > 1) {
            panel(x + pane, end - pane, y + 0.48, y + 1.06, bronze, 0.11, recess);
            band(x + pane, end - pane, y + 1, y + 1.07, 0.21, bronze);
          }
        }
        for (let p = 0; p < 3; p++) {
          const a = x + p * pane;
          band(a, a + (p ? 0.081 : 0.17), base, base + count * height, p ? 0.16 : 0.37, bronze);
        }
      }
      const cap = base + count * height;
      band(l - 0.1, r + 0.1, cap - 0.13, cap + 0.09, 0.39, bronze, -0.22);
      band(l - 0.1, r + 0.1, cap + 0.09, cap + 0.2, 0.41, cornice, -0.25);
    });
  }
  rooms(skirt, lobby, 1, shoulder - lobby);
  rooms(wings, shoulder, floors, dy);

  const core = [at(-shaft, 20), at(shaft, 20), at(shaft, 3.87), at(0, 0), at(-shaft, 3.87)];
  mass.block(core, { base: lobby, top, tone: lintel, roof: roofs[0] });
  around(mass, core, ({ w, band, point }) => {
    brickFace(formwork, point(0), point(w), top, FRONTAGE.exchangeStone, lobby, { scale: 1.8 });
    band(-0.05, w + 0.05, top - 0.21, top, 0.16, lintel, -0.25);
  });

  // Recessed plant screens behind the parapets, stepped down on the wings.
  function screen(loop, base, cap) {
    mass.block(loop, { base, top: cap, tone: slate, roof: roofs[1] });
    around(mass, loop, ({ w, band, panel }) => {
      for (let y = base + 0.15; y < cap - 0.3; y += 0.29) panel(0, w, y, y + 0.12, roofs[1], 0.05);
      band(-0.1, w + 0.1, cap - 0.28, cap, 0.18, lintel, -0.2);
    });
  }
  // The pale penthouse steps down behind the lift shaft on both sides.
  const house = plate(20.8, 21.6, 13.7, 26.4);
  mass.block(house, { base: eaves, top: top - 2.36, tone: lintel, roof: roofs[1] });
  around(mass, house, ({ w, point, band }) => {
    brickFace(formwork, point(0), point(w), top - 2.36, FRONTAGE.exchangeStone, eaves);
    band(0, w, top - 2.36, top - 2.19, 0.17, cornice, -0.24);
  });
  for (const i of [2, 5]) {
    const { point, length } = edgeFrame(wings[i], wings[(i + 1) % wings.length]);
    screen([point(4, -2), point(length - 4, -2), point(length - 4, -6), point(4, -6)],
      eaves, eaves + (i === 2 ? 1.62 : 1.36));
  }
}

/** Flat paving keeps the entire hotel court and residential paths open. */
export function brambletonGround(plan, grass, walks) {
  grass.shape([[-51, -227], [-19, -237], [4, -191], [-49, -178]]);
  // Keep a walkable green in the outline of the pool court. The two
  // flanking paths link the parking aisles to the ballroom doors.
  const court = [[-51, -232], [-17, -240], [1, -197], [-44, -186]];
  const green = Array.from({ length: 40 }, (_, i) => {
    const angle = Math.PI * i / 20;
    const x = Math.cos(angle) * (13.8 - 2.4 * Math.sin(angle * 2)), z = Math.sin(angle) * 9.1;
    return [-28 + x + z * 0.24, -207 + z - x * 0.24];
  });
  walks.shape(court, [green]);
  const west = [[-69, -148], [-63, -181], [-59, -206], [-57.7, -231.4]];
  const east = [[32, -173], [17, -192], [2, -213], [-11.8, -242.7]];
  for (const path of [west, east]) walks.ribbon(path, 1.95, false);
  walks.ribbon([west[2], [-45, -209]], 2.1, false);
  walks.ribbon([east[2], [-10, -210]], 2.1, false);
  walks.ribbon([west[3], [-34, -225], east[3]], 3.2, false);

  // A continuous lawn from the loop road to the north sidewalk.
  // Terminate the paths on the walk, short of its roadside paver strip.
  grass.shape([[89, -175], [62, -235], [123, -277], [142, -266], [160, -264],
    [357, -316], [395, -323], [416, -262], [343, -239], [99, -173]]);
  const northWalk = plan.paths.find(p => p.id === 1018874678).pts.filter(([x]) => x > 98 && x < 425);
  for (const b of plan.buildings) {
    const courtRow = courtRows.has(b.id);
    if (!courtRow && !terraceRows.has(b.id)) continue;
    for (let i = 0; i < b.ring.length; i++) {
      const a = b.ring[i], c = b.ring[(i + 1) % b.ring.length];
      const { length: w, point } = edgeFrame(a, c);
      if (w < 20) {
        // The last gable on Lincoln is only two metres from the map
        // limit. Turn its footway tightly along the recessed entry.
        const tight = b.id === 407247063 && i === 3;
        const [depth, verge, turn] = tight ? [0.92, 1.42, 1.08] : [2.18, 4, 2.42];
        grass.shape([point(0), point(w), point(w, verge), point(0, verge)]);
        // Carry both long walks round the end landing, set back from
        // the trees in the verge and the through walk on Brambleton.
        walks.ribbon([point(-4.6), point(-turn, depth), point(w + turn, depth), point(w + 4.6)], 1.35);
        walks.ribbon([point(w / 2, -1.13), point(w / 2, depth)], 1.95, false);
        continue;
      }
      grass.shape([point(0), point(w), point(w, 5), point(0, 5)]);
      const ends = [point(0, 4.6), point(w, 4.6)];
      walks.ribbon(ends, 1.35);
      const pairs = rowDoors(w), offset = w / pairs.length * 0.18;
      for (const x of pairs) {
        for (const t of [x - offset, x + offset]) {
          walks.ribbon([point(t), point(t, 4.6)], 1.35, false);
          walks.shape([point(t - 1.12), point(t + 1.12), point(t + 1.12, 1.52), point(t - 1.12, 1.52)]);
        }
      }
      if (courtRow) continue;
      for (const end of ends) {
        const [x, z] = end;
        // Meet the retained paths between the last three pairs of
        // rows, and otherwise run directly to the avenue sidewalk.
        const junction = northWalk.slice(1, -1).find(([u]) => Math.abs(u - x) < 8);
        const i = northWalk.findIndex(([u]) => u >= x);
        if (i < 1) continue;
        const [a, c] = northWalk[i - 1], [u, v] = northWalk[i];
        const slope = (v - c) / (u - a);
        const dz = (c + (x - a) * slope - z) / (1 - 0.24 * slope);
        if (dz > 0 && dz < 21) walks.ribbon([end, junction || [x + dz * 0.24, z + dz]], 1.35, false);
      }
    }
  }
}

export class Brambleton {
  brickwork = new Parts();
  shingles = new Parts();

  constructor(mass) {
    this.mass = mass;
  }

  add(b, shops, streetBrick, panes, decks) {
    if (b.id === 407402442) hotel(this.mass, b, shops.formwork, panes);
    else if (b.id === 407246844) youngSchool(this.mass, this.brickwork, b);
    else if (b.id === 407402449) busTerminal(shops, b.ring, panes, decks);
    else if (b.id === 407403104) pilotPlace(this.mass, this.brickwork, panes, decks, b);
    else if (b.id === 407402895) pilotAnnex(this.mass, this.brickwork, b);
    else if (b.id === 407247220) queenStreet(this.mass, streetBrick, this.shingles, b.ring);
    else if ((terraceRows.has(b.id) || courtRows.has(b.id)) && b.ring.length === 4) youngTerrace(this.mass, shops.brick, this.shingles, b);
    else return false;
    return true;
  }

  build(y) {
    const group = new THREE.Group();
    group.name = 'Brambleton Avenue';
    group.position.y = y;
    group.add(this.brickwork.mesh(granbyBrick(), 'Brambleton masonry'));
    group.add(this.shingles.mesh(terraceShingles(), 'Brambleton shingled roofs'));
    return group;
  }
}
