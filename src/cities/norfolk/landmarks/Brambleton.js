import * as THREE from 'three';
import { FRONTAGE, granbyBrick, terraceShingles } from '../materials.js';
import { brickFace } from './StreetFront.js';
import { edge, edgeFrame } from './Frontage.js';
import { STREET } from './Podium.js';
import { panels } from '../props/WalkRuns.js';
import { busTerminal } from './BusTerminal.js';
import { queenStreet } from './QueenStreet.js';
import { communityCenter, youngSchool } from './YoungSchool.js';
import { pilotPlace, pilotAnnex } from './PilotPlace.js';
import { Parts, brickPanel, roofSheets } from './parts.js';
import { courtRows, terraceRows, rowLayout, rowDoors, youngTerrace } from './YoungTerrace.js';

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
  const lobby = 10.8, shoulder = 15.86, eaves = top - 8.14;
  // Keep the surveyed plinth at grade. The curtain wall curves back
  // between the two end pavilions, leaving a stone terrace at its foot.
  const plinth = 3.14, crown = lobby + 2.24;
  // Start the glazing behind the heads of the stairs. The two short
  // stone returns close the ends of the terrace at the original corners.
  const east = edgeFrame(ring[9], ring[10]), west = edgeFrame(ring[10], ring[11]);
  const right = east.point(0.85, -1.85), left = west.point(west.length - 0.85, -1.85);
  const control = mix(ring[10], mix(right, left, 0.5), 0.12);
  const lights = 18;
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
      if (curved) {
        band(0, w, 5.6, 6.84, 0.16, precast, 0.05);
        band(0, w, cap - 0.96, cap - 0.12, 0.16, precast, 0.05);
      } else {
        mass.panel(a, b, 5.6, 6.84, hotelGlass[1], 0.09, precast);
        mass.panel(a, b, cap - 0.96, cap - 0.12, hotelGlass[1], 0.09, precast);
      }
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
    } else if (i === 2 || i === 15) {
      // Carry the two-storey glazing out to the canopy ends. Step
      // the solid wings forward, framing the recessed arrival hall.
      const east = i === 2;
      const a = east ? 4.84 : 0, b = east ? w : w - 4.84;
      glass(wall(mass, point(east ? 0 : b), point(east ? a : w)), 0.21, lobby, 3);
      const wing = wall(mass, point(a, 0.48), point(b, 0.48));
      band(a, b, 3.42, lobby, 0.47, cornice);
      ribbon(wall(mass, point(a), point(b)), (b - a) / 2, 5.6);
      brickFace(formwork, wing.point(0), wing.point(wing.w), lobby, pale, 3.58, { scale: 1.32 });
      wing.band(0, wing.w, 5.53, 5.7, 0.1, lintel);
      wing.band(0, wing.w, lobby, lobby + 0.19, 0.24, cornice, -0.52);
      return;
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

  // The room wings sit just behind the folded face of the concrete
  // core. Measure every setback normal to the same pair of facades.
  const at = (x, back) => [-35.6 + 0.97 * x - 0.243 * back, -238 - 0.243 * x - 0.97 * back];
  const rake = 0.415, scale = Math.hypot(1, rake);
  const vee = (x, d) => at(x, d + rake * Math.abs(x));
  const plate = (left, right, front, rear) => {
    const inset = (rear - front) * rake / (1 + rake ** 2);
    return [vee(inset - left, rear), vee(0, rear), vee(right - inset, rear),
      vee(right, front), vee(0, front), vee(-left, front)];
  };
  const shaft = 9.92, rooms = 8;
  const wings = plate(33.86, 35.16, 11.64, 33.94);
  const skirt = plate(36.42, 37.72, 9.34, 35.78);
  // Cut the two membrane decks on the valley. Each half has seams
  // parallel to its own eaves and a continuous folded coping.
  function wingRoof(loop, y, light) {
    for (const half of [[0, 1, 4, 5], [1, 2, 3, 4]]) {
      roofSheets(decks, half.map(i => loop[i]), y + 0.024, 2, light);
    }
  }

  // On the Scope side the opaque aprons are nearly the same rose
  // bronze as the lights. Keep the reflected sky in the upper lights
  // and vary each room as a unit across its three panes.
  const aprons = new THREE.Color(precast).lerp(new THREE.Color(hotelGlass[1]), 0.32);
  const glow = new THREE.Color(lintel).lerp(new THREE.Color(precast), 0.38);
  const glazing = hotelGlass.map(tone => new THREE.Color(tone).lerp(glow, 0.37));

  // Seven tripartite bays on either side of the central pier. Side
  // lights continue past the dark centre vent. The pale opaque panels
  // mask the slabs, while the deep bronze fins run past every floor.
  function curtain(loop, base, cap, floors) {
    mass.block(loop, { base, top: cap, tone: darkBronze, roof: roofs[0], soffit: true });
    wingRoof(loop, cap, 0.92);
    const h = (cap - base) / floors;
    around(mass, loop, ({ w, point, panel, band }, i) => {
      const cut = shaft * scale;
      const l = i === 4 ? cut : 0, r = i === 3 ? w - cut : w;
      const skirtLevel = floors === 1;
      const bays = i === 3 || i === 4 ? 7 : Math.round((r - l) / 3.95);
      const pitch = (r - l) / bays, pane = pitch / 3;
      for (let k = 0; k < floors; k++) {
        const y = base + k * h, head = y + h - 0.07;
        const sill = y + (skirtLevel ? 0.93 : 0.71);
        const vent = sill + (skirtLevel ? 0.66 : 0.52);
        panel(l, r, y, sill, aprons, 0.082, precast);
        panel(l, r, y, y + 0.072, darkBronze, 0.1);
        panel(l, r, sill - 0.06, sill, darkBronze, 0.11);
        for (let j = 0; j < bays; j++) {
          const x = l + j * pitch;
          const tint = (7 * j + 3 * k + i) % 11;
          const hue = glazing[tint < 2 ? 3 : tint < 5 ? 1 : 2];
          // The black opening sits at the foot of the middle pane.
          // Leave the flanking lights full height down to the sill.
          for (let p = 0; p < 3; p++) {
            const a = x + p * pane;
            panes.panel(point(a), point(a + pane), p === 1 ? vent : sill, head, hue, 0.075, glow);
          }
          panel(x + pane, x + 2 * pane, sill, vent, FRONTAGE.tires, 0.1, darkBronze);
          band(x + pane, x + 2 * pane, vent - 0.09, vent, 0.21, darkBronze);
        }
      }
      for (let j = 0; j < bays; j++) {
        const x = l + j * pitch;
        for (const t of [x + pane, x + 2 * pane]) band(t - 0.048, t + 0.048, base, cap, 0.19, darkBronze);
        band(x - 0.09, x + 0.09, base, cap, 0.39, darkBronze);
      }
      band(r - 0.09, r + 0.09, base, cap, 0.39, darkBronze);
      // The lower floor projects on all sides, leaving a pale
      // terrace band and a recessed shadow line below the upper bank.
      if (skirtLevel) {
        band(l, r, cap - 0.58, cap - 0.13, 0.26, lintel, -0.17);
        band(l, r, cap - 0.13, cap + 0.09, 0.32, bronze, -0.28);
      } else {
        band(l, r, base, base + 0.24, 0.23, darkBronze);
        band(l, r, cap - 0.08, cap + 0.32, 0.23, darkBronze, -0.29);
        band(l - 0.04, r + 0.04, cap + 0.32, cap + 0.4, 0.27, bronze, -0.33);
      }
    });
  }
  curtain(skirt, lobby, shoulder, 1);
  curtain(wings, shoulder, eaves, rooms);

  // Keep the point slightly proud of the lower curtain wall. The
  // broad side returns of the shaft disappear inside the two wings.
  const core = [at(-shaft, 24.5), at(shaft, 24.5), vee(shaft, 8.96), vee(0, 8.96), vee(-shaft, 8.96)];
  mass.block(core, { base: lobby, top, tone: lintel, roof: roofs[0] });
  roofSheets(decks, core, top + 0.024, 0);
  around(mass, core, ({ w, band, panel, point }) => {
    const skin = brickPanel(top - lobby, w, pale, { scale: 0.72 }).rotateZ(Math.PI / 2);
    const [x, z] = point(w / 2, 0.017), [a, b] = point(0, 0.017);
    formwork.add(skin, x, (top + lobby) / 2, z, Math.atan2(z - b, a - x));
    for (let y = shoulder; y < top - 0.5; y += (eaves - shoulder) / rooms) {
      panel(0, w, y - 0.042, y, cornice, 0.036);
    }
    band(-0.04, w + 0.04, top - 0.42, top - 0.21, 0.09, cornice);
    band(-0.07, w + 0.07, top - 0.21, top + 0.12, 0.24, lintel, -0.25);
  });

  // Fold a single, lower mechanical gallery around the three rear
  // faces of the shaft. The two shoulders seen from Scope stay solid,
  // with the louvres turned towards the loop and the open roof wells.
  const plant = plate(21.7, 22.6, 13.46, 26.35);
  const hood = [...plant.slice(0, 4), vee(shaft, 13.46), core[1], core[0], vee(-shaft, 13.46), plant[5]];
  const ridge = eaves + 2.44;
  mass.block(hood, { base: eaves, top: ridge, tone: lintel, roof: roofs[1] });
  roofSheets(decks, hood, ridge + 0.024, 3, 0.82);
  around(mass, hood, ({ w, point, band, panel }, i) => {
    if (i >= 4 && i <= 6) return;
    brickFace(formwork, point(0), point(w), ridge, pale, eaves);
    if (i !== 3 && i !== 7) {
      const vents = Math.floor(w / 3.3);
      for (let j = 0; j < vents; j++) {
        const x = (j + 0.5) * w / vents;
        panel(x - 1.34, x + 1.34, eaves + 0.38, ridge - 0.4, slate, 0.05);
        for (let y = eaves + 0.51; y < ridge - 0.54; y += 0.32) {
          panel(x - 1.34, x + 1.34, y, y + 0.12, roofs[1], 0.078);
        }
      }
    }
    band(-0.06, w + 0.06, ridge - 0.16, ridge + 0.08, 0.19, cornice, -0.24);
  });

  for (const side of [-1, 1]) {
    // Leave an open service well between the rooftop plant and the
    // screen at each end. The wells step down towards the outer walls.
    const i = side < 0 ? 5 : 2;
    const { point, length } = edgeFrame(wings[i], wings[(i + 1) % wings.length]);
    const box = (a, b, d, back) => [point(a, -d), point(b, -d), point(b, -back), point(a, -back)];
    const bank = box(4.4, length - 4.4, 3.1, 8.4);
    mass.block(bank, { base: eaves, top: eaves + 1.12, tone: slate });
    for (const j of [0, 1, 2]) {
      const t = 5.04 + j * (length - 9.44) / 3;
      const unit = box(t, t + 3.28, 3.44, 7.82);
      mass.block(unit, { base: eaves + 1.12, top: eaves + 1.85, tone: roofs[0], roof: slate });
    }
    const screen = box(3.98, length - 3.98, 2.42, 2.82);
    mass.block(screen, { base: eaves, top: eaves + 1.54, tone: bronze, roof: cornice });
    const outer = wall(mass, screen[0], screen[1]);
    for (let y = eaves + 0.14; y < eaves + 1.48; y += 0.26) {
      outer.panel(0, outer.w, y, y + 0.12, roofs[1], 0.056);
    }
  }
}

