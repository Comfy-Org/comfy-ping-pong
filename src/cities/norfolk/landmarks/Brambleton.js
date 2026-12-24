import * as THREE from 'three';
import { FRONTAGE, granbyBrick, terraceShingles } from '../materials.js';
import { brickFace } from './StreetFront.js';
import { edge, edgeFrame } from './Frontage.js';
import { busTerminal } from './BusTerminal.js';
import { queenStreet } from './QueenStreet.js';
import { communityCenter, youngSchool } from './YoungSchool.js';
import { pilotPlace, pilotAnnex } from './PilotPlace.js';
import { Parts, brickPanel, roofSheets } from './parts.js';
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
  const pale = new THREE.Color(FRONTAGE.exchangeStone).multiplyScalar(1.65);
  const darkBronze = new THREE.Color(bronze).multiplyScalar(0.52);
  const lobby = 10.8, shoulder = 16.45, eaves = top - 6.85;
  // Keep the surveyed plinth at grade. The curtain wall curves back
  // between the two end pavilions, leaving a stone terrace at its foot.
  const plinth = 3.14, crown = lobby + 1.62;
  // Start the glazing behind the heads of the stairs. The two short
  // stone returns close the ends of the terrace at the original corners.
  const east = edgeFrame(ring[9], ring[10]), west = edgeFrame(ring[10], ring[11]);
  const right = east.point(0.85, -1.85), left = west.point(west.length - 0.85, -1.85);
  const control = mix(ring[10], mix(right, left, 0.5), 0.36);
  const lights = 16;
  const bow = Array.from({ length: lights + 1 }, (_, i) => {
    const t = i / lights;
    return mix(mix(right, control, t), mix(control, left, t), t);
  });
  const ballroom = [...ring.slice(0, 10), ...bow, ...ring.slice(11)];
  // Recess both stair flights into the ledge between the chord and
  // the bow. Rise to a shared landing inside the mapped footprint.
  const terrace = ring.slice(0, 9);
  for (const i of [9, 10]) {
    const { point, band, w } = wall(mass, ring[i], ring[i + 1]);
    const steps = 18, run = 7.2, offset = 4.86;
    const start = i === 9 ? offset : w - offset - run;
    const end = start + run;
    terrace.push(ring[i], point(start), point(start, -1.25), point(end, -1.25), point(end));
    for (const [a, b] of [[0, start], [end, w]]) {
      brickFace(formwork, point(a), point(b), plinth, pale, 0, { scale: 1.32 });
      band(a, b, plinth - 0.24, plinth, 0.19, lintel);
    }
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
  const gallery = [ring[9], ...bow, ring[11], mix(ring[11], ring[0], 0.47), mix(ring[9], ring[2], 0.47)];
  mass.block(gallery, { base: lobby, top: crown, tone: lintel, roof: roofs[0] });
  roofSheets(decks, ballroom, lobby + 0.024, 8, 0.86);
  roofSheets(decks, gallery, crown + 0.024, 0);

  // The lower spandrel aligns with the belt on the stone returns.
  function glass({ band, point, w }, base, cap, n, door = false) {
    const curved = base === plinth;
    band(0, w, base, cap, 0.05, bronze);
    if (curved) {
      // A continuous sill and two bronze transoms follow the bow.
      for (const y of [5.52, 6.84, cap - 1.04]) band(-0.015, w + 0.015, y, y + 0.08, 0.22, darkBronze);
      if (!door) band(0, w, base, base + 0.09, 0.28, lintel);
    }
    for (let j = 0; j < n; j++) {
      const x = j * w / n, a = point(x + 0.06), b = point((j + 1) * w / n - 0.06);
      for (const [y, h] of [[base + 0.09, 5.52], [6.92, cap - 1.04]]) {
        panes.panel(a, b, y, h, door ? recess : FRONTAGE.lancet, 0.08, curved ? precast : silver);
      }
      mass.panel(a, b, 5.6, 6.84, curved ? precast : hotelGlass[1], 0.09, curved ? hotelGlass[1] : precast);
      mass.panel(a, b, cap - 0.96, cap - 0.12, hotelGlass[1], 0.09, precast);
      const overDoor = base < 1 && Math.abs(x - w / 2) < 3.3;
      band(x - 0.065, x + 0.065, overDoor ? 3.56 : base, cap, 0.24, bronze);
    }
  }
  for (const [a, b] of [[ring[9], right], [left, ring[11]]]) {
    const { point, w, band } = wall(mass, a, b);
    brickFace(formwork, point(0), point(w), crown, pale, plinth, { scale: 1.32 });
    band(0, w, 5.53, 5.72, 0.16, lintel);
    band(0, w, crown, crown + 0.17, 0.21, slate, -0.24);
  }
  // Each facet is one tall light. The two centre lights meet at the doors.
  for (let i = 1; i <= lights; i++) {
    const f = wall(mass, bow[i - 1], bow[i]);
    const { panel, band, w } = f;
    const door = i === lights / 2 || i === lights / 2 + 1;
    glass(f, plinth, crown, 1, door);
    if (door) {
      const pull = i === lights / 2 ? w - 0.16 : 0.16;
      band(0, w, 5.38, 5.52, 0.18, bronze);
      panel(pull - 0.03, pull + 0.03, 4, 4.72, silver, 0.19);
    }
    band(-0.03, w + 0.03, crown, crown + 0.15, 0.28, slate, -0.24);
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
      const eastEnd = i === 8, split = w * (eastEnd ? 0.39 : 0.61);
      const x = w * (eastEnd ? 0.34 : 0.66);
      const low = lobby + 0.22;
      for (const [a, b, h] of [[0, split, eastEnd ? low : crown], [split, w, eastEnd ? crown : low]]) {
        band(a, b, lobby, h, 0, lintel, -4.25);
        band(a, b, h, h + 0.17, 0.31, slate, -4.31);
        brickFace(formwork, point(a), point(b), 5.32, pale, 0, { scale: 1.32 });
        // The upper panels stand proud of the lower wall, casting
        // a continuous reveal above the canopies.
        band(a, b, 5.32, 5.55, 0.11, cornice);
        band(a, b, 5.55, h, 0.19, lintel);
        brickFace(formwork, point(a, 0.19), point(b, 0.19), h, pale, 5.55, { scale: 1.32 });
        band(a, b, h - 0.3, h, 0.25, lintel);
        band(a, b, 5.55, 5.72, 0.25, lintel);
        const n = Math.ceil((b - a) / 2.9);
        for (let k = 1; k < n; k++) {
          const t = a + k * (b - a) / n;
          f.panel(t, t + 0.025, 5.72, h - 0.3, cornice, 0.224);
        }
      }
      band(0, w, 0, 0.34, 0.12, cornice);
      // Set a narrow door deep between two stone cheeks. The hood
      // slopes back to the wall, with a glazed strip above the door.
      entry(f, x, 3.34, { hooded: false });
      for (const t of [x - 1.96, x + 1.67]) band(t, t + 0.29, 0, 3.26, 0.42, lintel);
      // Close the cheeks and underside of each wedge. The glazed
      // strip follows the slope directly above the doors.
      const section = (a, b, d, back) => [point(x + a, d), point(x + b, d),
        point(x + b, back), point(x + a, back)];
      const hood = d => section(-3.94, 3.94, d, 0);
      mass.loft(hood(2.76), hood(0.18), 3.36, 5.03, FRONTAGE.tires, { cap: true, soffit: true });
      mass.loft(section(-1.26, 1.26, 2.8, 2.71), section(-1.26, 1.26, 0.22, 0.13),
        3.36, 5.03, silver, { cap: true });
      band(x - 3.94, x + 3.94, 3.24, 3.36, 2.8, slate);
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
  const rake = 0.45;
  const plate = (left, right, front, rear) => {
    const p = (x, d) => at(x, d + rake * Math.abs(x));
    // Cut each end square to its wing, leaving only a narrow
    // overhang above the glazed end of the ballroom.
    const inset = (rear - front) * rake / (1 + rake ** 2);
    return [p(inset - left, rear), p(0, rear), p(right - inset, rear),
      p(right, front), p(0, front), p(-left, front)];
  };
  const wings = plate(35.2, 37.4, 10.3, 33.3);
  const skirt = plate(36.3, 38.6, 9.1, 34.4);
  mass.block(skirt, { base: lobby, top: shoulder, tone: bronze, roof: roofs[1], soffit: true });
  mass.block(wings, { base: shoulder, top: eaves, tone: bronze, roof: roofs[0] });
  roofSheets(decks, skirt, shoulder + 0.024, 0, 0.85);
  roofSheets(decks, wings, eaves + 0.024, 0);

  // Split each wing at the lift tower. Seven room bays face Scope on
  // each side, with a deeper frame at party walls than at sidelights.
  const shaft = 9.55, cut = shaft * Math.hypot(1, rake), rooms = 8;
  function curtain(loop, base, cap, floors) {
    around(mass, loop, ({ w, point, panel, band }, i) => {
      const l = i === 4 ? cut : 0, r = i === 3 ? w - cut : w;
      const bays = i === 3 || i === 4 ? 7 : Math.round((r - l) / 3.95);
      const pitch = (r - l) / bays, h = (cap - base) / floors;
      // Run each floor rail across the full face behind the fins.
      for (let k = 0; k < floors; k++) {
        const y = base + k * h;
        band(l, r, y, y + 0.095, 0.16, darkBronze);
      }
      for (let j = 0; j < bays; j++) {
        const x = l + j * pitch, end = x + pitch, pane = pitch / 3;
        // Three narrow lights per structural bay. Keep the middle
        // vent in its own opening so the outer panes run sill to head.
        for (let k = 0; k < floors; k++) {
          const y = base + k * h, head = y + h - 0.045;
          const sill = y + (floors === 1 ? 1.04 : 0.36);
          panel(x, end, y + 0.045, sill, hotelGlass[1], 0.06, precast);
          for (let p = 0; p < 3; p++) {
            const a = x + p * pane, b = a + pane;
            const tint = (7 * j + 3 * k + i + p) % 11;
            const hue = floors === 1 ? windows[2] : hotelGlass[tint < 2 ? 3 : tint < 5 ? 1 : 2];
            const vent = p === 1 && floors > 1;
            panes.panel(point(a), point(b), vent ? y + 0.96 : sill + 0.055, head, hue, 0.075, precast);
            if (vent) {
              panel(a, b, y + 0.32, y + 0.96, FRONTAGE.tires, 0.1, recess);
              band(a, b, y + 0.85, y + 0.96, 0.26, darkBronze);
            }
          }
        }
        for (const t of [x + pane, end - pane]) band(t - 0.052, t + 0.052, base, cap, 0.24, darkBronze);
        band(x - 0.085, x + 0.085, base, cap, 0.42, darkBronze);
      }
      band(r - 0.085, r + 0.085, base, cap, 0.42, darkBronze);
      band(l - 0.1, r + 0.1, cap - 0.25, cap + 0.09, 0.49, bronze, -0.22);
      band(l - 0.1, r + 0.1, cap + 0.09, cap + 0.23, 0.53, cornice, -0.25);
    });
  }
  curtain(skirt, lobby, shoulder, 1);
  curtain(wings, shoulder, eaves, rooms);

  const tip = -4.1, nose = shaft * rake + tip;
  const core = [at(-shaft, 20), at(shaft, 20), at(shaft, nose), at(0, tip), at(-shaft, nose)];
  mass.block(core, { base: crown, top, tone: lintel, roof: roofs[0] });
  roofSheets(decks, core, top + 0.024, 0);
  around(mass, core, ({ w, band, panel, point }) => {
    // Turn the board imprint through a quarter turn so horizontal
    // concrete courses continue at the same height around the vee.
    const skin = brickPanel(top - crown, w, pale, { scale: 0.72 }).rotateZ(Math.PI / 2);
    const [x, z] = point(w / 2, 0.017), [a, b] = point(0, 0.017);
    formwork.add(skin, x, (top + crown) / 2, z, Math.atan2(z - b, a - x));
    // Horizontal lift joints carry around the pointed core.
    for (let y = shoulder; y < top - 0.5; y += (eaves - shoulder) / rooms) {
      panel(0, w, y - 0.03, y, cornice, 0.036);
    }
    band(-0.04, w + 0.04, top - 0.42, top - 0.21, 0.09, cornice);
    band(-0.07, w + 0.07, top - 0.21, top + 0.12, 0.24, lintel, -0.25);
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
  const house = plate(24.8, 25.8, 13.1, 28.6);
  const ridge = top - 3.26;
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
    band(0, w, eaves, eaves + 0.42, 0.08, bronze);
    band(0, w, ridge - 0.23, ridge, 0.14, lintel);
    band(-0.06, w + 0.06, ridge, ridge + 0.17, 0.26, cornice, -0.24);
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
