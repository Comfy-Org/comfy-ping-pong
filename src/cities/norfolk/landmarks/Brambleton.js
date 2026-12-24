import * as THREE from 'three';
import { FRONTAGE, granbyBrick, terraceShingles } from '../materials.js';
import { brickFace } from './StreetFront.js';
import { edge, edgeFrame } from './Frontage.js';
import { busTerminal } from './BusTerminal.js';
import { queenStreet } from './QueenStreet.js';
import { communityCenter, youngSchool } from './YoungSchool.js';
import { pilotPlace, pilotAnnex } from './PilotPlace.js';
import { Parts, roofSheets } from './parts.js';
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
function entry({ band, panel, point }, x, span, { mass, hooded = true } = {}) {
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
  if (!hooded) return;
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
function hotel(mass, { ring, top }, formwork, panes, decks) {
  const { hotelGlass, bronze, silver, precast } = FRONTAGE;
  // Balance the warm timber imprint with the pale aggregate used
  // on the core and the solid ends of the ballroom.
  const pale = new THREE.Color(FRONTAGE.exchangeStone).multiplyScalar(1.52);
  const lobby = 10.1, shoulder = 16.4, eaves = top - 6.85;
  // Keep the surveyed plinth at grade. The curtain wall curves back
  // between the two end pavilions, leaving a stone terrace at its foot.
  const plinth = 3.14, crown = lobby + 1.62;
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
    const steps = 18, run = 6.8, offset = 2.25;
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
  const gallery = [...bow, [-50, -238], [-23, -245]];
  mass.block(gallery, { base: lobby, top: crown, tone: bronze, roof: roofs[0] });
  roofSheets(decks, ballroom, lobby + 0.024, 8, 0.86);
  roofSheets(decks, gallery, crown + 0.024, 0);

  function glass({ band, point, w }, base, cap, n) {
    const panel = (a, b, y, h, tone, d, high) => panes.panel(point(a), point(b), y, h, tone, d, high);
    const facing = (a, b, y, h) => mass.panel(point(a), point(b), y, h, hotelGlass[1], 0.12, precast);
    band(0, w, base, cap, 0.05, bronze);
    for (let j = 0; j < n; j++) {
      const x = j * w / n, a = x + 0.09, b = (j + 1) * w / n;
      panel(a, b, base + 0.09, 5.52, FRONTAGE.lancet, 0.08, silver);
      facing(a, b, 5.61, 6.94);
      panel(a, b, 7.03, cap - 1.12, FRONTAGE.lancet, 0.08, silver);
      facing(a, b, cap - 1.05, cap - 0.13);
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
  // The lower ribbon turns the corners under the solid ballroom.
  // Keep the service doors in the same bays, with stone returns
  // either side of the recesses and a continuous projecting head.
  function ribbon(f, centre, span) {
    const { point, band, w } = f;
    const bay = (a, b) => {
      const n = Math.ceil((b - a) / 2.1);
      band(a, b, 0.29, 3.22, 0.07, bronze);
      for (let j = 0; j < n; j++) {
        const l = a + (b - a) * j / n, r = a + (b - a) * (j + 1) / n;
        panes.panel(point(l + 0.09), point(r), 0.42, 2.61, recess, 0.09, sky);
        f.panel(l + 0.09, r, 2.7, 3.13, windows[2], 0.09, silver);
        if (j && j % 3 === 0) band(l - 0.11, l + 0.2, 0.28, 3.24, 0.16, lintel);
      }
    };
    const left = centre - span / 2, right = centre + span / 2;
    bay(0.44, left);
    bay(right, w - 0.44);
    entry(f, centre, span, { mass });
    band(0, w, 3.22, 3.43, 0.39, cornice);
    band(0, w, 3.43, 3.58, 0.42, lintel);
  }
  around(mass, ring, (f, i) => {
    const { band, point, w } = f;
    if (i === 9 || i === 10) return;
    if (i === 0 || i === 1 || i === 14 || i === 6) {
      glass(f, 0.21, lobby, Math.round(w / 1.8));
      entry(f, w / 2, i < 2 ? 4.36 : 6.6);
    } else if (i === 8 || i === 11) {
      // The ballroom has two solid end pavilions. Wrap the pale
      // cladding up over the roof and return it beside the glass.
      const left = i === 8, split = w * (left ? 0.44 : 0.56);
      const x = w * (left ? 0.34 : 0.66);
      const low = lobby + 0.22;
      for (const [a, b, h] of [[0, split, left ? low : crown], [split, w, left ? crown : low]]) {
        band(a, b, lobby, h, 0, lintel, -4.25);
        band(a, b, h, h + 0.17, 0.21, slate, -4.31);
        brickFace(formwork, point(a), point(b), h, pale, 0, { scale: 1.32 });
        band(a, b, 5.53, 5.72, 0.16, lintel);
        const n = Math.ceil((b - a) / 2.9);
        for (let k = 1; k < n; k++) {
          const t = a + k * (b - a) / n;
          f.panel(t, t + 0.025, 5.72, h, cornice, 0.036);
        }
      }
      band(0, w, 0, 0.34, 0.12, cornice);
      // Set a narrow door deep between two stone cheeks. The hood
      // slopes back to the wall, with a glazed strip above the door.
      entry(f, x, 3.34, { hooded: false });
      for (const t of [x - 1.96, x + 1.67]) band(t, t + 0.29, 0, 3.26, 0.42, lintel);
      const section = (a, b, d) => [point(a, d), point(b, d), point(b, d - 0.14), point(a, d - 0.14)];
      for (const [a, b, tone] of [[-3.48, -1.23, slate], [-1.23, 1.23, silver], [1.23, 3.48, slate]]) {
        mass.loft(section(x + a, x + b, 2.42), section(x + a, x + b, 0.13), 3.48, 4.84, tone, { cap: true });
      }
      band(x - 3.48, x + 3.48, 3.24, 3.48, 2.42, slate, 2.25);
      return;
    } else {
      brickFace(formwork, point(0), point(w), lobby, pale, 0, { scale: 0.84 });
      band(0, w, 0, 0.32, 0.11, cornice);
      band(0, w, 5.53, 5.67, 0.18, lintel);
      if (w > 12) ribbon(f, w * 0.5, 5.6);
    }
    band(0, w, lobby, lobby + 0.19, 0.24, cornice, -0.42);
  });

  // A cantilever follows the inside of the arrival loop. Both glazed
  // entrance bays remain clear below the fascia, including the drive.
  const canopy = Array.from({ length: 17 }, (_, i) => {
    const a = 1.04 - i * 0.128;
    return [-48.39 + 9.64 * Math.sin(a), -290.82 + 9.64 * Math.cos(a)];
  });
  canopy.push([-59, -274.1], [-39, -274.1]);
  canopy.reverse();
  mass.block(canopy, { base: 4.28, top: 5.14, tone: bronze, roof: roofs[1], soffit: true });
  roofSheets(decks, canopy, 5.16, 0, 0.78);
  around(mass, canopy, ({ w, band }) => {
    band(-0.04, w + 0.04, 4.43, 4.98, 0.11, cornice);
    band(-0.05, w + 0.05, 4.98, 5.22, 0.28, lintel, -0.24);
  });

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
  const wings = plate(32.2, 32.8, 7.25, 29.45);
  const skirt = plate(34.1, 34.7, 5.84, 31.1);
  mass.block(skirt, { base: lobby, top: shoulder, tone: bronze, roof: roofs[1], soffit: true });
  mass.block(wings, { base: shoulder, top: eaves, tone: bronze, roof: roofs[0] });
  roofSheets(decks, skirt, shoulder + 0.024, 0, 0.85);
  roofSheets(decks, wings, eaves + 0.024, 0);

  // Split each wing at the lift tower. Seven room bays face Scope on
  // each side, with a deeper frame at party walls than at sidelights.
  const shaft = 8.15, cut = shaft * Math.hypot(1, 0.41), rooms = 8;
  function curtain(loop, base, cap, floors) {
    around(mass, loop, ({ w, point, panel, band }, i) => {
      const l = i === 4 ? cut : 0, r = i === 3 ? w - cut : w;
      const bays = i === 3 || i === 4 ? 7 : Math.round((r - l) / 3.95);
      const pitch = (r - l) / bays, h = (cap - base) / floors;
      for (let j = 0; j < bays; j++) {
        const x = l + j * pitch, end = x + pitch, pane = pitch / 3;
        if (floors === 1) {
          // Tall, continuous conference floor beneath the guest wings.
          panel(x, end, base + 0.19, base + 1.21, hotelGlass[1], 0.06, precast);
          panes.panel(point(x), point(end), base + 1.31, cap - 0.96, windows[2], 0.07, silver);
          panel(x, end, cap - 0.86, cap - 0.26, hotelGlass[2], 0.06, lintel);
        } else {
          for (let k = 0; k < floors; k++) {
            const y = base + k * h, tint = (j * 7 + k * 3 + i) % 11;
            const a = x + pane, b = end - pane;
            // Continuous bronze mirror wall. A dark vent interrupts
            // only the middle light of each three-light room bay.
            const hue = tint < 2 ? hotelGlass[3] : hotelGlass[2];
            panel(x, end, y + 0.044, y + 0.87, hue, 0.084, precast);
            panes.panel(point(x), point(end), y + 0.95, y + h - 0.044, hue, 0.07, precast);
            panel(a, b, y + 0.17, y + 0.95, bronze, 0.12, recess);
            band(a, b, y + 0.87, y + 0.96, 0.23, bronze);
          }
        }
        for (const t of [x + pane, end - pane]) band(t - 0.04, t + 0.04, base, cap, 0.17, bronze);
        band(x - 0.085, x + 0.085, base, cap, 0.29, bronze);
      }
      band(r - 0.085, r + 0.085, base, cap, 0.29, bronze);
      band(l - 0.1, r + 0.1, cap - 0.25, cap + 0.09, 0.49, bronze, -0.22);
      band(l - 0.1, r + 0.1, cap + 0.09, cap + 0.23, 0.53, cornice, -0.25);
    });
  }
  curtain(skirt, lobby, shoulder, 1);
  curtain(wings, shoulder, eaves, rooms);

  const nose = shaft * 0.41 - 2;
  const core = [at(-shaft, 20), at(shaft, 20), at(shaft, nose), at(0, -2), at(-shaft, nose)];
  mass.block(core, { base: lobby, top, tone: lintel, roof: roofs[0] });
  roofSheets(decks, core, top + 0.024, 0);
  around(mass, core, ({ w, band, panel, point }) => {
    brickFace(formwork, point(0), point(w), top, pale, lobby, { scale: 0.72 });
    // Horizontal lift joints carry around the pointed core.
    for (let y = shoulder; y < top - 0.5; y += (eaves - shoulder) / rooms) {
      panel(0, w, y - 0.03, y, cornice, 0.036);
    }
    band(-0.05, w + 0.05, top - 0.21, top + 0.12, 0.16, lintel, -0.25);
  });

  // Recessed plant screens behind the parapets, stepped down on the wings.
  function screen(loop, base, cap) {
    mass.block(loop, { base, top: cap, tone: slate, roof: roofs[1] });
    roofSheets(decks, loop, cap + 0.024, 0, 0.8);
    around(mass, loop, ({ w, band, panel }) => {
      for (let y = base + 0.15; y < cap - 0.3; y += 0.29) panel(0, w, y, y + 0.12, roofs[1], 0.05);
      band(-0.1, w + 0.1, cap - 0.28, cap, 0.18, lintel, -0.2);
    });
  }
  // The pale penthouse steps down behind the lift shaft on both sides.
  const house = plate(20.6, 21.2, 9.85, 25.4);
  const ridge = top - 3.86;
  mass.block(house, { base: eaves, top: ridge, tone: lintel, roof: roofs[1] });
  roofSheets(decks, house, ridge + 0.024, 0, 0.88);
  around(mass, house, ({ w, point, band, panel }, i) => {
    brickFace(formwork, point(0), point(w), ridge, pale, eaves);
    if (i < 3 || i === 5) {
      const vents = Math.floor(w / 3.2);
      for (let k = 0; k < vents; k++) {
        const x = (k + 0.5) * w / vents;
        panel(x - 1.34, x + 1.34, eaves + 0.68, ridge - 0.6, slate, 0.046, roofs[1]);
      }
    }
    band(0, w, ridge, ridge + 0.17, 0.17, cornice, -0.24);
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
  const west = [[-69, -148], [-63, -181], [-59, -206], [-57.7, -231.4]];
  const east = [[32, -173], [17, -192], [2, -213], [-11.8, -242.7]];
  for (const path of [west, east]) walks.ribbon(path, 1.95, false);
  walks.ribbon([west[2], [-43, -209]], 2.1, false);
  walks.ribbon([east[2], [-13, -210]], 2.1, false);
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
    if (b.id === 407402442) hotel(this.mass, b, shops.formwork, panes, decks);
    else if (b.id === 407246844) youngSchool(this.mass, this.brickwork, panes, decks, b);
    else if (b.id === 407246854) communityCenter(this.mass, streetBrick, panes, decks, b);
    else if (b.id === 407402449) busTerminal(shops, b.ring, panes, decks);
    else if (b.id === 407403104) pilotPlace(this.mass, this.brickwork, panes, decks, b);
    else if (b.id === 407402895) pilotAnnex(this.mass, this.brickwork, panes, decks, b);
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