/** Flat paving keeps the entire hotel court and residential paths open. */
export function brambletonGround(plan, { grass, walks, downtown }, shadows) {
  grass.shape([[-51, -227], [-19, -237], [4, -191], [-49, -178]]);
  // A continuous lawn from the loop road to the north sidewalk.
  // Terminate the paths on the walk, short of its roadside paver strip.
  grass.shape([[89, -175], [62, -235], [123, -277], [142, -266], [160, -264],
    [357, -316], [395, -323], [416, -262], [343, -239], [99, -173]]);
  const northWalk = plan.paths.find(p => p.id === 1018874678).pts.filter(([x]) => x > 98 && x < 425);
  for (const b of plan.buildings) {
    const courtRow = courtRows.has(b.id);
    if (!courtRow && !terraceRows.has(b.id)) continue;
    const { walls, stair, direction, setback } = rowLayout(b);
    for (let i = 0; i < walls.length; i++) {
      const a = walls[i], c = walls[(i + 1) % walls.length];
      const { length: w, point } = edgeFrame(a, c);
      if (w < 20) {
        // The last gable on Lincoln is only two metres from the map
        // limit. Turn its footway tightly along the recessed entry.
        const tight = b.id === 407247063 && i === 3;
        const [depth, verge, turn] = tight ? [0.92, 1.42, 1.08] : [2.18, 4, 2.42];
        grass.shape([point(0), point(w), point(w, verge), point(0, verge)]);
        // Carry both long walks round the end landing, set back from
        // the trees in the verge and the through walk on Brambleton.
        if (i === stair) {
          // Pass the foot of the stair, then turn into both courts.
          // Keep the front path on its original line across the lawn.
          const path = [point(-4.6, setback), point(-turn, depth + setback),
            point(w + turn, depth + setback), point(w + 4.6, setback)];
          const foot = direction === 1 ? -0.46 : w + 0.46;
          const yaw = Math.atan2(a[1] - c[1], c[0] - a[0]);
          const [x, z] = point(w / 2 - direction * (w / 4 - 0.46), 0.63);
          shadows.pad(x, STREET, z, w / 2 + 0.46, 1.25, yaw, 0.83, 0.62);
          shadows.pad((a[0] + c[0]) / 2, STREET, (a[1] + c[1]) / 2, w, 0.2, yaw, 1.12);
          walks.ribbon(path, 1.35);
          panels(downtown, path, 1.35);
          walks.ribbon([point(foot, 0), point(foot, depth + setback)], 1.56, false);
          continue;
        }
        walks.ribbon([point(-4.6), point(-turn, depth), point(w + turn, depth), point(w + 4.6)], 1.35);
        walks.ribbon([point(w / 2, -1.13), point(w / 2, depth)], 1.95, false);
        continue;
      }
      grass.shape([point(0), point(w), point(w, 5), point(0, 5)]);
      // Keep the avenue junctions fixed even when the facade steps
      // back. Only the door branches move with the new wall.
      const walk = edgeFrame(b.ring[i], b.ring[(i + 1) % walls.length]);
      const ends = [walk.point(0, 4.6), walk.point(walk.length, 4.6)];
      walks.ribbon(ends, 1.35);
      if (!courtRow) panels(downtown, ends, 1.35);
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
        if (dz <= 0 || dz >= 21) continue;
        const target = junction || [x + dz * 0.24, z + dz];
        const link = edgeFrame(end, target);
        walks.ribbon([end, target], 1.35, false);
        // Stop at the back of the public walk, before its brick header.
        panels(downtown, [end, link.point(link.length - 1.2)], 1.35);
      }
    }
  }
}

export class Brambleton {
  brickwork = new Parts();
  shingles = new Parts();

  constructor(mass, limestone) {
    this.mass = mass;
    this.limestone = limestone;
  }

  add(b, shops, streetBrick, panes, decks) {
    if (b.id === 407402442) hotel(this.mass, b, shops.formwork, panes, decks);
    else if (b.id === 407246844) youngSchool(this.mass, this.brickwork, panes, decks, b);
    else if (b.id === 407246854) communityCenter(this.mass, streetBrick, panes, decks, b);
    else if (b.id === 407402449) busTerminal(shops, b.ring, panes, decks);
    else if (b.id === 407403104) pilotPlace(this.mass, this.brickwork, panes, decks, b);
    else if (b.id === 407402895) pilotAnnex(this.mass, this.brickwork, this.limestone, panes, decks, b);
    else if (b.id === 407247220) queenStreet(this.mass, streetBrick, this.shingles, b.ring, panes, decks);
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
