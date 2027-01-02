import { Color } from 'three';
import { roofSheets } from './parts.js';
import { tube } from './NauticusSteel.js';
import { drumBrick, courtShade, drumSill, entryPaving, pierLights, vergeGarden, windowCourt } from './RotundaBase.js';
import { STREET } from './Podium.js';
import { FRONTAGE } from '../materials.js';
import { brickFace, face } from './StreetFront.js';

const { tires, recess, slate, windows, officeGlass, sky, silver, cornice, masonry, roofs, bronze,
  paint } = FRONTAGE;

// The later exterior views show graphite floor bands and a softer
// grey on the round piers. Keep the cast texture under the blue finish.
const graphite = new Color(paint[6]).lerp(new Color(roofs[1]), 0.43);
const pierFinish = graphite.clone().lerp(new Color(silver), 0.46);
const soffit = graphite.clone().lerp(new Color(slate), 0.47);
// Compensate for the warm formwork grain beneath the blue coating.
const stucco = new Color(FRONTAGE.rotundaPanel).lerp(new Color(FRONTAGE.studioPaint[5]), 0.22).multiplyScalar(1.15);
// Blue reflected sky on the unshaded bows. Recessed panes under
// the terraces pick up much less sky than the glass over the street.
const blue = new Color(FRONTAGE.studioPaint[0]).lerp(new Color(FRONTAGE.studioPaint[1]), 0.18).multiplyScalar(1.64);
const brightSky = blue.clone().lerp(new Color(silver), 0.32);
const reflectedShade = new Color(slate);
const shadow = paint[6];
const slabLip = pierFinish.clone().lerp(new Color(silver), 0.62);

// A narrow track under each sliding light. Mirror the pull towards
// the divider so the two leaves slide away from one another.
function terraceDoor(mass, glass, f, left, right, sill, head, hand) {
  const { band, point, panel, rect } = f;
  const a = left + 0.046, b = right - 0.046;
  const foot = sill - 0.068;
  band(a, b, foot, head, 0.076, tires);
  glass.panel(point(a + 0.058), point(b - 0.058), foot + 0.144, head - 0.073,
    windows[2], 0.084, brightSky);
  for (const u of [a, b - 0.058]) {
    band(u, u + 0.058, foot, head, 0.173, graphite, 0.076);
    panel(u + 0.011, u + 0.047, foot + 0.144, head - 0.073, pierFinish, 0.175);
  }
  band(a, b, foot, foot + 0.144, 0.169, graphite, 0.076);
  band(a, b, head - 0.073, head, 0.169, graphite, 0.076);
  mass.loft(rect(left, right, 0.267, 0), rect(left, right, 0.235, 0),
    foot - 0.05, foot, pierFinish, { cap: true });
  band(left, right, foot, foot + 0.009, 0.211, tires, 0.187);
  panel(a + 0.02, b - 0.02, foot + 0.022, foot + 0.051, silver, 0.171);
  const latch = hand > 0 ? b - 0.03 : a + 0.03;
  const grip = point(latch - hand * 0.045, 0.254);
  const low = sill + 0.84, high = low + 0.31;
  for (const y of [low, high]) {
    tube(mass, point(latch, 0.17), y, grip, y, 0.016, graphite, 0.016, 6);
  }
  tube(mass, grip, low - 0.022, grip, high + 0.022, 0.017, silver);
}

// A projecting transom separates the tall storefront glass from the
// recessed lights under the eaves. Carry it around both terrace returns.
function terraceGlass(mass, glass, f, bottom, top, seed, kind, hand = 0) {
  const { length: w, point, panel, band, rect } = f;
  const side = kind === 'return', shaded = kind !== 'bow';
  const rail = top - 0.58, sill = bottom + 0.157;
  const cuts = side ? [0, w / 2, w] : [0, 0.29 * w, 0.71 * w, w];
  panel(0, w, bottom, top, tires, 0);
  for (let i = 1; i < cuts.length; i++) {
    const a = point(cuts[i - 1] + 0.053), b = point(cuts[i] - 0.053);
    const tint = officeGlass[(seed + i) % officeGlass.length];
    const low = shaded ? recess : blue;
    const high = shaded ? tint : i === 2 ? brightSky : sky;
    if (hand && i === 2) {
      terraceDoor(mass, glass, f, cuts[1], cuts[2], sill, rail - 0.052, hand);
    } else glass.panel(a, b, sill, rail - 0.052, low, 0.064, high);
    glass.panel(a, b, rail + 0.052, top - 0.11, high, 0.032, shaded ? slate : blue);
  }
  for (const u of cuts) {
    const r = u === 0 || u === w ? 0.058 : 0.042;
    band(u - r, u + r, bottom + 0.055, top - 0.064, 0.135, tires);
    panel(u - r + 0.009, u + r - 0.009, sill, rail - 0.052, slate, 0.139, recess);
  }
  band(0, w, rail - 0.052, rail + 0.052, 0.151, tires);
  band(0, w, top - 0.11, top, 0.163, recess);
  // Pitch the sill away from the glass and fold it over the deck panels.
  const fixed = hand ? [[0, cuts[1]], [cuts[2], w]] : [[0, w]];
  for (const [l, r] of fixed) {
    band(l, r, bottom + 0.038, sill - 0.042, 0.172, tires);
    mass.loft(rect(l, r, 0.172, 0), rect(l, r, 0.077, 0), sill - 0.042, sill, windows[2], { cap: true });
  }
}

// The slabs close the ends of each round pier. Smooth the exposed
// arc and shade both cheeks into the deep reveals behind the shaft.
function drumPier(mass, [x, z], bearing, foot, head) {
  const ring = Array.from({ length: 16 }, (_, k) => {
    const angle = k * Math.PI / 8;
    const u = Math.cos(bearing + angle), v = Math.sin(bearing + angle);
    const tone = soffit.clone().lerp(pierFinish, Math.max(0, Math.cos(angle)));
    return y => mass._corner(x + 0.309 * u, y, z + 0.309 * v, u, 0, v, tone);
  });
  for (const [k, a] of ring.entries()) {
    const b = ring[(k + 1) % ring.length];
    a(foot); b(head); b(foot);
    a(foot); a(head); b(head);
  }
}

// Below the terraces the opening lights sit proud of the narrow
// sidelights. Run a single rounded cap up the joint between the pair.
function drumWindows(mass, glass, { length: w, point, panel, band, rect }, bottom, top, seed, exposure) {
  const mid = w / 2, side = w * 0.197, halfPost = 0.105;
  const rail = bottom + 0.523, transom = top - 0.61;
  panel(0, w, bottom, top, tires, 0);
  for (const u of [side, w - side]) {
    band(u - 0.033, u + 0.033, bottom, top, 0.118, tires);
    band(u - 0.051, u + 0.051, rail, transom, 0.179, graphite, 0.105);
    panel(u - 0.024, u + 0.024, rail, transom, pierFinish, 0.184);
  }
  for (const y of [rail, transom]) {
    band(0, w, y - 0.046, y + 0.046, 0.111, tires);
    band(side, w - side, y - 0.068, y + 0.068, 0.174, graphite, 0.094);
    panel(side + 0.051, w - side - 0.051, y - 0.034, y + 0.034, pierFinish, 0.18, graphite);
  }
  const post = Array.from({ length: 7 }, (_, k) => {
    const a = k * Math.PI / 6;
    return point(mid - halfPost * Math.cos(a), 0.112 + 0.138 * Math.sin(a));
  });
  // The head and sill close both ends. Shade the shoulder into the
  // gasket at either edge without a second skin over the cap.
  for (const x of [mid - halfPost, mid + halfPost - 0.019]) {
    band(x, x + 0.019, bottom, top, 0.112, tires);
  }
  for (let j = 1; j < post.length; j++) {
    const t = Math.sin((j - 0.5) * Math.PI / 6);
    mass.panel(post[j - 1], post[j], bottom, top, graphite.clone().lerp(pierFinish, t * t), 0);
  }

  // The centre pair catches the blue sky above the street. Recessed
  // panes keep a darker reflection under the slab and at the corners.
  const skyShare = 0.24 + exposure * 0.76;
  for (const j of [0, 1]) {
    const tint = new Color(officeGlass[(seed + j) % officeGlass.length]).lerp(blue, skyShare);
    const low = new Color(tires).lerp(tint, 0.42 + 0.58 * exposure);
    const high = new Color(officeGlass[1]).lerp(brightSky, skyShare);
    const pane = (l, r, d, base, head) => {
      const a = point(j ? w - r : l), b = point(j ? w - l : r);
      glass.panel(a, b, bottom + 0.114, rail - 0.046, windows[2], 0.032, base);
      glass.panel(a, b, rail + 0.046, transom - 0.046, base, d, head);
      glass.panel(a, b, transom + 0.046, top - 0.104, head, 0.048, tint);
    };
    pane(0.063, side - 0.033, 0.028, low.clone().lerp(reflectedShade, 0.28), high.clone().lerp(reflectedShade, 0.2));
    pane(side + 0.033, mid - halfPost, 0.108, low, high);
  }

  // Fold the metal sill out over the slab. The narrow upstand sits
  // below the bottom lights, with the drip just inside the pier line.
  mass.loft(rect(0, w, 0.595, 0), rect(0, w, 0.12, 0),
    bottom + 0.076, bottom + 0.116, pierFinish, { cap: true });
}

