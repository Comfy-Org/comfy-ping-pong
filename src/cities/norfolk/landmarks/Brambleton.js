import * as THREE from 'three';
import { FRONTAGE, granbyBrick, terraceShingles } from '../materials.js';
import { tube } from './NauticusSteel.js';
import { brickFace } from './StreetFront.js';
import { terraceStairs, terraceHeight } from './BrambletonTerrace.js';
import { edge, edgeFrame } from './Frontage.js';
import { STREET } from './Podium.js';
import { panels } from '../props/WalkRuns.js';
import { busTerminal } from './BusTerminal.js';
import { queenStreet } from './QueenStreet.js';
import { communityCenter, youngSchool } from './YoungSchool.js';
import { pilotPlace, pilotAnnex } from './PilotPlace.js';
import { Parts, roofSheets } from './parts.js';
import { avenueRows, bendRows, boulevardRows, courtRows, schoolRows, terraceRows, rowLayout, rowDoors, youngTerrace } from './YoungTerrace.js';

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

/** The Monticello hotel. Two angled room wings sit well back from the
 * ballroom roof. Only the pale central core reaches the mapped 47.8 m. */
function hotel(mass, { ring, top }, formwork, brick, panes, decks) {
  const { hotelGlass, bronze, silver, precast } = FRONTAGE;
  // The Auto Row survey records painted brick on the lift tower and
  // convention wings. Keep the exposed concrete on the structural returns.
  const pale = new THREE.Color(FRONTAGE.exchangeStone).multiplyScalar(1.65);
  const paint = new THREE.Color(lintel).multiplyScalar(1.16);
  const veneer = (a, b, base, high, offset = 0) =>
    brickFace(brick, a, b, high, paint, base, { offset, rise: base });
  const darkBronze = new THREE.Color(bronze).multiplyScalar(0.52);
  const lobby = 10.8, shoulder = 17.84, eaves = top - 7.48;
  // Keep the surveyed plinth at grade. The curtain wall curves back
  // between the two end pavilions, leaving a stone terrace at its foot.
  const plinth = terraceHeight, crown = lobby + 2.24;
  // Start the glazing behind the heads of the stairs. The two short
  // stone returns close the ends of the terrace at the original corners.
  const east = edgeFrame(ring[9], ring[10]), west = edgeFrame(ring[10], ring[11]);
  const right = east.point(0.24, -1.68), left = west.point(west.length - 0.24, -1.68);
  const control = mix(ring[10], mix(right, left, 0.5), 0.36);
  const lights = 18;
  const bow = Array.from({ length: lights + 1 }, (_, i) => {
    const t = i / lights;
    return mix(mix(right, control, t), mix(control, left, t), t);
  });
  // Cut the west entrance into the mapped end of the wing. The two
  // stone shoulders stay on the survey line, with a deeper vestibule
  // inside the shadow of the second floor.
  const avenue = wall(mass, ring[14], ring[15]);
  const mid = avenue.w / 2, jamb = 4.06, recessDepth = 1.62;
  const doors = [
    avenue.point(mid - jamb), avenue.point(mid - jamb + 0.58, -recessDepth),
    avenue.point(mid + jamb - 0.58, -recessDepth), avenue.point(mid + jamb),
  ];
  // The clerestories turn the west corner behind two solid shoulders.
  // Cut the backing at both windows, independently of the door recess
  // below. A continuous beam bridges the vestibule at the upper level.
  const endBay = 4.86, reveal = 0.92;
  const sideWall = wall(mass, ring[13], ring[14]);
  const opening = (f, l, r) => [f.point(l), f.point(l, -reveal), f.point(r, -reveal), f.point(r)];
  const ballroom = [...ring.slice(0, 10), ...bow, ...ring.slice(11, 14),
    ...opening(sideWall, 1.65, sideWall.w - endBay), ring[14],
    ...opening(avenue, endBay, avenue.w - endBay), ring[15]];
  // The boulevard drive pinches against the east corner. Fold the
  // ground floor behind the survey line, with the outer two piers
  // still on it. The ballroom above bridges the entire recess.
  const drive = wall(mass, ring[5], ring[6]);
  const inset = (s, d) => drive.point(drive.w / 2 + s, -d);
  const bay = [inset(-7.62, 0), inset(-6.62, 0.93), inset(-3.43, 0.93),
    inset(-2.68, 2.04), inset(2.68, 2.04), inset(3.43, 0.93), inset(6.62, 0.93), inset(7.62, 0)];
  const terrace = [...ring.slice(0, 6), ...bay, ring[6]];
  // Only the parking returns have a ribbon of glass at grade. On the
  // garden elevation the painted walls run down to a low stone base,
  // folding into the two narrow portals beneath the shed roofs.
  const outerParapet = lobby + 1.06;
  function gardenEnd(i) {
    const f = wall(mass, ring[i], ring[i + 1]);
    const { point, w, band } = f;
    const x = w * (i === 8 ? 0.34 : 0.66);
    const a = x - 1.36, b = x + 1.36;
    const left = point(a + 0.19, -0.84), right = point(b - 0.19, -0.84);
    terrace.push(ring[i], point(a), left, right, point(b));
    for (const [l, r] of [[0, a], [b, w]]) {
      veneer(point(l), point(r), 0.32, plinth, l);
      band(l, r, 0, 0.26, 0.08, cornice);
      band(l, r, 0.26, 0.32, 0.1, lintel);
    }
    for (const [l, r] of [[point(a), left], [right, point(b)]]) {
      const jamb = wall(mass, l, r);
      jamb.band(0, jamb.w, 0, plinth, 0.045, precast);
    }
    terraceEntry(f, x, wall(mass, left, right));
  }
  function pavilion(i) {
    const f = wall(mass, ring[i], ring[i + 1]);
    const { point, w } = f;
    const door = w - 6.21;
    const runs = i === 7 ? [[w - 6.9, w - 0.48]] : [[0.48, door - 2.38], [door + 2.38, w - 0.48]];
    terrace.push(ring[i]);
    for (const [l, r] of runs) {
      const a = point(l, -0.34), b = point(r, -0.34);
      terrace.push(point(l), a, b, point(r));
      const inset = wall(mass, a, b);
      const count = Math.round((r - l) / 1.08);
      for (let j = 0; j < count; j++) {
        const t = j * inset.w / count;
        panes.panel(inset.point(t), inset.point(t + inset.w / count), 0.21, plinth - 0.16,
          FRONTAGE.lancet, 0.04, silver);
        inset.band(t, t + 0.07, 0.2, plinth, 0.14, darkBronze);
      }
      f.band(l, r, 0, 0.21, 0.02, cornice, -0.36);
      f.band(l, r, plinth - 0.18, plinth, 0.11, darkBronze, -0.36);
    }
    // Face only the solid piers. The head projects over the inset glazing.
    let start = 0;
    for (const [l, r] of [...runs, [w, w]]) {
      brickFace(formwork, point(start), point(l), plinth, pale, 0, { scale: 1.32 });
      f.band(start, l, 0, 0.25, 0.05, cornice);
      start = r;
    }
    f.band(0, w, plinth, plinth + 0.17, 0.26, lintel);
  }
  pavilion(7);
  gardenEnd(8);
  terraceStairs(mass, formwork, ring, terrace, pale);
  gardenEnd(11);
  pavilion(12);
  terrace.push(ring[13], ring[14], ...doors, ring[15]);
  mass.block(terrace, { top: plinth, tone: lintel, roof: cornice });
  mass.block([...ring.slice(0, 10), ...bow, ...ring.slice(11, 15), ...doors, ring[15]],
    { base: plinth, top: 4.46, tone: lintel, soffit: true });
  mass.block(ballroom, { base: 4.46, top: lobby, tone: lintel, roof: roofs[1], soffit: true });
  const gallery = [ring[9], ...bow, ring[11], mix(ring[11], ring[0], 0.47), mix(ring[9], ring[2], 0.47)];
  mass.block(gallery, { base: lobby, top: crown, tone: lintel, roof: roofs[0] });
  roofSheets(decks, ballroom, lobby + 0.024, 8, 0.86);
  roofSheets(decks, gallery, crown + 0.024, 0);

  // Cool full-height glazing behind the bowed terrace. Keep the
  // reflected bands continuous from facet to facet, with a single
  // warm spandrel separating the two storeys and a matching head.
  const champagne = new THREE.Color(precast).lerp(new THREE.Color(hotelGlass[0]), 0.29);
  const galleryHead = crown - 1.06;
  const reflections = [FRONTAGE.lancet, FRONTAGE.officeGlass[2], silver, FRONTAGE.officeGlass[2]];
  function galleryBay({ band, point, w }, j) {
    const centre = j === lights / 2 || j === lights / 2 + 1;
    const tint = reflections[j % reflections.length];
    panes.panel(point(0), point(w), plinth, 5.94, centre ? recess : tint, 0.075, centre ? bronze : silver);
    panes.panel(point(0), point(w), 7.42, galleryHead, tint, 0.075, silver);
    band(0, w, 5.94, 7.42, 0.13, champagne);
    band(0, w, galleryHead, crown, 0.13, precast);
    for (const y of [5.94, 7.35, galleryHead]) band(0, w, y, y + 0.07, 0.16, bronze);
    band(-0.04, 0.04, plinth, crown, 0.25, darkBronze);
    if (centre) {
      const pull = j === lights / 2 ? w - 0.16 : 0.16;
      band(pull - 0.03, pull + 0.03, 4, 4.72, 0.2, silver);
    } else band(0, w, plinth, plinth + 0.14, 0.26, slate);
    band(-0.03, w + 0.03, crown, crown + 0.15, 0.28, slate, -0.24);
  }
  // The lower spandrel aligns with the belt on the stone returns.
  function glass({ band, point, w }, n, doorWidth = 0) {
    band(0, w, 0.21, lobby, 0.05, bronze);
    for (let j = 0; j < n; j++) {
      const x = j * w / n, a = point(x + 0.06), b = point((j + 1) * w / n - 0.06);
      for (const [y, h] of [[0.3, 5.52], [6.92, lobby - 1.04]]) {
        panes.panel(a, b, y, h, FRONTAGE.lancet, 0.08, silver);
      }
      mass.panel(a, b, 5.6, 6.84, hotelGlass[1], 0.09, precast);
      mass.panel(a, b, lobby - 0.96, lobby - 0.12, hotelGlass[1], 0.09, precast);
      band(x - 0.065, x + 0.065, Math.abs(x - w / 2) < doorWidth / 2 ? 3.56 : 0.21, lobby, 0.24, bronze);
    }
  }
  // The two banks of doors turn with the drop-off. Seat the glazing
  // behind bronze stops, with a low stone base under the fixed lights.
  function arrival({ band, point, w }, width) {
    const x = w / 2, left = x - width / 2, right = x + width / 2;
    band(left, right, 0, 3.28, 0.13, darkBronze);
    band(left, right, 2.55, 2.69, 0.29, bronze);
    band(left - 0.09, right + 0.09, 3.21, 3.48, 0.43, bronze);
    band(left - 0.12, right + 0.12, 3.48, 3.56, 0.49, precast);
    band(x - 1.12, x + 1.12, 0, 0.045, 0.29, silver);
    for (const sign of [-1, 1]) {
      const at = t => x + sign * t;
      const rail = (t, width, y, top, depth, tone, back = 0.13) =>
        band(at(t) - width / 2, at(t) + width / 2, y, top, depth, tone, back);
      for (const [t, half, bottom] of [[0.56, 0.505, 0.2], [1.65, 0.415, 0.37]]) {
        const a = point(at(t) - half), b = point(at(t) + half);
        panes.panel(a, b, bottom, 2.55, FRONTAGE.lancet, 0.16, shop);
        panes.panel(a, b, 2.69, 3.21, windows[2], 0.16, silver);
      }
      rail(2.12, 0.12, 0, 3.21, 0.33, bronze);
      rail(1.15, 0.13, 0, 3.21, 0.26, bronze);
      rail(1.65, 0.89, 0, 0.3, 0.24, cornice);
      rail(1.65, 0.9, 0.3, 0.37, 0.29, lintel);
      rail(0.56, 1.05, 0.045, 0.2, 0.2, hotelGlass[1]);
      rail(0.055, 0.075, 0.045, 2.55, 0.215, bronze);
      for (const y of [0.82, 1.54]) rail(0.18, 0.042, y, y + 0.042, 0.31, silver);
      rail(0.18, 0.045, 0.78, 1.62, 0.34, silver, 0.30);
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
    galleryBay(wall(mass, bow[i - 1], bow[i]), i);
  }
  // Carry the arrival court's bronze framing around the smaller
  // entrances. The drive has a lower concrete beam over its recess.
  const avenueSoffit = 3.48;
  function entry({ band, point, panel }, x, span, hood = 'flat') {
    const left = x - span / 2, right = x + span / 2;
    const head = { drive: plinth, avenue: avenueSoffit, shed: 3.14, flat: 3.26 }[hood];
    const panelAt = (l, r, d, back) => [point(l, d), point(r, d), point(r, back), point(l, back)];
    band(left, right, 0, head, 0.098, darkBronze);
    band(left, right, 2.55, 2.675, 0.18, bronze, 0.098);
    band(left, right, head - 0.075, head, 0.178, darkBronze, 0.098);
    panel(left, right, 2.636, 2.653, champagne, 0.181);
    band(x - 0.042, x + 0.042, 2.675, head, 0.153, bronze, 0.098);
    const saddle = d => panelAt(x - 1.16, x + 1.16, d, 0.08);
    mass.loft(saddle(0.2), saddle(0.157), 0, 0.032, silver, { cap: true });
    for (const sign of [-1, 1]) {
      const at = t => x + sign * t;
      const post = (t, half, y, high, d) =>
        band(at(t) - half, at(t) + half, y, high, d, bronze, 0.098);
      const glassPair = (l, r, low, tone) => {
        panes.panel(point(l), point(r), low, 2.542, FRONTAGE.lancet, 0.116, tone);
        panes.panel(point(l), point(r), 2.683, head - 0.083, windows[2], 0.116, silver);
      };
      const outer = span / 2 - 0.06;
      post(outer, 0.06, 0, head, 0.195);
      post(1.18, 0.051, 0, head, 0.179);
      // Split the wider fixed lights. Slope the continuous stone sill
      // back to the glass and return its underside over the plinth.
      const a = sign < 0 ? left + 0.12 : x + 1.231;
      const b = sign < 0 ? x - 1.231 : right - 0.12;
      const lights = b - a > 1.62 ? 2 : 1;
      for (let j = 0; j < lights; j++) {
        const pitch = (b - a) / lights, l = a + j * pitch;
        glassPair(l + 0.015, l + pitch - 0.015, 0.379, sky);
      }
      if (lights === 2) band((a + b) / 2 - 0.032, (a + b) / 2 + 0.032, 0.37, head, 0.153, bronze, 0.098);
      band(a, b, 0, 0.285, 0.153, cornice, 0.098);
      band(a, b, 0.285, 0.334, 0.194, precast, 0.098);
      mass.loft(panelAt(a, b, 0.194, 0.098), panelAt(a, b, 0.127, 0.098), 0.334, 0.37, lintel, { cap: true });

      // Twin glazed leaves with a shadow joint between the meeting
      // stiles. The pulls return onto the bronze, clear of the glass.
      const l = at(0.567) - 0.556, r = l + 1.112;
      glassPair(l + 0.08, r - 0.08, 0.202, shop);
      for (const edge of [l, r - 0.07]) band(edge, edge + 0.07, 0.032, 2.55, 0.145, bronze, 0.098);
      band(l + 0.07, r - 0.07, 2.472, 2.55, 0.145, bronze, 0.098);
      band(l + 0.07, r - 0.07, 0.032, 0.192, 0.145, hotelGlass[1], 0.098);
      panel(l + 0.038, r - 0.038, 0.056, 0.083, champagne, 0.148);
      const grip = point(at(0.161), 0.183);
      for (const y of [0.905, 1.465]) {
        const foot = point(at(0.047), 0.157);
        tube(mass, point(at(0.047), 0.145), y, foot, y, 0.03, champagne, 0.024);
        tube(mass, foot, y, grip, y, 0.013, silver);
      }
      tube(mass, grip, 0.853, grip, 1.517, 0.016, silver);
    }
    if (hood === 'drive' || hood === 'avenue') return;

    // Fold the shed roofs down to the projecting drip. Keep the
    // smaller flat hoods on the parking returns at their original height.
    const shed = hood === 'shed', reach = shed ? 2.45 : 2.28;
    const l = left - (shed ? 0.65 : 0.35), r = right + (shed ? 0.65 : 0.35);
    if (shed) {
      const roof = d => panelAt(l, r, d, 0);
      mass.loft(roof(reach - 0.05), roof(0.18), head, 4.22, slate, { cap: true, soffit: true });
      for (let j = 0; j <= 8; j++) {
        const u = l + 0.044 + j * (r - l - 0.088) / 8;
        const seam = d => panelAt(u - 0.017, u + 0.017, d, d - 0.065);
        mass.loft(seam(reach - 0.008), seam(0.222), head, 4.22, recess, { cap: true });
      }
      band(l, r, 2.98, head, reach - 0.012, recess, reach - 0.14);
      band(l, r, 3.066, 3.099, reach, silver, reach - 0.012);
    } else {
      band(l, r, head, 3.48, reach, slate);
      band(l - 0.03, r + 0.03, 3.48, 3.56, 2.31, lintel);
    }

    // Line the soffit with five trays. Centre a lamp over each
    // sidelight and leave the bronze joints visible from the walk.
    const width = (r - l) / 5;
    for (let j = 0; j < 5; j++) {
      const u = l + j * width;
      const tray = panelAt(u + 0.018, u + width - 0.018, reach - 0.15, 0.2);
      mass.loft(tray, tray, head - 0.029, head, precast, { soffit: true });
      if (j !== 1 && j !== 3) continue;
      const rim = radius => Array.from({ length: 12 }, (_, k) => {
        const angle = k * Math.PI / 6;
        return point(u + width / 2 + radius * Math.cos(angle), 1.21 - radius * Math.sin(angle));
      });
      mass.loft(rim(0.124), rim(0.147), head - 0.062, head - 0.029, darkBronze, { soffit: true });
      mass.loft(rim(0.103), rim(0.107), head - 0.07, head - 0.062, lintel, { soffit: true });
    }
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
    entry(f, centre, span, 'shed');
    band(0, w, 3.22, 3.43, 0.39, cornice);
    band(0, w, 3.43, 3.58, 0.42, lintel);
  }
  // Fold the taller end panel and recessed clerestory around the
  // corner. Both elevations share a sill and a stepped roof profile.
  const sill = 5.68;
  const chamfer = d => [sideWall.point(sideWall.w, d), avenue.point(0, d), ring[14]];
  mass.block(chamfer(0.88), { base: sill, top: lobby + 1.54, tone: lintel, soffit: true });
  mass.block(chamfer(0.96), { base: lobby + 1.54, top: lobby + 1.68, tone: slate });
  function upperWing(f, start, end, lights, cornerAtStart) {
    const { point, w, band } = f;
    // Fold the precast returns over the base ribbon. Both faces
    // share the higher corner cap looking down the avenue.
    for (const [l, r] of [[0, start], [end, w]]) {
      const corner = cornerAtStart ? l === 0 : r === w;
      const top = lobby + (corner ? 1.54 : 0.58);
      const projection = corner ? 0.88 : 0.55;
      band(l, r, sill, top, projection - 0.08, cornice, -1.26);
      const count = Math.ceil((r - l) / 1.68);
      for (let j = 0; j < count; j++) {
        const a = l + j * (r - l) / count, b = l + (j + 1) * (r - l) / count;
        band(a + 0.022, b - 0.022, sill, top, projection, lintel, projection - 0.1);
        brickFace(formwork, point(a + 0.022, projection), point(b - 0.022, projection),
          top, pale, sill, { scale: 1.32, offset: a });
      }
      band(l, r, top, top + 0.14, projection + 0.08, slate, -1.32);
    }
    const pitch = (end - start) / lights;
    band(start, end, 4.46, sill, 0, lintel, -reveal);
    band(start, end, sill, lobby, -reveal + 0.02, darkBronze, -reveal);
    for (let j = 0; j < lights; j++) {
      const a = start + j * pitch;
      panes.panel(point(a), point(a + pitch), sill, lobby - 0.54, FRONTAGE.lancet, -0.8, hotelGlass[2]);
      band(a - 0.055, a + 0.055, sill, lobby - 0.4, -0.57, bronze, -reveal);
    }
    band(0, w, sill - 0.18, sill, 0.56, lintel, -reveal);
    band(start, end, lobby - 0.54, lobby + 0.18, 0.24, darkBronze, -1.05);
    band(start, end, lobby + 0.18, lobby + 0.3, 0.35, cornice, -1.12);
  }

  function avenueFront(f) {
    const { point, w, band } = f;
    // Return the glazing into the splayed ends of the entrance and
    // bridge the gap above the doors. The roof ledge runs through
    // the wing but the two end parapets rise above the bronze frame.
    const head = 4.46;
    const inner = wall(mass, doors[1], doors[2]);
    entry(inner, inner.w / 2, inner.w, 'avenue');
    inner.panel(0, inner.w, avenueSoffit, head, recess, 0.06, sky);
    for (const [a, b] of [[doors[0], doors[1]], [doors[2], doors[3]]]) {
      const side = wall(mass, a, b);
      side.band(0, side.w, 0, head, 0.045, darkBronze);
      panes.panel(side.point(0.08), side.point(side.w - 0.08), 0.24, head - 0.13, recess, 0.072, sky);
    }
    band(mid - jamb, mid + jamb, head, head + 0.22, 0, bronze, -recessDepth - 0.04);
    for (const [l, r] of [[0, mid - jamb], [mid + jamb, w]]) {
      // A continuous sill and low strip of glass wrap the lobby.
      // Keep the supports at the edge of the existing footprint.
      const span = (r - l - 0.96) / 4;
      band(l, r, 0, 0.39, 0.065, cornice);
      band(l, r, 0.39, head, 0.052, bronze);
      for (let j = 0; j < 4; j++) {
        const t = l + 0.48 + span * j;
        panes.panel(point(t + 0.04), point(t + span - 0.04), 0.42, 3.26, recess, 0.09, sky);
        band(t, t + 0.076, 0.36, head, 0.23, darkBronze);
        f.panel(t + 0.08, t + span, 3.34, head, hotelGlass[1], 0.088, precast);
      }
      for (const t of [l, r - 0.48]) {
        band(t, t + 0.48, 0, head, 0.14, cornice);
        brickFace(formwork, point(t, 0.14), point(t + 0.48, 0.14), head, pale, 0.23, { scale: 1.32 });
      }
      band(l, r, 3.22, 3.34, 0.29, darkBronze);
    }
    band(0, w, head, head + 0.23, 0.41, darkBronze);
    band(0, w, head + 0.23, sill, 0.34, lintel);
    brickFace(formwork, point(0, 0.34), point(w, 0.34), sill, pale, head + 0.23, { scale: 1.32 });
    upperWing(f, endBay, w - endBay, 8, true);
    // A dark folded hood with a light central strip, like the pair
    // on the pool side. Its underside extends to the recessed doors.
    const roof = (a, b, d) => [point(mid + a, d), point(mid + b, d),
      point(mid + b, d - 0.16), point(mid + a, d - 0.16)];
    for (const [a, b, tone] of [[-4.62, -1.24, slate], [-1.24, 1.24, silver], [1.24, 4.62, slate]]) {
      mass.loft(roof(a, b, 3.26), roof(a, b, 0.32), 3.66, 5.46, tone, { cap: true, soffit: true });
    }
    band(mid - 4.62, mid + 4.62, avenueSoffit, 3.66, 3.26, darkBronze, -recessDepth);
    for (const t of [mid - 4.62, mid + 4.46]) {
      const cheek = d => [point(t, d), point(t + 0.16, d), point(t + 0.16), point(t)];
      mass.loft(cheek(3.21), cheek(0.24), 3.66, 5.46, bronze, { cap: true });
    }
  }

  function boulevardFront({ point, w, band }) {
    for (let i = 1; i < bay.length; i++) {
      const f = wall(mass, bay[i - 1], bay[i]);
      if (i === 4) {
        entry(f, f.w / 2, f.w, 'drive');
        continue;
      }
      if (i === 1 || i === bay.length - 1) {
        brickFace(formwork, f.point(0), f.point(f.w), plinth, pale, 0, { scale: 1.32 });
        continue;
      }
      const n = Math.round(f.w / 1.1);
      f.band(0, f.w, 0.04, plinth, 0.04, darkBronze);
      for (let j = 0; j < n; j++) {
        const l = j * f.w / n, r = (j + 1) * f.w / n;
        panes.panel(f.point(l + 0.05), f.point(r - 0.05), 0.32, plinth - 0.17,
          FRONTAGE.lancet, 0.08, silver);
        f.band(l, l + 0.075, 0.23, plinth, 0.17, bronze);
      }
      f.band(0, f.w, 0, 0.26, 0.18, cornice);
    }
    const pier = w / 2 - 7.62;
    for (const l of [0, w - pier]) {
      brickFace(formwork, point(l), point(l + pier), plinth, pale, 0, { scale: 1.32 });
      band(l, l + pier, 0, 0.32, 0.11, cornice);
    }
    // An uninterrupted concrete beam rests on the two end piers.
    // Step the formed panels up towards the tower, leaving the upper
    // coping and the two lower shoulders visible from the avenue.
    band(0, w, plinth, plinth + 0.24, 0.32, darkBronze);
    const high = lobby + 1.46;
    for (const [a, b, h] of [[0, 3.14, lobby], [3.14, w - 3.14, high], [w - 3.14, w, lobby]]) {
      const depth = h === high ? 0.46 : 0.12;
      band(a, b, plinth + 0.24, sill, depth, cornice);
      brickFace(formwork, point(a, depth), point(b, depth), sill, pale, plinth + 0.24, { scale: 1.32 });
      band(a, b, sill, h, depth + 0.12, lintel, -0.52);
      brickFace(formwork, point(a, depth + 0.12), point(b, depth + 0.12), h, pale, sill, { scale: 1.32 });
      const count = Math.round((b - a) / 2.9);
      for (let j = 1; j < count; j++) {
        const t = a + (b - a) * j / count;
        band(t - 0.024, t + 0.024, sill, h, depth + 0.15, cornice, depth);
      }
      band(a, b, sill, sill + 0.14, depth + 0.21, lintel);
      band(a, b, h, h + 0.16, depth + 0.23, slate, -0.61);
    }
    // Return a dark folded hood into the soffit over the doors.
    const hood = (a, b, d, back) => [inset(a, -d), inset(b, -d), inset(b, -back), inset(a, -back)];
    band(pier, w - pier, plinth - 0.09, plinth, 0.19, bronze, -2.05);
    mass.loft(hood(-4.26, 4.26, 2.12, 0), hood(-4.26, 4.26, 0.56, 0),
      3.51, 5.29, FRONTAGE.tires, { cap: true, soffit: true });
    mass.loft(hood(-1.42, 1.42, 2.15, 2.09), hood(-1.42, 1.42, 0.59, 0.53),
      3.51, 5.29, silver, { cap: true });
    band(w / 2 - 4.26, w / 2 + 4.26, 3.38, 3.51, 2.15, slate);
  }

  // Set the doors in the recess and keep the hood anchored to the
  // outer wall. Carry the meeting rail through the transom and rooflight.
  function terraceEntry({ point, band }, x, inset) {
    const strip = (l, r, y, top, d, tone, back) => band(x + l, x + r, y, top, d, tone, back);
    const half = inset.w / 2;
    inset.band(0, inset.w, 0, plinth, 0.06, darkBronze);
    inset.band(0, inset.w, 0, 0.028, 0.9, silver);
    for (const l of [0, half]) {
      const a = inset.point(l + 0.064), b = inset.point(l + half - 0.064);
      panes.panel(a, b, 0.22, 2.48, FRONTAGE.lancet, 0.09, shop);
      panes.panel(a, b, 2.61, plinth - 0.09, FRONTAGE.lancet, 0.09, silver);
      const handle = half + (l ? 0.15 : -0.15);
      for (const y of [0.91, 1.45]) inset.band(handle - 0.024, handle + 0.024, y, y + 0.04, 0.2, silver);
      inset.band(handle - 0.022, handle + 0.022, 0.84, 1.56, 0.23, silver, 0.19);
    }

    // Two standing-seam cheeks flank a glazed centre. The rafters
    // bridge from a folded drip edge to the flashing against the wall.
    const slope = (l, r, front, back, tone, batch = mass) => {
      const section = d => [point(x + l, d + front), point(x + r, d + front),
        point(x + r, d + back), point(x + l, d + back)];
      batch.loft(section(2.72), section(0.14), 3.36, 5.03, tone, { cap: true, soffit: true });
    };
    slope(-1.26, 1.26, 0, -0.042, silver, panes);
    for (const t of [-1.26, 0, 1.26]) slope(t - 0.04, t + 0.04, 0.066, -0.115, slate);
    for (const t of [1 / 3, 2 / 3]) {
      const y = 3.36 + 1.67 * t, d = 2.72 - 2.58 * t;
      strip(-1.26, 1.26, y - 0.028, y + 0.028, d + 0.06, slate, d - 0.11);
    }
    strip(-3.94, 3.94, 5.03, 5.12, 0.23, slate);
    strip(-3.94, 3.94, 3.24, 3.36, 2.788, slate, 2.58);
    strip(-3.93, 3.93, 3.31, 3.345, 2.8, silver, 2.78);
    for (const s of [-1, 1]) {
      const l = s < 0 ? -3.94 : 1.26, r = l + 2.68;
      const cheek = d => [point(x + l, d), point(x + r, d), point(x + r), point(x + l)];
      mass.loft(cheek(2.72), cheek(0.14), 3.36, 5.03, FRONTAGE.tires, { cap: true });
      strip(l, r, 3.24, 3.36, 2.58, slate);
      for (let j = 1; j < 4; j++) {
        const t = l + j * 0.67;
        slope(t - 0.016, t + 0.016, 0.045, -0.01, slate);
      }
      // Set the two lights in the outer soffit tray, clear of the jamb.
      for (const d of [0.73, 1.99]) {
        for (let j = 0; j < 2; j++) {
          const t = l + 1.28 * j;
          strip(t + 0.074, t + 1.326, 3.218, 3.24, d + 0.612, precast, d - 0.612);
        }
        const disc = radius => Array.from({ length: 12 }, (_, j) => {
          const a = j * Math.PI / 6;
          return point(x + s * 3.24 + radius * Math.cos(a), d - radius * Math.sin(a));
        });
        mass.loft(disc(0.136), disc(0.157), 3.19, 3.218, darkBronze, { soffit: true });
        mass.loft(disc(0.105), disc(0.105), 3.18, 3.19, lintel, { soffit: true });
      }
    }
  }

  around(mass, ring, (f, i) => {
    const { band, point, w } = f;
    if (i === 9 || i === 10) return;
    if (i === 14) return avenueFront(f);
    if (i === 5) return boulevardFront(f);
    if (i === 13) {
      ribbon(f, w / 2, 5.6);
      band(0, w, 0, 0.32, 0.11, cornice);
      band(0, w, 3.58, sill, 0.34, lintel);
      brickFace(formwork, point(0, 0.34), point(w, 0.34), sill, pale, 3.58, { scale: 1.32 });
      upperWing(f, 1.65, w - endBay, 4, false);
      return;
    }
    if (i === 0 || i === 1 || i === 6) {
      const width = i < 2 ? 4.36 : 6.6;
      glass(f, Math.round(w / 1.8), width);
      if (i < 2) arrival(f, width);
      else entry(f, w / 2, width);
    } else if (i === 2 || i === 15) {
      // Carry the two-storey glazing out to the canopy ends. Step
      // the solid wings forward, framing the recessed arrival hall.
      const east = i === 2;
      const a = east ? 4.84 : 0, b = east ? w : w - 4.84;
      glass(wall(mass, point(east ? 0 : b), point(east ? a : w)), 3);
      const wing = wall(mass, point(a, 0.48), point(b, 0.48));
      band(a, b, 3.42, lobby, 0.47, cornice);
      ribbon(wall(mass, point(a), point(b)), (b - a) / 2, 5.6);
      // The two solid wings frame the glazed entrance. Set the upper
      // wall back behind a continuous projecting brick belt, returning
      // the parapet into the ends of the taller glass block.
      veneer(wing.point(0), wing.point(wing.w), 3.58, 5.53);
      wing.band(0, wing.w, 5.53, 5.7, 0.1, lintel);
      const breaks = east ? [0, 3.4, wing.w - 4.6, wing.w] : [0, 4.6, wing.w - 3.4, wing.w];
      for (let j = 0; j < 3; j++) {
        const l = breaks[j], r = breaks[j + 1];
        const inner = east ? j === 0 : j === 2;
        const height = lobby + (inner ? 0.32 : j === 1 ? 0.72 : 1.06);
        const out = j === 1 ? 0.06 : 0.43;
        wing.band(l, r, 5.7, height, out, lintel, -0.74);
        veneer(wing.point(l, out), wing.point(r, out), 5.7, height, l);
        wing.band(l, r, height, height + 0.14, out + 0.1, slate, -0.87);
      }
      return;
    } else if (i === 8 || i === 11) {
      // The ballroom has two solid end pavilions. Wrap the pale
      // cladding up over the roof and return it beside the glass.
      const eastEnd = i === 8, split = w * (eastEnd ? 0.39 : 0.61);
      const low = outerParapet;
      for (const [a, b, h] of [[0, split, eastEnd ? low : crown], [split, w, eastEnd ? crown : low]]) {
        // The high section returns into the gallery. Carry the cap
        // along the exposed end without covering the membrane deck.
        const reach = h === crown ? 6.12 : 4.25;
        band(a, b, lobby, h, 0, lintel, -reach);
        band(a, b, h, h + 0.17, 0.31, slate, -0.41);
        const edge = eastEnd ? a : b - 0.18;
        band(edge, edge + 0.18, h, h + 0.17, -0.41, slate, -reach);
        veneer(point(a), point(b), plinth, 5.32, a);
        // The upper panels stand proud of the lower wall, casting
        // a continuous reveal above the canopies.
        band(a, b, 5.32, 5.55, 0.11, cornice);
        band(a, b, 5.55, h, 0.19, lintel);
        veneer(point(a, 0.19), point(b, 0.19), 5.55, h, a);
        band(a, b, h - 0.3, h, 0.25, lintel);
        band(a, b, 5.55, 5.72, 0.25, lintel);
        const n = Math.ceil((b - a) / 2.9);
        for (let k = 1; k < n; k++) {
          const t = a + k * (b - a) / n;
          f.panel(t, t + 0.025, 5.72, h - 0.3, cornice, 0.224);
        }
      }
      return;
    } else if (i === 12) {
      // Return the stepped ballroom parapet along the parking court.
      // The deeper end projects over the ribbon, clear of the door hood.
      entry(f, w - 6.21, 4.44);
      veneer(point(0), point(w), plinth, 5.55);
      band(0, w, 5.32, 5.55, 0.11, cornice);
      for (const [a, b, h, out] of [[0, 4.25, outerParapet, 0.19], [4.25, w - 9, lobby + 0.82, 0.52],
        [w - 9, w, lobby + 0.22, 0.19]]) {
        band(a, b, 5.55, h, out, lintel, -0.58);
        veneer(point(a, out), point(b, out), 5.55, h, a);
        band(a, b, 5.55, 5.72, out + 0.06, lintel);
        band(a, b, h, h + 0.17, out + 0.12, slate, -0.61);
      }
      return;
    } else if (i === 7) {
      veneer(point(0), point(w), plinth, lobby);
      band(0, w, 5.53, 5.72, 0.23, lintel);
      entry(f, 6.21, 4.44);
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
  const bays = 16;
  const rim = Array.from({ length: bays + 1 }, (_, i) => {
    const a = 1.04 - (bays - i) * 0.128;
    return [-48.39 + 9.64 * Math.sin(a), -290.82 + 9.64 * Math.cos(a)];
  });
  // Run the back edge into the glazing at the deepest point of the lobby.
  const back = ring[0][1] + 0.12;
  const canopy = [[-39, back], [-59, back], ...rim];
  mass.block(canopy, { base: 4.28, top: 5.14, tone: bronze, roof: roofs[1], soffit: true });
  roofSheets(decks, canopy, 5.16, 0, 0.78);
  around(mass, canopy, ({ w, band }) => {
    band(-0.04, w + 0.04, 4.43, 4.98, 0.11, cornice);
    band(-0.05, w + 0.05, 4.98, 5.22, 0.28, lintel, -0.24);
  });

  // Fan the soffit panels from the curved fascia to the straight ledger.
  // Leave a narrow bronze reveal between trays and set the downlights
  // into alternate bays, clear of the seams.
  const seam = (i, v) => mix(rim[i], mix(canopy[1], canopy[0], i / bays), v);
  for (let i = 0; i < bays; i++) {
    const at = (u, v) => mix(seam(i, v), seam(i + 1, v), u);
    for (let row = 0; row < 5; row++) {
      const a = row / 5 + 0.003, b = (row + 1) / 5 - 0.003;
      const tray = [at(0.02, a), at(0.98, a), at(0.98, b), at(0.02, b)];
      mass.loft(tray, tray, 4.25, 4.28, precast, { soffit: true });
      if (i % 2 !== row % 2 || row === 4) continue;
      const [x, z] = at(0.5, (a + b) / 2);
      const disc = r => Array.from({ length: 12 }, (_, j) =>
        [x + r * Math.cos(j * Math.PI / 6), z + r * Math.sin(j * Math.PI / 6)]);
      mass.loft(disc(0.135), disc(0.15), 4.23, 4.25, darkBronze, { soffit: true });
      mass.loft(disc(0.105), disc(0.105), 4.22, 4.23, lintel, { soffit: true });
    }
  }

  // The room wings sit just behind the folded face of the concrete
  // core. Measure every setback normal to the same pair of facades.
  const at = (x, back) => [-35.6 + 0.97 * x - 0.243 * back, -238 - 0.243 * x - 0.97 * back];
  const rake = 0.466, scale = Math.hypot(1, rake);
  const vee = (x, d) => at(x, d + rake * Math.abs(x));
  const plate = (left, right, front, rear) => {
    const inset = (rear - front) * rake / (1 + rake ** 2);
    return [vee(inset - left, rear), vee(0, rear), vee(right - inset, rear),
      vee(right, front), vee(0, front), vee(-left, front)];
  };
  // The low glazed belt reaches the ends of the podium. Set the room
  // floors back on all four faces, leaving a deeper ledge on the east.
  const shaft = 9.84, rooms = 8;
  const nose = 8.9, beltFront = 10.14, wingFront = 12.92, plantFront = 15.78;
  const ridge = eaves + 3.24;
  const wings = plate(33.12, 34.78, wingFront, 32.54);
  const skirt = plate(34.82, 37.08, beltFront, 34.32);
  const well = eaves - 1.24;
  // Cut the two membrane decks on the valley. Each half has seams
  // parallel to its own eaves and a continuous folded coping.
  function wingRoof(loop, y, light) {
    for (const half of [[0, 1, 4, 5], [1, 2, 3, 4]]) {
      roofSheets(decks, half.map(i => loop[i]), y + 0.024, 2, light);
    }
  }

  // From the terminal the end of the slab is a pale blind wall between
  // the two bronze corners. Carry the concrete past the parapet and
  // turn a narrow shadow joint back against each glazed elevation.
  function endWall({ point, band, w }, base, cap) {
    const left = 0.26, right = w - left;
    band(left, right, base, cap + 0.28, 0.18, cornice, -0.39);
    const pitch = (right - left) / 4;
    for (let j = 0; j < 4; j++) {
      const a = left + j * pitch + 0.021, b = a + pitch - 0.042;
      band(a, b, base + 0.13, cap + 0.17, 0.23, lintel, 0.18);
      brickFace(formwork, point(a, 0.23), point(b, 0.23), cap + 0.17, pale, base + 0.13,
        { scale: 1.26, offset: a, rise: base });
    }
    for (const u of [0, right]) {
      band(u, u + left, base, cap + 0.23, 0.24, darkBronze, -0.34);
      band(u + 0.07, u + 0.19, base, cap + 0.23, 0.32, bronze, 0.24);
    }
    band(0, w, base, base + 0.13, 0.26, bronze);
    band(0, w, cap + 0.25, cap + 0.36, 0.31, lintel, -0.46);
  }

  // A full-height pair of bronze channels frames each three-light
  // stack. The outside lights continue past the slab edge. Only the
  // central glass stops at the inset black vent above the apron.
  const aprons = new THREE.Color(lintel).lerp(champagne, 0.56);
  const glow = new THREE.Color(lintel).lerp(new THREE.Color(silver), 0.32);
  const glazing = hotelGlass.map(tone => new THREE.Color(tone).lerp(glow, 0.51));
  function curtain(loop, base, cap, floors) {
    const h = (cap - base) / floors, belt = floors === 1, apron = 0.56;
    const deck = belt ? cap : well;
    mass.block(loop, { base, top: deck, tone: darkBronze, roof: roofs[0], soffit: true });
    wingRoof(loop, deck, 0.92);
    around(mass, loop, (f, i) => {
      if (!belt && (i === 2 || i === 5)) return endWall(f, base, cap);
      const { w, point, panel, band } = f;
      const cut = shaft * scale;
      const l = i === 4 ? cut : 0, r = i === 3 ? w - cut : w;
      // Return the roof upstand all the way to the concrete core.
      if (!belt) band(l - 0.08, r + 0.08, deck, cap, 0, slate, -0.32);
      const bays = i === 3 || i === 4 ? (belt ? 9 : 8) : Math.round((r - l) / 3.28);
      // Tie the reflected colour to the plane of each wing. The
      // shadow beneath the room stack runs continuously round the belt.
      const shade = glazing[i % glazing.length];
      const skyTint = shade.clone().lerp(glow, 0.66);
      if (belt) {
        band(l, r, cap - 0.48, cap - 0.18, 0.18, aprons);
        band(l, r, cap - 0.18, cap, 0.36, bronze);
      }
      const pitch = (r - l) / bays, pane = pitch / 3;
      for (let j = 0; j < bays; j++) {
        const x = l + j * pitch;
        if (belt) {
          // Three separate lights per bay on the projecting storey.
          // A transom separates the narrower opening lights from the
          // deep upper panes. Carry both bands around the outer ends.
          const rail = base + 2.64;
          for (let k = 0; k < 3; k++) {
            const a = x + k * pane, b = a + pane;
            const reflection = glazing[(i + j + k) % glazing.length];
            panes.panel(point(a), point(b), base + 0.84, rail, shade, 0.08, glow);
            panes.panel(point(a), point(b), rail + 0.14, cap - 0.93, reflection, 0.09, skyTint);
          }
          panel(x, x + pitch, rail, rail + 0.14, darkBronze, 0.14);
          panel(x, x + pitch, base + 0.14, base + 0.76, aprons, 0.09, glow);
          panel(x, x + pitch, cap - 0.93, cap - 0.48, aprons, 0.09);
          band(x + pane, x + 2 * pane, rail + 0.14, rail + 0.71, 0.16, FRONTAGE.tires);
        } else {
          const left = x + pane, right = left + pane;
          const tint = glazing[(j + i) % glazing.length];
          for (let k = 0; k < floors; k++) {
            const y = base + k * h, head = y + h - 0.056;
            const sill = y + apron, vent = sill + 0.44;
            panes.panel(point(left), point(right), vent, head, tint, 0.074, skyTint);
            panel(left, right, y + 0.04, sill, aprons, 0.082);
            // The outer lights reflect the same street as the centre
            // sash. Keep a solid warm apron where the slab passes behind.
            for (const a of [x, right]) {
              panes.panel(point(a), point(a + pane), sill, head, shade, 0.11, skyTint);
              panel(a, a + pane, y + 0.04, sill, aprons, 0.11, glow);
            }
            panel(left, right, sill, vent, FRONTAGE.tires, 0.036);
            band(left, right, vent - 0.064, vent, 0.19, darkBronze);
            panel(x, x + pitch, head - 0.04, head, darkBronze, 0.132);
          }
        }
        for (const t of [x + pane, x + 2 * pane]) band(t - 0.043, t + 0.043, base, cap, 0.22, darkBronze);
      }
      for (let j = 0; j <= bays; j++) {
        const x = l + j * pitch;
        band(x - 0.094, x + 0.094, base, cap, 0.24, darkBronze);
        for (const d of [-0.068, 0.068]) band(x + d - 0.026, x + d + 0.026, base, cap, 0.41, bronze, 0.24);
      }
      for (let k = 0; k < floors; k++) {
        const y = base + k * h;
        panel(l, r, y, y + 0.064, darkBronze, 0.135);
        const sill = y + (belt ? 0.84 : apron);
        panel(l, r, sill - 0.08, sill, darkBronze, 0.12);
      }
      band(l, r, base, base + 0.16, 0.29, darkBronze);
      band(l, r, cap - 0.12, cap + 0.14, 0.31, belt ? lintel : darkBronze, -0.29);
      band(l - 0.04, r + 0.04, cap + 0.14, cap + 0.23, 0.38, bronze, -0.33);
    });
  }
  curtain(skirt, lobby, shoulder, 1);
  curtain(wings, shoulder, eaves, rooms);

  // The broad pale prow has a sharper fold than the room wings.
  // Bring its apex forward over the bowed gallery. The two returns
  // meet the lower glazing before continuing up past the roof wells.
  const core = [at(-shaft, 25.4), at(shaft, 25.4), vee(shaft, nose),
    at(0, 3.46), vee(-shaft, nose)];
  mass.block(core, { base: lobby, top, tone: lintel, roof: roofs[0] });
  roofSheets(decks, core, top + 0.024, 0);
  // Run the courses level across the fold. The two returns disappear
  // into the glass at different depths above and below the setback.
  let course = 0;
  around(mass, core, ({ w, band, point }, i) => {
    if (i === 0) {
      veneer(point(0), point(w), eaves, top);
    } else if (i === 2 || i === 3) {
      veneer(point(0), point(w), crown, top, course);
      course += w;
    } else {
      for (const [base, high, span] of [
        [crown, shoulder, beltFront - nose], [shoulder, eaves, wingFront - nose],
        [eaves, ridge, plantFront - nose], [ridge, top, w],
      ]) {
        const start = i === 1 ? w - span : 0;
        veneer(point(start), point(start + span), base, high, start);
      }
    }
    band(-0.04, w + 0.04, top - 0.42, top - 0.21, 0.09, cornice);
    band(-0.07, w + 0.07, top - 0.21, top + 0.12, 0.24, lintel, -0.25);
  });

  // Keep the skyline low over the shaft. A shallow louvred housing
  // sits back from the prow on the broad, square part of the roof.
  const housing = (d) => [at(-7.2 - d, 23.16 + d), at(4.24 + d, 23.16 + d),
    at(4.24 + d, 17.82 - d), at(-7.2 - d, 17.82 - d)];
  mass.block(housing(0.22), { base: top, top: top + 0.18, tone: slate, roof: slate });
  mass.block(housing(0), { base: top + 0.18, top: top + 0.83, tone: recess });
  around(mass, housing(0), ({ w, band, panel }) => {
    const count = Math.round(w / 2.8);
    for (let i = 0; i <= count; i++) {
      const x = w * i / count;
      band(x - 0.06, x + 0.06, top + 0.18, top + 0.83, 0.085, silver);
    }
    for (const h of [0.32, 0.54, 0.76]) panel(0, w, top + h - 0.07, top + h, roofs[1], 0.05);
  });
  mass.block(housing(0.14), { base: top + 0.83, top: top + 0.96, tone: silver, roof: roofs[0] });

  // Fold the lower mechanical gallery around the three rear
  // faces of the shaft. The two shoulders seen from Scope stay solid,
  // with the louvres turned towards the loop and the open roof wells.
  const plant = plate(21.24, 22.32, plantFront, 29.84);
  const hood = [...plant.slice(0, 4), vee(shaft, plantFront), core[1], core[0], vee(-shaft, plantFront), plant[5]];
  mass.block(hood, { base: well, top: ridge, tone: lintel, roof: roofs[1] });
  roofSheets(decks, hood, ridge + 0.024, 3, 0.82);
  around(mass, hood, ({ w, point, band, panel }, i) => {
    if (i >= 4 && i <= 6) return;
    veneer(point(0), point(w), well, ridge);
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
    // Sink the fan banks into the open wells. Only the rims rise to
    // the line of the bronze parapet, below the concrete end caps.
    const i = side < 0 ? 5 : 2;
    const { point, length } = edgeFrame(wings[i], wings[(i + 1) % wings.length]);
    const box = (a, b, d, back) => [point(a, -d), point(b, -d), point(b, -back), point(a, -back)];
    const bank = box(3.4, length - 3.4, 3.1, 8.4);
    mass.block(bank, { base: well, top: well + 0.38, tone: slate });
    const pitch = (length - 7.2) / 3;
    for (let j = 0; j < 3; j++) {
      const t = 3.6 + j * pitch;
      const unit = box(t + 0.14, t + pitch - 0.14, 3.44, 7.82);
      mass.block(unit, { base: well + 0.38, top: well + 1.04, tone: roofs[0], roof: slate });
      for (const setback of [4.57, 6.69]) {
        const [x, z] = point(t + pitch / 2, -setback);
        const ring = r => Array.from({ length: 12 }, (_, k) =>
          [x + r * Math.cos(k * Math.PI / 6), z + r * Math.sin(k * Math.PI / 6)]);
        mass.block(ring(0.9), { base: well + 1.04, top: eaves, tone: roofs[1], roof: silver, edges: false });
        mass.block(ring(0.76), { base: eaves, top: eaves + 0.024, tone: recess, roof: recess, edges: false });
      }
    }
  }
}

/** Flat paving keeps the entire hotel court and residential paths open. */
export function brambletonGround(plan, { grass, walks, downtown, trees }, shadows) {
  grass.shape([[-51, -227], [-19, -237], [4, -191], [-49, -178]]);
  // A continuous lawn from the loop road to the north sidewalk.
  // Terminate the paths on the walk, short of its roadside paver strip.
  grass.shape([[89, -175], [62, -235], [123, -277], [142, -266], [160, -264],
    [357, -316], [395, -323], [416, -262], [343, -239], [99, -173]]);
  // Stagger shade trees between the parallel court walks. The three
  // eastern courts have a through path down the centre instead.
  const rows = avenueRows.map(id => plan.buildings.find(b => b.id === id).ring);
  for (let i = 1; i < rows.length - 3; i++) {
    const a = edgeFrame(rows[i - 1][0], rows[i - 1][3]);
    const b = edgeFrame(rows[i][1], rows[i][2]);
    const sites = i % 2 ? [10, 28, 44] : [13, 34];
    sites.forEach((t, j) => trees.push({
      id: -77000 - i * 10 - j, at: mix(a.point(t), b.point(t), 0.5),
      size: j === 1 ? 1.27 : 1.18, spreading: true, clearance: 4.1,
    }));
  }
  const northWalk = plan.paths.find(p => p.id === 1018874678).pts.filter(([x]) => x > 98 && x < 425);
  for (const b of plan.buildings) {
    const courtRow = courtRows.has(b.id);
    const bend = bendRows.has(b.id), scoredCourt = bend || b.id === 407247124;
    const boulevardRow = boulevardRows.has(b.id);
    if (!courtRow && !boulevardRow && !terraceRows.has(b.id)) continue;
    const { walls, stairEnds, direction, setback } = rowLayout(b);
    for (let i = 0; i < walls.length; i++) {
      const a = walls[i], c = walls[(i + 1) % walls.length];
      const { length: w, point } = edgeFrame(a, c);
      const yaw = Math.atan2(a[1] - c[1], c[0] - a[0]);
      if (w < 20) {
        // The last gable on Lincoln is only two metres from the map
        // limit. Turn its footway tightly along the recessed entry.
        const tight = b.id === 407247063 && i === 3;
        const [depth, verge, turn] = tight ? [0.92, 1.42, 1.08] : [2.18, 4, 2.42];
        grass.shape([point(0), point(w), point(w, verge), point(0, verge)]);
        // Carry both long walks round the end landing, set back from
        // the trees in the verge and the through walk on Brambleton.
        if (stairEnds.includes(i)) {
          // Pass the foot of the stair, then turn into both courts.
          // Keep the front path on its original line across the lawn.
          const path = [point(-4.6, setback), point(-turn, depth + setback),
            point(w + turn, depth + setback), point(w + 4.6, setback)];
          const foot = direction === 1 ? -0.46 : w + 0.46;
          const [x, z] = point(w / 2 - direction * (w / 4 - 0.46), 0.63);
          shadows.pad(x, STREET, z, w / 2 + 0.46, 1.25, yaw, 0.83, 0.62);
          shadows.pad((a[0] + c[0]) / 2, STREET, (a[1] + c[1]) / 2, w, 0.2, yaw, 1.12);
          const mid = w / 2;
          for (const side of [-1, 1]) {
            const [u, v] = point(mid + side * 0.92, 0.58);
            shadows.pad(u, STREET, v, 0.38, 1.34, yaw, 0.85);
          }
          walks.ribbon([point(mid, -0.43), point(mid, depth + setback)], 1.55, false);
          panels(downtown, [point(mid, 1.23), point(mid, depth + setback - 0.675)], 1.55);
          walks.ribbon(path, 1.35);
          panels(downtown, path, 1.35);
          walks.ribbon([point(foot, 0), point(foot, depth + setback)], 1.56, false);
          if (bend) panels(downtown, [point(foot, 0), point(foot, depth + setback - 0.675)], 1.56);
          continue;
        }
        const path = [point(-4.6), point(-turn, depth), point(w + turn, depth), point(w + 4.6)];
        walks.ribbon(path, 1.35);
        if (scoredCourt) {
          panels(downtown, path, 1.35);
          const mid = w / 2, [x, z] = point(mid, -0.37);
          panels(downtown, [point(mid, -1.13), point(mid, depth - 0.675)], 1.95);
          shadows.pad(x, STREET, z, 2.86, 1.52, yaw, 0.86, 0.53);
        }
        walks.ribbon([point(w / 2, -1.13), point(w / 2, depth)], 1.95, false);
        continue;
      }
      grass.shape([point(0), point(w), point(w, 5), point(0, 5)]);
      // Keep the avenue junctions fixed even when the facade steps
      // back. Only the door branches move with the new wall.
      const walk = edgeFrame(b.ring[i], b.ring[(i + 1) % walls.length]);
      const ends = [walk.point(0, 4.6), walk.point(walk.length, 4.6)];
      walks.ribbon(ends, 1.35);
      if (!courtRow || scoredCourt) panels(downtown, ends, 1.35);
      const pairs = rowDoors(w), offset = w / pairs.length * 0.18;
      for (const x of pairs) {
        for (const t of [x - offset, x + offset]) {
          if (scoredCourt) {
            const [u, v] = point(t, 0.16);
            shadows.pad(u, STREET, v, 1.62, 0.68, yaw, 0.78, 0.42);
          }
          walks.ribbon([point(t), point(t, 4.6)], 1.35, false);
          walks.shape([point(t - 1.12), point(t + 1.12), point(t + 1.12, 1.52), point(t - 1.12, 1.52)]);
        }
      }
      if (courtRow || boulevardRow) continue;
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
    if (b.id === 407402442) hotel(this.mass, b, shops.formwork, streetBrick, panes, decks);
    else if (b.id === 407246844) youngSchool(this.mass, this.brickwork, panes, decks, b);
    else if (b.id === 407246854) communityCenter(this.mass, streetBrick, panes, decks, b);
    else if (b.id === 407402449) busTerminal(shops, b.ring, panes, decks);
    else if (b.id === 407403104) pilotPlace(this.mass, this.brickwork, this.limestone, panes, decks, b);
    else if (b.id === 407402895) pilotAnnex(this.mass, this.brickwork, this.limestone, panes, decks, b);
    else if (b.id === 407247220) queenStreet(this.mass, streetBrick, this.shingles, b.ring, panes, decks);
    else if (b.ring.length === 4 && (terraceRows.has(b.id) || courtRows.has(b.id) ||
      schoolRows.has(b.id) || boulevardRows.has(b.id))) youngTerrace(this.mass, shops.brick, this.shingles, b);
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