// The dark end plates face the street. The undersides and deep returns
// share the warm cast finish of the recessed mezzanine heads.
const cast = masonry[0], bevel = masonry[2];
function beamEnd(mass, { rect, band }, l, r, front, back) {
  const trim = rect(l, r, front, back);
  mass.loft(rect(l + 0.031, r - 0.031, front - 0.046, back), trim,
    4.08, 4.139, bevel, { soffit: true });
  band(l, r, 4.139, 4.595, front, cast, back);
  band(l + 0.018, r - 0.018, 4.139, 4.595, front + 0.022, tires, front);
  band(l + 0.041, r - 0.041, 4.16, 4.571, front + 0.033, graphite, front + 0.022);
  band(l, r, 4.595, 4.62, front - 0.023, masonry[2], back);
  band(l + 0.032, r - 0.032, 4.061, 4.08, front - 0.049, masonry[2], front - 0.094);
}

// Shallow round metal caps sit just above the mortar, in pairs on
// the broad piers and singly between the paired mezzanine windows.
function pierCaps(mass, { point, length }, y, paired) {
  for (const offset of paired ? [-0.17, 0.17] : [0]) {
    const at = d => point(length / 2 + offset, d);
    tube(mass, at(0.009), y, at(0.044), y, 0.074, bronze);
    tube(mass, at(0.044), y, at(0.098), y, 0.069, silver, 0.038);
  }
}

// Set the swinging pair behind the fixed lights. Return the jambs
// to the pivots and keep a narrow shadow between the meeting stiles.
function lobbyDoors(mass, glass, { length, point, band, panel, rect }, run) {
  const mid = length / 2, leaf = length / 4;
  band(leaf, length - leaf, 0.13, 2.47, -0.096, tires, -0.47);
  band(leaf, length - leaf, 2.36, 2.47, 0.189, recess, -0.112);
  for (const side of [-1, 1]) {
    const jamb = mid + side * leaf;
    const pivot = jamb - side * 0.094, stile = mid + side * 0.055;
    const a = Math.min(pivot, stile), b = Math.max(pivot, stile);
    band(jamb - 0.053, jamb + 0.053, 0.15, 2.39, 0.163, tires, -0.112);
    panel(jamb - 0.014, jamb + 0.014, 0.15, 2.39, slate, 0.17);
    band(pivot - 0.034, pivot + 0.034, 0.158, 2.36, 0.055, recess, -0.096);
    band(stile - 0.047, stile + 0.047, 0.158, 2.36, 0.062, recess, -0.096);
    glass.panel(point(a), point(b), 0.32, 2.25, windows[2], -0.048, windows[1]);
    band(a, b, 2.25, 2.36, 0.046, slate, -0.096);
    band(a, b, 0.158, 0.32, 0.042, slate, -0.096);
    panel(a + 0.05, b - 0.05, 0.177, 0.278, silver, 0.049);
    for (const y of [0.31, 1.19, 2.12]) {
      const hinge = point(jamb - side * 0.057, 0.079);
      tube(mass, hinge, y, hinge, y + 0.132, 0.026, slate);
    }
    // Paired offset pulls with round mounting bosses on the stiles.
    const grip = point(mid + side * 0.176, 0.19);
    tube(mass, grip, 0.946, grip, 1.394, 0.021, silver);
    for (const sign of [-1, 1]) {
      const y = 1.17 + sign * 0.235;
      const foot = point(stile, 0.092);
      tube(mass, point(stile, 0.061), y, foot, y, 0.036, bronze);
      tube(mass, foot, y, grip, y - sign * 0.029, 0.017, silver);
    }
  }
  band(leaf, length - leaf, 0.13, 0.158, 0.31, silver, -0.11);
  for (const d of [0.135, 0.21]) band(leaf, length - leaf, 0.158, 0.163, d, slate, d - 0.024);

  // Follow the centre panels of entryPaving down from the saddle.
  // Ease the leading edge of the tray into the concrete and seat
  // each rib in the rubber at its own distance down the slope.
  const height = d => 0.131 * (run - d) / (run - 0.27);
  const sheet = (inset, front, back, lift, tone) => {
    const section = d => rect(leaf + inset, length - leaf - inset, d, back - 0.006);
    const lip = section(front);
    mass.loft(section(front + 0.012), lip, height(front), height(front) + lift, tone);
    mass.loft(lip, section(back), height(front) + lift, height(back) + lift, tone, { cap: true });
  };
  sheet(0.063, 1.52, 0.31, 0.008, silver);
  sheet(0.092, 1.49, 0.34, 0.013, tires);
  for (let i = 0; i < 14; i++) {
    const d = 0.39 + 0.081 * i, y = height(d);
    band(leaf + 0.107, length - leaf - 0.107, y + 0.009, y + 0.019, d + 0.027, slate, d);
  }
}

// Smaller versions of the half-round pier lanterns sit inside the
// boulevard returns. The curved guards stand clear of the diffuser.
function entryLantern(mass, { point, band, length }) {
  const u = length / 2;
  band(u - 0.11, u + 0.11, 1.763, 2.127, 0.054, tires);
  band(u - 0.096, u + 0.096, 1.779, 2.111, 0.077, graphite, 0.054);
  const lens = r => Array.from({ length: 11 }, (_, i) => {
    const a = i * Math.PI / 10;
    return point(u - r * Math.cos(a), 0.076 + r * Math.sin(a));
  });
  const diffuser = lens(0.092);
  mass.loft(diffuser, diffuser, 1.825, 2.065, FRONTAGE.lintel);
  const rim = lens(0.117), cap = lens(0.098);
  mass.loft(cap, rim, 1.79, 1.814, slate, { soffit: true });
  mass.loft(rim, rim, 1.814, 1.835, tires, { cap: true });
  mass.loft(rim, rim, 2.055, 2.076, tires, { soffit: true });
  mass.loft(rim, cap, 2.076, 2.1, slate, { cap: true });
  // Turn the guard ends onto the backplate, outside the diffuser.
  for (const s of [-1, 1]) {
    const x = u + s * 0.107;
    band(x - 0.01, x + 0.01, 1.932, 1.958, 0.083, tires, 0.048);
  }
  mass.block([...rim, ...lens(0.105).reverse()], {
    base: 1.932, top: 1.958, tone: tires, roof: slate, edges: false, soffit: true,
  });
}

// Step the upper panes back from the narrow strip over the door
// head. Keep the outside pair on the brick stools of entryPaving.
function boulevardEntry(mass, glass, f, doors, depth, run) {
  const { band, length: w } = f;
  const { length, point, rect } = doors;
  const mid = length / 2, leaf = length / 4;
  for (let i = 0; i < 4; i++) {
    const a = i * leaf, b = a + leaf;
    const fixed = i === 0 || i === 3;
    const left = point(a + (i === 2 ? 0.093 : 0.059)), right = point(b - (i === 1 ? 0.093 : 0.059));
    doors.panel(a, b, fixed ? 0.39 : 2.36, 4.08, tires, 0);
    if (fixed) {
      glass.panel(left, right, 0.476, 2.402, windows[2], 0.062, windows[1]);
      const sill = d => rect(a + 0.05, b - 0.05, d, 0.018);
      mass.loft(sill(0.19), sill(0.084), 0.418, 0.467, slate, { cap: true, soffit: true });
      doors.band(a + 0.05, b - 0.05, 0.398, 0.424, 0.19, tires, 0.155);
    }
    glass.panel(left, right, 2.519, 2.761, slate, 0.069, windows[0]);
    glass.panel(left, right, 2.83, 3.98, windows[2], 0.036, i ? officeGlass[(i + 2) % 4] : sky);
    if (i % 2) {
      doors.band(a - 0.045, a + 0.045, 2.39, 4.05, 0.114, tires);
      doors.band(a - 0.028, a + 0.028, 2.51, 4.01, 0.138, slate, 0.114);
    }
  }
  for (const u of [0, length]) doors.band(u - 0.065, u + 0.065, 0.05, 4.08, 0.14, tires);
  doors.band(0, length, 2.41, 2.51, 0.128, tires);
  doors.band(0, length, 2.77, 2.816, 0.157, recess);
  mass.loft(rect(0, length, 0.157, 0.024), rect(0, length, 0.07, 0.024),
    2.816, 2.838, slate, { cap: true });
  doors.band(mid - 0.093, mid + 0.093, 2.47, 4.08, 0.136, tires);
  doors.band(mid - 0.032, mid + 0.032, 2.47, 4.01, 0.173, graphite, 0.136);
  lobbyDoors(mass, glass, doors, run);

  // Paired beam ends bound the higher ceiling over the centre.
  band(0, w, 4.08, 4.62, depth + 0.03, bevel, -2.48);
  band(1.19, w - 1.19, 4.52, 4.62, 0.15, cast, depth);
  for (const a of [0.18, w - 1.19]) beamEnd(mass, f, a, a + 1.01, 0.135, depth + 0.032);
  // The raised centre soffit lines up with the two door leaves.
  doors.band(leaf, length - leaf, 4.01, 4.093, 0.165, tires);
  const tray = (0.11 - depth - 0.035) / 2;
  for (const a of [leaf, mid]) {
    const l = a + 0.014, r = a + leaf - 0.014;
    const centre = a + leaf / 2;
    for (const d of [0.035, 0.035 + tray]) doors.band(l, r, 4.479, 4.52, d + tray - 0.011, cornice, d + 0.011);
    const lamp = 0.035 + tray / 2;
    doors.band(centre - 0.285, centre + 0.285, 4.451, 4.479, lamp + 0.083, slate, lamp - 0.083);
    doors.band(centre - 0.258, centre + 0.258, 4.445, 4.451, lamp + 0.055, FRONTAGE.lintel, lamp - 0.055);
  }
  for (const wall of [
    face(mass, f.point(0.18, 0), f.point(0.18, depth)),
    face(mass, f.point(w - 0.18, depth), f.point(w - 0.18, 0)),
  ]) {
    entryLantern(mass, wall);
  }
  entranceBlade(mass, f);
}

// Fold the dark blade back into the brick piers. Lay out the metal
// trays from the same chords as the curved front so the seams meet.
function entranceBlade(mass, { point, length: w, band }) {
  const bow = (j, d) => {
    const u = j / 8 - 1;
    return point(w / 2 + u * (w / 2 + 0.46), 0.21 + 0.58 * (1 - u * u) + d);
  };
  const arc = d => Array.from({ length: 17 }, (_, j) => bow(j, d));
  const back = (j, d = -0.24) => point(-0.46 + (w + 0.92) * j / 16, d);
  const shell = (ring, base, top, tone) =>
    mass.block(ring, { base, top, tone, soffit: true, edges: false });
  shell([...arc(-0.056), back(16), back(0)], 3.028, 3.343, tires);
  band(-0.46, w + 0.46, 3.343, 3.387, -0.212, slate, -0.24);
  // Eight separate soffit panels within the hem, with a dark gap
  // between panels. Set the two recessed lights on the wider trays.
  for (let i = 0; i < 16; i += 2) {
    const l = i + 0.021, r = i + 2 - 0.021;
    // Pitch each pair of chords back to a continuous trough. Tuck
    // the high edge under the hem, directly over the soffit joints.
    for (const [a, b] of [[l, i + 1], [i + 1, r]]) {
      const front = [bow(a, -0.148), bow(b, -0.148)];
      mass.loft([...front, back(b, -0.132), back(a, -0.132)],
        [...front, bow(b, -0.166), bow(a, -0.166)], 3.343, 3.378, graphite, { cap: true });
    }
    shell([bow(l, -0.13), bow(i + 1, -0.13), bow(r, -0.13), back(r), back(l)],
      3.008, 3.028, slate);
    if (i === 4 || i === 10) {
      const u = w / 2 + (i - 7) * (w + 0.92) / 16;
      band(u - 0.147, u + 0.147, 2.982, 3.008, 0.367, tires, 0.073);
      band(u - 0.113, u + 0.113, 2.977, 2.982, 0.333, silver, 0.107);
      band(u - 0.088, u + 0.088, 2.971, 2.977, 0.308, FRONTAGE.lintel, 0.132);
    }
  }
  for (const [base, top, lip, tone] of [
    [2.99, 3.034, 0.015, tires], [3.034, 3.066, -0.022, recess],
    [3.066, 3.326, 0, slate], [3.326, 3.355, -0.022, recess], [3.355, 3.39, 0.015, tires],
  ]) shell([...arc(lip), ...arc(-0.156).reverse()], base, top, tone);
}

// The third points of the court ramp nearly coincide with the jambs.
// Return the brick into both openings without crossing either leaf.
function courtDoors(mass, bricks, glass, { length, point, band, rect }) {
  const glazed = length - 1.19;
  const wall = (l, r, base, high) => {
    band(l, r, base, high, 0.01, drumBrick, -0.9);
    brickFace(bricks, point(l, 0.01), point(r, 0.01), high, drumBrick, base, { offset: l, rise: base });
  };
  wall(0, 0.06, 0.13, 2.44);
  wall(1.18, glazed, 0.13, 2.44);
  wall(glazed + 1.12, length, 0.13, 2.44);
  wall(0, length, 2.44, 2.72);

  // The glass sits behind the outer metal stops. Keep the kick
  // plate and the overhead closer clear of the lever and hinges.
  band(glazed, glazed + 1.12, 0.13, 2.44, -0.184, tires, -0.9);
  glass.panel(point(glazed + 0.093), point(glazed + 1.027), 0.29, 2.325, tires, -0.15, windows[2]);
  for (const x of [glazed + 0.063, glazed + 1.023]) {
    band(x, x + 0.034, 0.158, 2.36, -0.106, slate, -0.19);
  }
  band(glazed + 0.07, glazed + 1.05, 0.158, 0.31, -0.11, slate, -0.19);
  band(glazed + 0.13, glazed + 0.99, 0.178, 0.27, -0.103, silver, -0.114);
  band(glazed + 0.07, glazed + 1.05, 2.29, 2.37, -0.11, slate, -0.19);
  band(glazed + 0.61, glazed + 0.96, 2.298, 2.362, -0.049, roofs[1], -0.12);
  band(glazed + 0.46, glazed + 0.76, 2.362, 2.389, -0.039, slate, -0.078);

  // Tilt the blades inside the folded surround. Leave the dark
  // channels visible from eye level looking down at the lower panel.
  band(0.06, 1.18, 0.13, 2.44, -0.145, bronze, -0.9);
  band(0.126, 1.114, 0.158, 2.362, -0.115, masonry[0], -0.15);
  band(0.26, 0.98, 0.322, 0.826, -0.092, bronze, -0.12);
  band(0.283, 0.957, 0.344, 0.804, -0.088, tires, -0.098);
  const blade = d => rect(0.275, 0.965, d, d - 0.009);
  for (let i = 0; i < 8; i++) {
    const y = 0.352 + i * 0.056;
    mass.loft(blade(-0.063), blade(-0.081), y, y + 0.028, masonry[2], { cap: true, soffit: true });
  }
  for (const x of [0.26, 0.951]) band(x, x + 0.029, 0.322, 0.826, -0.051, bronze, -0.094);
  band(0.26, 0.98, 0.804, 0.836, -0.045, bronze, -0.12);

  for (const [left, hand] of [[0.06, -1], [glazed, 1]]) {
    const right = left + 1.12, frame = hand > 0 ? slate : masonry[2];
    for (const x of [left, right - 0.06]) {
      band(x, x + 0.06, 0.13, 2.44, 0.058, frame, -0.19);
      band(x + 0.008, x + 0.052, 0.156, 2.392, 0.066, hand > 0 ? recess : bronze, 0.057);
    }
    band(left, right, 2.37, 2.44, 0.07, frame, -0.19);
    band(left, right, 0.13, 0.153, 0.27, silver, -0.19);
    band(left + 0.062, right - 0.062, 0.153, 0.183, -0.088, frame, -0.19);
    for (let i = 0; i < 6; i++) {
      const d = 0.225 - i * 0.043;
      band(left + 0.066, right - 0.066, 0.153, 0.158, d, roofs[1], d - 0.016);
    }

    const latch = left + 0.56 - hand * 0.465, hinge = left + 0.56 + hand * 0.493;
    for (const y of [0.34, 1.23, 2.12]) {
      const pin = point(hinge, -0.078);
      band(hinge - 0.037, hinge + 0.037, y, y + 0.14, -0.083, frame, -0.121);
      tube(mass, pin, y, pin, y + 0.14, 0.022, recess);
      tube(mass, pin, y + 0.055, pin, y + 0.083, 0.024, silver);
    }
    band(latch - 0.032, latch + 0.032, 0.96, 1.16, -0.083, slate, -0.139);
    const grip = point(latch, 0.006), end = point(latch + hand * 0.133, 0.006);
    tube(mass, point(latch, -0.083), 1.06, grip, 1.06, 0.018, silver);
    tube(mass, grip, 1.06, end, 1.06, 0.017, silver);
    tube(mass, end, 1.06, point(latch + hand * 0.133, -0.026), 1.06, 0.017, silver);
  }
}

// The court side has an offset glazed leaf, a pair of shallow enamel
// panels and a solid service door beneath the same standing-seam hood.
function courtEntry(mass, bricks, glass, f, doors, depth) {
  const { band, rect, length: w } = f;
  const { length, point } = doors;
  const mid = length / 2;
  courtDoors(mass, bricks, glass, doors);
  // Bring the four conduits up from the landing into the recessed
  // underside of the cabinet. Fold the cap down over the two leaves.
  for (const d of [-0.24, -0.08, 0.08, 0.24]) {
    const pipe = point(mid + d, 0.12);
    tube(mass, pipe, 0.13, pipe, 0.69, 0.034, masonry[2]);
    tube(mass, pipe, 0.13, pipe, 0.181, 0.053, bronze, 0.041);
    for (const y of [0.26, 0.56]) tube(mass, pipe, y, pipe, y + 0.04, 0.041, bronze);
  }
  for (const y of [0.26, 0.56]) doors.band(mid - 0.31, mid + 0.31, y, y + 0.04, 0.104, bronze, 0.024);
  doors.band(mid - 0.41, mid + 0.41, 0.66, 1.87, 0.275, bronze);
  const cap = d => doors.rect(mid - 0.43, mid + 0.43, d, 0.018);
  mass.loft(cap(0.348), cap(0.024), 1.87, 1.926, masonry[2], { cap: true, soffit: true });
  doors.band(mid - 0.43, mid + 0.43, 1.851, 1.87, 0.348, masonry[2], 0.323);
  for (const side of [-1, 1]) {
    const x = mid + side * 0.205;
    doors.band(x - 0.195, x + 0.195, 0.68, 1.85, 0.31, masonry[0], 0.27);
    const pull = mid + side * 0.058;
    const grip = point(pull, 0.339);
    tube(mass, grip, 1.19, grip, 1.34, 0.012, bronze);
    for (const y of [1.2, 1.33]) tube(mass, point(pull, 0.31), y, grip, y, 0.012, bronze);
  }

  // Two small lamps on the brick below the hood, over the glazed
  // leaf and the folded panels. The service leaf stays in shadow.
  for (const u of [mid + 0.27, length - 0.22]) {
    doors.band(u - 0.091, u + 0.091, 2.485, 2.638, 0.147, bronze, 0.101);
    doors.band(u - 0.056, u + 0.056, 2.505, 2.613, 0.201, FRONTAGE.lintel, 0.146);
    doors.band(u - 0.098, u + 0.098, 2.612, 2.651, 0.223, tires, 0.117);
  }
  // Sweep the hood around the drum. The standing seams fan out from
  // the head flashing to the wider hem, with a folded return at each
  // end. Cut the soffit and drip edges on those same eight chords.
  const pitch = (w + 0.62) / 8, headPitch = (w + 0.04) / 8;
  const eave = u => 2.07 - 0.44 * ((u - w / 2) / (w / 2 + 0.37)) ** 2;
  const head = u => 0.404 - 0.27 * ((u - w / 2) / (w / 2 + 0.08)) ** 2;
  const tray = (curve, a, b, lip, back) => [f.point(a, curve(a) + lip), f.point(b, curve(b) + lip),
    f.point(b, back), f.point(a, back)];
  for (let j = 0; j <= 8; j++) {
    const a = -0.31 + pitch * j, b = -0.02 + headPitch * j;
    const half = j === 0 || j === 8 ? 0.06 : 0.018;
    const seam = (u, d) => rect(u - half, u + half, d + 0.04, d - 0.034);
    mass.loft(seam(a, eave(a)), seam(b, head(b)), 2.91, 4.87, tires, { cap: true });
    if (j === 8) break;
    const l = j ? a : a - half, r = a + pitch + (j === 7 ? 0.06 : 0);
    const top = tray(head, j ? b : b - half, b + headPitch + (j === 7 ? 0.06 : 0), 0, depth);
    const bottom = tray(eave, l, r, 0, depth);
    mass.loft(bottom, top, 2.91, 4.87, paint[2], { cap: true });
    mass.block(bottom, { base: 2.69, top: 2.91, tone: tires, edges: false, soffit: true });
    const edge = face(mass, bottom[0], bottom[1]);
    edge.band(0, edge.length, 2.66, 2.705, 0.05, tires, -0.04);
    edge.band(0, edge.length, 2.867, 2.919, 0.05, slate, -0.014);
    edge.band(0, 0.035, 2.69, 2.91, 0.032, slate, -0.01);
    const flashing = face(mass, top[0], top[1]);
    flashing.band(0, flashing.length, 4.87, 4.928, 0.056, tires, -0.48);
    mass.block(tray(eave, a + 0.012, a + pitch - 0.012, -0.04, depth - 0.09),
      { base: 2.661, top: 2.69, tone: recess, edges: false, soffit: true });
    const u = a + pitch / 2;
    if (j === 1 || j === 3 || j === 4 || j === 6) {
      band(u - 0.14, u + 0.14, 2.637, 2.661, 0.59, tires, 0.31);
      band(u - 0.115, u + 0.115, 2.632, 2.637, 0.565, silver, 0.335);
      band(u - 0.093, u + 0.093, 2.626, 2.632, 0.543, FRONTAGE.lintel, 0.357);
    }
  }
  doors.band(0, length, 2.445, 2.66, 0.105, masonry[2]);
}

// Each street bay has two opening transoms between fixed sidelights.
// Set the low panes behind the main glass and stop the outer lights
// below the cast beam ends. The taller pair continues up to the soffit.
function streetPane(mass, glass, { point, rect, band }, l, r, tint, centre) {
  const a = point(l), b = point(r);
  glass.panel(a, b, 0.395, 0.75, tires, 0.029, windows[2]);
  glass.panel(a, b, 0.821, 2.16, windows[2], 0.064, tint);
  glass.panel(a, b, 2.621, centre ? 4.54 : 4.014, tint, 0.064, sky);
  if (!centre) {
    glass.panel(a, b, 2.231, 2.55, tint, 0.064, windows[3]);
    return;
  }

  // Rebate the sash into the two horizontal rails. The folded sill
  // clears the front of the frame and sheds water over the fixed light.
  glass.panel(point(l + 0.036), point(r - 0.036), 2.267, 2.514, windows[1], 0.094, sky);
  for (const x of [l, r - 0.036]) band(x, x + 0.036, 2.231, 2.55, 0.146, recess, 0.018);
  for (const y of [2.231, 2.514]) band(l + 0.036, r - 0.036, y, y + 0.036, 0.146, recess, 0.018);
  mass.loft(rect(l, r, 0.184, 0.103), rect(l, r, 0.142, 0.103), 2.213, 2.237, slate,
    { cap: true, soffit: true });
  for (const x of [l + 0.125, r - 0.125]) {
    band(x - 0.059, x + 0.059, 2.517, 2.568, 0.161, tires, 0.115);
    band(x - 0.047, x + 0.047, 2.539, 2.561, 0.175, roofs[1], 0.16);
  }
}

// Fit the street glass between the projecting posts. The brick
// jambs hide the outermost part of each sidelight.
function streetWindows(mass, glass, f, seed) {
  const { length: w, band, panel } = f;
  const jamb = 0.228;
  panel(0, w, 0.31, 4.62, tires, 0);
  let left = jamb;
  for (const [j, t] of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].entries()) {
    const x = t * w;
    const half = t === 0.5 ? 0.081 : t === 0 || t === 1 ? 0.058 : 0.027;
    band(x - half, x + half, 0.31, 4.62, t === 0.5 ? 0.146 : 0.102, tires);
    if (!j) continue;
    const right = t === 1 ? w - jamb : x - half;
    streetPane(mass, glass, f, left, right, officeGlass[(seed + j) % 4], j === 3 || j === 4);
    left = x + half;
    if (t !== 0.5 && t !== 1) band(x - 0.022, x + 0.022, 0.395, 4.014, 0.134, recess, 0.096);
  }
  // Keep the narrow pressure caps in front of the rail ends. The
  // deeper centre post has a recessed joint between its two covers.
  for (const y of [0.75, 2.16, 2.55]) {
    band(0, w, y, y + 0.071, 0.119, tires);
    panel(jamb, w - jamb, y + 0.018, y + 0.053, recess, 0.124);
  }
  for (const x of [w / 2 - 0.074, w / 2 + 0.008]) {
    band(x, x + 0.066, 0.395, 4.54, 0.164, slate, 0.142);
  }
  band(0.13, w - 0.13, 0.37, 0.395, 0.122, tires);
}

// Two opening lights stand forward of the fixed sidelights. Recess
// the four short panes under the meeting rail so the sky reflection
// breaks at the same height all the way around the brick drum.
function mezzanineWindow(mass, bricks, glass, opening, i, scale) {
  const { point, length: w } = opening;
  const frame = face(mass, point(0, -0.26), point(w, -0.26));
  const { band, panel, rect } = frame;
  const mid = w / 2, side = w * 0.14, post = 0.138;
  panel(0, w, 5.16, 7.38, tires, 0);
  for (const u of [0, w]) {
    const front = point(u, 0.017), back = point(u, -0.23);
    brickFace(bricks, u ? back : front, u ? front : back, 7.74, drumBrick, 5.16, { scale, rise: 5.16 });
    band(u - 0.058, u + 0.058, 5.16, 7.38, 0.102, tires);
  }
  band(mid - post, mid + post, 5.16, 7.38, 0.146, tires);
  band(0, w, 5.68, 5.75, 0.116, tires);
  for (const right of [false, true]) {
    const x = right ? w - side : side;
    const l = right ? mid + post : x + 0.027;
    const r = right ? x - 0.027 : mid - post;
    const a = right ? x + 0.027 : 0.058, b = right ? w - 0.058 : x - 0.027;
    band(x - 0.027, x + 0.027, 5.16, 7.38, 0.102, tires);
    const tint = new Color(officeGlass[(i + (right ? 3 : 2)) % 4]).lerp(blue, 0.35);
    const shade = tint.clone().lerp(reflectedShade, 0.39);
    for (const [start, end] of [[a, b], [l, r]]) {
      glass.panel(frame.point(start), frame.point(end), 5.236, 5.68, windows[2], 0.03, shade);
    }
    glass.panel(frame.point(a), frame.point(b), 5.75, 7.32, shade, 0.042, tint);
    glass.panel(frame.point(l + 0.051), frame.point(r - 0.051), 5.804, 7.266, tint, 0.096, brightSky);
    for (const u of [l, r - 0.051]) band(u, u + 0.051, 5.75, 7.32, 0.146, recess, 0.025);
    for (const y of [5.75, 7.266]) band(l + 0.051, r - 0.051, y, y + 0.054, 0.146, recess, 0.025);
    // Fold the bottom rail over the fixed light and return each
    // half of the split centre cover into the dark vertical joint.
    mass.loft(rect(l, r, 0.182, 0.106), rect(l, r, 0.141, 0.106),
      5.727, 5.772, graphite, { cap: true, soffit: true });
    const cap = right ? mid + 0.009 : mid - post + 0.018;
    band(cap, cap + post - 0.027, 5.236, 7.32, 0.174, recess, 0.14);
    panel(cap + 0.013, cap + post - 0.04, 5.246, 7.31, slate, 0.18, graphite);
  }
  // Keep the sill tucked under the rails, with a turned-down edge
  // just outside the masonry and a small upstand at each jamb.
  band(0, w, 5.16, 5.2, 0.302, tires, -0.38);
  mass.loft(rect(0, w, 0.302, 0.01), rect(0, w, 0.029, 0.01),
    5.2, 5.236, bronze, { cap: true });
  band(0, w, 5.158, 5.206, 0.314, slate, 0.297);
  for (const u of [0.02, w - 0.044]) band(u, u + 0.024, 5.2, 5.261, 0.301, slate, 0.094);
  // Leave a slim dark joint on three sides under the soldier course.
  band(0, w, 7.32, 7.41, 0.158, tires, -0.38);
  band(0, w, 7.41, 7.74, 0.154, bronze, -0.38);
  const head = (inset, d) => rect(inset, w - inset, d, 0.14);
  mass.loft(head(0.039, 0.174), head(0.018, 0.225), 7.41, 7.45, bevel, { soffit: true });
  band(0.018, w - 0.018, 7.45, 7.719, 0.225, cast, 0.14);
}

// Each half of the guard follows its own chord between a round
// column and the centre stanchion. The short returns die into glass.
function terraceGuard(mass, glass, { length: w, point, band, rect }, sill, side = 0) {
  const l = side < 0 ? 0.17 : 0.032, r = w - (side > 0 ? 0.17 : 0.032);
  band(0, w, sill, sill + 0.077, 0.098, slate, -0.098);
  glass.panel(point(l), point(r), sill + 0.215, sill + 1.025, officeGlass[0], 0.012, blue);
  band(l, r, sill + 0.18, sill + 0.226, 0.039, recess, -0.034);
  if (side) {
    for (const u of [l + 0.21, r - 0.21]) {
      mass.loft(rect(u - 0.066, u + 0.066, 0.086, -0.086),
        rect(u - 0.049, u + 0.049, 0.048, -0.048), sill + 0.077, sill + 0.206, pierFinish, { cap: true });
      // Front clip overlaps the channel and grips the foot of the pane.
      band(u - 0.047, u + 0.047, sill + 0.202, sill + 0.264, 0.046, silver, 0.011);
    }
  }
  band(0, w, sill + 1.012, sill + 1.053, 0.052, tires, -0.052);
  mass.loft(rect(0, w, 0.065, -0.065), rect(0, w, 0.044, -0.044),
    sill + 1.053, sill + 1.101, silver, { cap: true, soffit: true });
}

// Continue the radial joints from the flared slab nose to the eave.
// Split each bay into thirds like the circular profiles. The outer
// panels stop at the same radius even where the glazing steps back.
function crownLining(mass, at, i, depth, rim, sill, head, projection) {
  for (let j = 0; j < 3; j++) {
    const a = i - 0.5 + j / 3 + 0.004, b = i - 0.5 + (j + 1) / 3 - 0.004;
    const tray = (outer, inner) => [at(a, outer), at(b, outer), at(b, inner), at(a, inner)];
    // Short radial panels line the outer slope of the bell.
    mass.loft(tray(0.73, 0.55), tray(projection - 0.11, projection - 0.29), rim - 0.107, rim + 0.119, soffit,
      { cap: true, soffit: true });
    // The deck runs under the guard feet. Leave a dark drainage joint
    // between the lighter inset paving and the perimeter flashing.
    mass.block(tray(projection - 0.05, -0.36), { base: sill, top: sill + 0.034, tone: tires, roof: soffit, edges: false });
    mass.block(tray(-0.405, depth - 0.12), { base: sill, top: sill + 0.042, tone: slate, roof: roofs[1], edges: false });
    // Stop the lining at the light wells above the recessed pairs.
    // On the bows there is only a shallow strip outside the glass.
    mass.block(tray(0.083, -0.57), { base: head - 0.088, top: head, tone: soffit, soffit: true, edges: false });
    if (depth < -2.86) {
      mass.block(tray(-2.86, depth - 0.09), { base: head - 0.055, top: head, tone: paint[1], soffit: true, edges: false });
    }
  }
}

// The original structure has a brick and storefront base with an
// inserted mezzanine. The street-facing bays alternate glass and solid
// infill above it. Set out both from the same radial column grid.
export function rotunda(mass, bricks, glass, { box, top }, shadows, decks, formwork) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const radius = (box.maxX - box.minX + box.maxZ - box.minZ) / 4;
  const bays = 32, step = 2 * Math.PI / bays;
  const at = (i, offset) => [x + (radius + offset) * Math.cos(i * step), z + (radius + offset) * Math.sin(i * step)];
  const chord = (i, span, offset) => face(mass, at(i - span / 2, offset), at(i + span / 2, offset));
  const circle = offset => Array.from({ length: bays * 3 }, (_, i) => at(i / 3, offset));
  const course = (offset, base, high, tone, roof = tone) =>
    mass.block(circle(offset), { base, top: high, tone, roof, soffit: true, edges: false });
  const shoulder = 8.36, rim = top - 4.04;
  shadows.disc(x, STREET, z, radius - 0.1, 1.48, 0.48, 64, 0.007);
  courtShade(shadows, at, STREET);
  vergeGarden(mass, shadows, at, STREET);
  // Behind the two deep entrances the drum is cut back to the
  // vestibule. Close the opening overhead beneath the mezzanine.
  course(-2.67, 0, 4.62, recess);
  course(-0.73, 4.62, shoulder, recess);

  // Fit two repeats of the running bond to the three chords of a bay.
  // The same scale on the returns keeps the bed joints level.
  const run = 6 * (radius - 0.06) * Math.sin(step / 6);
  const scale = run / (2 * 1.76);
  function brickArc(from, to, low, high) {
    const n = Math.ceil((to - from) * 3);
    const outer = Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, -0.06));
    // Return each ground pier parallel to the adjacent opening.
    // Radial returns would converge through the recessed door jambs.
    const backAt = (pt, bay) => [
      pt[0] - 2.8 * Math.cos(bay * step), pt[1] - 2.8 * Math.sin(bay * step),
    ];
    const back = low ? [at(to, -2.8), at(from, -2.8)]
      : [backAt(outer[n], Math.ceil(to)), backAt(outer[0], Math.floor(from))];
    mass.block([...outer, ...back],
      { base: low, top: high, tone: drumBrick, edges: false, soffit: true });
    for (let i = 0; i < n; i++) {
      // The brick face reads back from its second endpoint.
      const offset = -(from + (to - from) * (i + 1) / n) * run;
      brickFace(bricks, outer[i], outer[i + 1], high, drumBrick, low, { scale, offset, rise: low });
    }
  }
  // The canopy over the boulevard is a thin horizontal blade. The
  // entrance across the court has a steep hood and brick returns.
  function entrance(i, street) {
    const f = chord(i, 1.32, -0.24);
    const { band, point, length: w } = f;
    const depth = street ? -1.94 : -1.18;
    const left = street ? 0.18 : 0.51, right = w - left;
    const doors = face(mass, point(left, depth), point(right, depth));
    const head = street ? 4.53 : 2.69;
    brickFace(bricks, point(left, 0.16), point(left, depth), head, drumBrick, 0, { scale });
    brickFace(bricks, point(right, depth), point(right, 0.16), head, drumBrick, 0, { scale });
    const distance = Math.sqrt((radius - 0.24) ** 2 - (w / 2) ** 2) + depth;
    entryPaving(mass, bricks, doors, distance, radius, street);
    for (const [a, b] of [[0, left], [right, w]]) {
      band(a, b, 0, 4.62, 0.16, masonry[2], -2.46);
      brickFace(bricks, point(a, 0.16), point(b, 0.16), 4.62, drumBrick, 0, { scale });
    }
    if (street) boulevardEntry(mass, glass, f, doors, depth, radius - distance);
    else {
      courtEntry(mass, bricks, glass, f, doors, depth);
      // The intake is flush with the curved brick pier beyond the hood.
      const vent = chord(i - 0.89, 0.16, -0.06);
      const width = vent.length;
      vent.band(0.012, width - 0.012, 0.42, 2.96, 0.042, tires);
      for (const u of [0, width - 0.029]) vent.band(u, u + 0.029, 0.44, 2.918, 0.1, masonry[2]);
      vent.band(0, width, 0.41, 0.44, 0.108, masonry[2]);
      vent.band(-0.018, width + 0.018, 2.918, 2.974, 0.122, masonry[2]);
      for (let j = 0; j < 24; j++) {
        const y = 0.44 + j * 0.104;
        mass.loft(vent.rect(0.025, width - 0.025, 0.093, 0.05),
          vent.rect(0.025, width - 0.025, 0.063, 0.034), y, y + 0.068, masonry[0], { cap: true });
      }
    }
    for (const side of [-1, 1]) pierLights(mass, chord(i + side, 0.28, -0.06), street);
    const [ax, az] = point(w / 2, 0.24);
    shadows.pad(ax, STREET, az, w, 0.48, Math.PI / 2 - i * step, 1.48, 0.16);
  }

  for (let i = 0; i < bays; i++) {
    if (i % 2 === 0) {
      brickArc(i + 0.64, i + 1.36, 0, 4.62);
      // Leave the four entrance piers to the existing wall lamps.
      if (![12, 14, 28, 30].includes(i)) pierCaps(mass, chord(i + 1, 0.24, -0.06), 4.41, true);
    }
    if (i === 14 || i === 30) entrance(i, i === 30);
    else if (i % 2 === 0) {
      const f = chord(i, 1.32, -0.48);
      const { length: w, band, point } = f;
      // The boulevard has screened patios. On the parking court the
      // returns are shorter. Step back the six flank bays just enough
      // for a stone threshold between the projecting brick ends.
      const screened = i >= 26 || i <= 2;
      const depth = screened ? 1.36 : i >= 10 && i <= 18 ? 0.91 : 0.54;
      const opening = face(mass, point(0, -depth), point(w, -depth));
      streetWindows(mass, glass, opening, i);
      drumSill(mass, bricks, opening, i);
      windowCourt(mass, bricks, f, depth, scale, screened, radius, shadows, STREET);
      band(0, w, 4.54, 4.62, 0.41, tires, -0.55 - depth);
      // Fold the two soffit trays back to the glazing, leaving a
      // shadow joint over the centre mullion between the beam ends.
      for (const l of [0.26 * w, w / 2]) {
        const r = l + 0.24 * w;
        band(l + 0.012, r - 0.012, 4.505, 4.54, 0.36, graphite, 0.154 - depth);
        band(l + 0.012, r - 0.012, 4.48, 4.54, 0.405, soffit, 0.355);
      }
      // Turn the brick into each reveal. Seat the glazing bars in a
      // continuous dark frame from the sill up to the stepped head.
      for (const side of [1, -1]) {
        const u = side > 0 ? 0 : w, a = side > 0 ? 0 : 0.74 * w;
        beamEnd(mass, f, a, a + 0.26 * w, 0.446, -0.45 - depth);
        band(u - 0.13, u + 0.13, 0.12, 4.08, 0.34, masonry[2], -0.42 - depth);
        const jamb = u + side * 0.13;
        brickFace(bricks, point(jamb, side > 0 ? 0.34 : 0.09 - depth), point(jamb, side > 0 ? 0.09 - depth : 0.34),
          4.08, drumBrick, 0.356, { scale, rise: 0.356 });
        const post = u + side * 0.184;
        opening.band(post - 0.044, post + 0.044, 0.356, 4.08, 0.168, tires);
        opening.band(a, a + 0.26 * w, 4.014, 4.08, 0.151, tires);
      }
    }
    brickArc(i - 0.5, i + 0.5, 4.62, 5.16);
    // Follow each brick facet with a flush bed joint above the openings.
    for (const k of [-1, 0, 1]) {
      const bed = chord(i + k / 3, 1 / 3, -0.06);
      bed.panel(0, bed.length, 4.75, 4.774, masonry[2], 0.022);
    }
    brickArc(i + 0.33, i + 0.67, 5.16, 7.74);
    pierCaps(mass, chord(i + 0.5, 0.34, -0.06), 7.49, i % 2 === 0);
    brickArc(i - 0.5, i + 0.5, 8.01, shoulder);
    mezzanineWindow(mass, bricks, glass, chord(i, 0.66, -0.06), i, scale);
  }
  // Fit ten upright bricks to each facet of the continuous course
  // over the piers and recessed window heads.
  course(-0.056, 7.74, 8.01, masonry[2]);
  for (let i = 0; i < bays * 3; i++) {
    const f = chord((i + 0.5) / 3, 1 / 3, -0.056);
    const unit = f.length / 10;
    for (let j = 0; j < 10; j++) {
      f.panel(j * unit + 0.006, (j + 1) * unit - 0.006, 7.75, 8, drumBrick, 0.006);
    }
  }
  course(0.06, shoulder - 0.24, shoulder - 0.11, drumBrick);
  // A continuous shoe picks up the round columns above the brick plinth.
  course(0.11, shoulder - 0.11, shoulder, drumBrick);
  course(0.21, shoulder, shoulder + 0.142, graphite);

  function shaft(i, offset, r, base, high, tone = pierFinish) {
    const centre = at(i - 0.5, offset);
    tube(mass, centre, base, centre, high, r, tone, r, 12);
  }

  // Continue the transom and sill lines across the solid bays. Keep
  // the grain continuous across the six panels and their recessed joints.
  function cladding(i, low, high) {
    const foot = low + 0.065, head = high - 0.04;
    const sill = low + 0.523, transom = high - 0.61;
    for (const side of [-1, 1]) {
      const f = chord(i + side / 4, 0.5, -0.72);
      const l = side < 0 ? 0.176 : 0.018, r = f.length - (side > 0 ? 0.176 : 0.018);
      f.band(0, f.length, low, high, 0, shadow, -0.94);
      f.band(l, r, foot, head, 0.067, slate);
      for (const [a, b] of [[foot, sill - 0.017], [sill + 0.017, transom - 0.017], [transom + 0.017, head]]) {
        brickFace(formwork, f.point(l, 0.067), f.point(r, 0.067), b, stucco, a,
          { scale: 1.42, offset: side < 0 ? f.length - r : -r, rise: a });
      }
      const pier = at(i + side / 2, -0.19);
      const jamb = side < 0 ? face(mass, pier, f.point(l, 0.067)) : face(mass, f.point(r, 0.067), pier);
      jamb.band(0, jamb.length, low, high, 0, soffit, -0.16);
      mass.loft(f.rect(0, f.length, 0.68, 0), f.rect(0, f.length, 0.09, 0),
        low, foot, soffit, { cap: true });
    }
  }

  const tiers = 5, pitch = (rim - shoulder) / tiers;
  const spring = rim - 0.67;
  course(-1.48, shoulder, rim, tires);
  for (let i = 0; i < bays; i++) {
    drumPier(mass, at(i - 0.5, -0.155), (i - 0.5) * step, shoulder, spring);
    const f = chord(i, 1, -0.64);
    const w = f.length, inset = 0.083;
    const frame = face(mass, f.point(inset), f.point(w - inset));
    for (let j = 0; j < tiers; j++) {
      const y = shoulder + j * pitch;
      const head = j === tiers - 1 ? spring : y + pitch - 0.235;
      if (i % 2) cladding(i, y + 0.113, head);
      else {
        drumWindows(mass, glass, frame, y + 0.113, head, i + j * 3, j / (tiers - 1));
        f.band(0, w, y + 0.11, y + 0.19, 0.56, shadow, -1.02);
        f.band(0, w, head - 0.07, head + 0.03, 0.56, tires, -1.02);
        for (const t of [0, w - inset]) f.band(t, t + inset, y, head, 0.55, tires, -1.02);
      }
    }
  }

  // The thin projecting slabs turn up to a rounded nose. Keep the
  // highlight on the bevel and a dark drip line beneath the overhang.
  function profile(sections) {
    for (let j = 1; j < sections.length; j++) {
      const [r, y] = sections[j - 1], [s, h, tone] = sections[j];
      mass.loft(circle(r), circle(s), y, h, tone);
    }
  }
  // On the typical floors the cast nose is narrow, with a dark
  // recessed drip and a sloping underside back to the column line.
  for (let j = 1; j < tiers; j++) {
    const y = shoulder + j * pitch;
    course(0.23, y - 0.235, y - 0.184, shadow);
    profile([[0.23, y - 0.184], [0.32, y - 0.16, soffit], [0.32, y - 0.132, shadow],
      [0.38, y - 0.115, graphite], [0.38, y + 0.045, graphite], [0.357, y + 0.071, slabLip]]);
    course(0.357, y + 0.071, y + 0.113, slabLip, soffit);
  }

  // The terrace slab flares from a tight throat into a much wider
  // bell. The shadow under the projecting edge reads across the drum.
  const sill = rim + 0.34, head = top - 0.67, projection = 1.52;
  course(0.23, spring, spring + 0.095, shadow);
  profile([[0.23, spring + 0.095], [0.26, rim - 0.505, soffit], [0.29, rim - 0.348, graphite],
    [0.47, rim - 0.204, graphite], [0.73, rim - 0.082, graphite],
    [projection - 0.1, rim + 0.146, graphite], [projection, rim + 0.192, shadow],
    [projection, rim + 0.27, graphite], [projection - 0.035, rim + 0.293, slabLip]]);
  course(projection - 0.035, rim + 0.293, sill, slabLip, shadow);

  // A pair of recessed terraces flanks each broad glazed bow.
  // Run the wall continuously around the returns, well behind the
  // outer ring of posts. The guard follows the edge of the terrace.
  const penthouse = [];
  const column = -0.27, bow = column - 0.27, terrace = -3.42;
  const depth = i => (i + 1) % 4 < 2 ? bow : terrace;
  for (let i = 0; i < bays; i++) {
    const d = depth(i);
    const f = chord(i, 1, d);
    crownLining(mass, at, i, d, rim, sill, head, projection);
    shaft(i, column, 0.19, sill, head);
    shaft(i, column, 0.222, sill, sill + 0.134, shadow);
    shaft(i, column, 0.235, head - 0.19, head - 0.08, soffit);
    penthouse.push(at(i - 0.5, d - 0.12));
    if (d !== depth(i + 1)) {
      penthouse.push(at(i + 0.5, d - 0.12));
      const wall = face(mass, at(i + 0.5, d), at(i + 0.5, depth(i + 1)));
      const frame = face(mass, wall.point(0, 0.04), wall.point(wall.length, 0.04));
      terraceGlass(mass, glass, frame, sill, head, i, 'return');
      // Close the short open end from the column to the adjacent bow.
      // Reverse the chord at the far end so both panes face outwards.
      const post = at(i + 0.5, column), jamb = at(i + 0.5, bow);
      terraceGuard(mass, glass, d === bow ? face(mass, jamb, post) : face(mass, post, jamb), sill);
    }
    if (d === bow) {
      terraceGlass(mass, glass, f, sill, head, 3 * i, 'bow');
      continue;
    }
    const dividerAhead = depth(i + 1) === terrace;
    terraceGlass(mass, glass, f, sill, head, 3 * i, 'terrace', dividerAhead ? 1 : -1);
    const rail = chord(i, 1, column);
    for (const side of [-1, 1]) {
      terraceGuard(mass, glass, chord(i + side / 4, 0.5, column), sill, side);
    }
    const mid = rail.length / 2;
    const rise = (radius + column) * (1 - Math.cos(step / 2));
    rail.band(mid - 0.039, mid + 0.039, sill + 0.07, sill + 1.054, rise + 0.064, tires, rise - 0.064);
    rail.band(mid - 0.088, mid + 0.088, sill + 0.077, sill + 0.12, rise + 0.087, silver, rise - 0.087);
    // A recessed silver head spans each open bay. Fold its lower
    // edge back towards the rooflight behind the front posts.
    rail.band(0, rail.length, head - 0.43, head - 0.084, -0.16, pierFinish, -0.32);
    rail.band(0, rail.length, head - 0.46, head - 0.41, -0.13, silver, -0.38);
    rail.band(0, rail.length, head - 0.127, head - 0.073, -0.11, graphite, -0.32);
    // Bezel and lens face down from the folded underside, clear
    // of the rooflight reveal. The folded metal closes their backs.
    for (const u of [0.24, 0.76]) {
      const [x, z] = rail.point(u * rail.length, -0.255);
      const ring = r => Array.from({ length: 10 }, (_, j) =>
        [x + r * Math.cos(j * Math.PI / 5), z + r * Math.sin(j * Math.PI / 5)]);
      mass.loft(ring(0.087), ring(0.097), head - 0.479, head - 0.46, graphite, { soffit: true });
      mass.loft(ring(0.062), ring(0.067), head - 0.484, head - 0.479, FRONTAGE.lintel, { soffit: true });
    }
    // A light return separates the paired sky balconies. Stop it in
    // the shadow of the front column, behind the glass guard.
    if (dividerAhead) {
      const divider = face(mass, at(i + 0.5, terrace), at(i + 0.5, column - 0.19));
      const reach = divider.length;
      divider.band(0, reach, sill, head, 0.084, soffit, -0.084);
      for (const side of [-1, 1]) {
        const a = divider.point(0.13, side * 0.084), b = divider.point(reach - 0.06, side * 0.084);
        brickFace(formwork, side > 0 ? a : b, side > 0 ? b : a, head - 0.09, silver,
          sill + 0.14, { scale: 1.4 });
      }
    }
  }
  mass.block(penthouse, { base: sill, top: head, tone: tires, edges: false });
  // Roll the projecting eave back under the parapet. The narrow
  // shadow below the coping separates it from the broad curved face.
  const lights = Array.from({ length: 8 }, (_, i) => chord(i * 4 + 1.5, 1.25, -0.57));
  const wells = lights.map(f => f.rect(0.21, f.length - 0.21, -0.21, -1.95).reverse());
  mass.block(circle(0.14), { holes: wells, base: head, top: head + 0.09,
    tone: soffit, soffit: true, edges: false });
  profile([[0.14, head + 0.09], [0.38, head + 0.124, soffit], [0.53, head + 0.17, graphite],
    [0.56, head + 0.201, slabLip], [0.523, head + 0.237, shadow], [0.584, head + 0.28, graphite],
    [0.63, head + 0.372, pierFinish], [0.601, head + 0.463, pierFinish],
    [0.54, head + 0.502, slabLip], [0.45, head + 0.517, shadow]]);
  // A narrow coping turns over the raised edge of the membrane.
  // Keep the roof close to the posts above the wider terrace.
  const well = circle(-0.08);
  mass.block(circle(0.45), { holes: [well.slice().reverse()], base: head + 0.517,
    top: top - 0.065, tone: graphite, edges: false });
  mass.block(circle(0.49), { holes: [circle(-0.12).reverse()], base: top - 0.065,
    top, tone: soffit, roof: graphite, edges: false, soffit: true });
  mass.block(well, { holes: wells, base: head + 0.09, top: top - 0.31, tone: paint[1], edges: false });
  // The later aerial shows a light recoated membrane inside the
  // graphite rim, with a matching finish on the raised centre.
  roofSheets(decks, well, top - 0.29, 0, 3.42);
  rotundaRoof(mass, glass, decks, at, circle, radius, top, lights);
}

// One shallow ridge over each pair of terraces, centred on the
// balcony divider. Repeat the glazing grid on the underside.
function terraceLight(mass, glass, { length: w, rect, band }, top) {
  const mid = w / 2, depth = 2.16;
  const frame = d => rect(d, w - d, -d, d - depth);
  mass.block(frame(0), { holes: [frame(0.21).reverse()], base: top - 0.3,
    top: top - 0.065, tone: slate, roof: graphite, edges: false });
  mass.block(frame(0.058), { holes: [frame(0.17).reverse()], base: top - 0.065,
    top: top - 0.016, tone: graphite, roof: shadow, edges: false });

  // Seat the perimeter gasket in the curb. The centre bar follows
  // the fall of the glass, with the outer two bars capping its ends.
  for (const side of [-1, 1]) {
    const pitch = (run, front, back) => rect(mid + Math.min(0, side * run),
      mid + Math.max(0, side * run), front, back);
    glass.loft(pitch(mid - 0.17, -0.14, 0.14 - depth), pitch(0.034, -0.14, 0.14 - depth),
      top - 0.035, top + 0.074, side < 0 ? windows[2] : officeGlass[1]);
    for (const d of [0.146, depth / 2, depth - 0.146]) {
      const half = d === depth / 2 ? 0.032 : 0.052;
      const seat = run => pitch(run, half - d, -half - d);
      mass.loft(seat(mid - 0.145), seat(0.034), top - 0.016, top + 0.099, graphite);
    }
  }
  band(mid - 0.056, mid + 0.056, top - 0.39, top + 0.088, -0.1, graphite, 0.1 - depth);
  band(mid - 0.069, mid + 0.069, top + 0.088, top + 0.116, -0.082, pierFinish, 0.082 - depth);

  // Line the light well below the diffuser with two stepped returns.
  mass.block(frame(0.2), { base: top - 0.313, top: top - 0.295, tone: brightSky, soffit: true, edges: false });
  for (const [y, inset, tone] of [[0.33, 0.27, graphite], [0.62, 0.245, pierFinish]]) {
    mass.block(frame(0.2), { holes: [frame(inset).reverse()], base: top - y - 0.038,
      top: top - y + 0.021, tone, roof: tone, soffit: true, edges: false });
  }
  band(0.21, w - 0.21, top - 0.365, top - 0.313, 0.032 - depth / 2, graphite, -0.032 - depth / 2);
}

// The central drum and the annular plant deck are visible from above
// the boulevard. Leave a service gap between banks of condensers.
function rotundaRoof(mass, glass, decks, at, circle, radius, top, lights) {
  // Turn the membrane up the foot of the raised disc. A setback
  // under the rolled flashing leaves a dark line above the plant deck.
  const ring = r => circle(r - radius);
  const drum = ring(7.63);
  mass.loft(ring(8.07), ring(7.91), top - 0.31, top - 0.251, roofs[1]);
  mass.loft(ring(7.91), drum, top - 0.251, top + 0.018, silver);
  mass.loft(drum, drum, top + 0.018, top + 0.39, roofs[1]);
  mass.loft(drum, ring(7.78), top + 0.39, top + 0.52, slate);
  mass.loft(ring(7.78), ring(7.78), top + 0.52, top + 0.59, silver);
  mass.loft(ring(7.78), drum, top + 0.59, top + 0.63, paint[1], { cap: true });
  roofSheets(decks, drum, top + 0.645, 0, 3.18);
  for (const [i, r] of [[3, 4.8], [10, 4.44], [17, 0.4], [23, 5.36], [25, 4.14]]) {
    const p = at(i, r - radius);
    tube(mass, p, top + 0.64, p, top + 0.74, 0.37, roofs[1], 0.24, 12);
    tube(mass, p, top + 0.74, p, top + 0.93, 0.18, slate);
    tube(mass, p, top + 0.93, p, top + 1.04, 0.32, silver, 0.12, 12);
  }

  const radial = (station, r, width) => {
    const a = station - width / 2, b = station + width / 2;
    return face(mass, at(a, r - radius), at(b, r - radius));
  };
  // Low access covers on the central disc, clear of the vent boots.
  for (const station of [7, 21]) {
    const hatch = radial(station, 4.12, 1.73);
    const w = hatch.length;
    hatch.band(0, w, top + 0.63, top + 0.78, 0, slate, -1.06);
    mass.loft(hatch.rect(-0.05, w + 0.05, 0.05, -1.11), hatch.rect(0, w, 0, -1.06),
      top + 0.78, top + 0.86, silver, { cap: true, soffit: true });
  }
  for (const light of lights) terraceLight(mass, glass, light, top);

  // Vary bank lengths around the access gaps. The second rank only
  // fills the longer arcs, leaving the middle of the deck open.
  function bank(centre, count, r) {
    const pitch = 0.64 * 10.47 / r, width = 0.55 * 10.47 / r;
    for (let j = 0; j < count; j++) {
      const station = centre + (j - (count - 1) / 2) * pitch;
      const unit = radial(station, r, width);
      const span = unit.length;
      unit.band(-0.04, span + 0.04, top - 0.31, top - 0.19, 0.04, tires, -1.32);
      unit.band(0, span, top - 0.19, top + 0.48, 0, paint[1], -1.19);
      unit.panel(0.13, span - 0.13, top - 0.12, top + 0.4, slate, 0.016);
      for (let k = 0; k < 5; k++) {
        const h = top - 0.07 + k * 0.093;
        unit.panel(0.13, span - 0.13, h, h + 0.037, roofs[1], 0.039);
      }
      const [x, z] = unit.point(span / 2, -0.59);
      const grille = Array.from({ length: 10 }, (_, k) =>
        [x + 0.4 * Math.cos(k * Math.PI / 5), z + 0.4 * Math.sin(k * Math.PI / 5)]);
      mass.block(grille, { base: top + 0.48, top: top + 0.54, tone: recess, roof: tires, edges: false });
      for (let k = -2; k <= 2; k++) {
        const half = Math.sqrt(0.16 - (0.132 * k) ** 2), d = -0.59 + 0.132 * k;
        unit.band(span / 2 - half, span / 2 + half, top + 0.54, top + 0.572, d + 0.016, roofs[1], d - 0.016);
      }
    }
  }
  [6, 4, 5, 6, 4, 6, 5, 4].forEach((count, i) => bank(i * 4, count, 10.47));
  for (const [centre, count] of [[4.4, 3], [12.1, 4], [16.4, 3], [20.2, 4], [27.5, 3]]) {
    bank(centre, count, 12.15);
  }
}
