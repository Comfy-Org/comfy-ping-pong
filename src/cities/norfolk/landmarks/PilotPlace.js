import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { precast, lintel, cornice, slate, silver, recess, windows, officeGlass, roofs } = FRONTAGE;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// A continuous limestone base under the recessed upper sash. The
// parapet steps forward on two full-height jambs around the centre bay.
const stone = FRONTAGE.paint[0];
const top = 19.85;
export const pressEntry = { cornerCut: 0.028, half: 2.34, depth: 2.51 };
function stoneWall(mass, limestone, glass, f, groups, front) {
  const { point, length: w, band, rect } = f;
  const pitch = w / groups.length;
  const ashlar = (l, r, y, h, depth = 0) => {
    band(l, r, y, h, depth, stone, -0.58);
    brickFace(limestone, point(l, depth), point(r, depth), h, stone, y, { scale: 5.5, offset: l, rise: y });
  };
  for (let j = 0; j < groups.length; j++) {
    const a = pitch * j, b = a + pitch, x = (a + b) / 2;
    const portal = front && j === 2;
    const n = groups[j], step = Math.min(portal ? 1.61 : 1.86, (pitch - 0.96) / n);
    const half = step * 0.418;
    if (portal) {
      ashlar(a, x - pressEntry.half, 0, 5.48);
      ashlar(x + pressEntry.half, b, 0, 5.48);
    } else {
      ashlar(a, b, 0, 1.12);
      band(a, b, 0, 0.29, 0.052, cornice);
    }
    ashlar(a, b, 5.48, 6.38);
    ashlar(a, b, 17.89, portal ? 20.56 : top, portal ? 0.34 : 0);
    // Leave the outer piers proud of the recessed spandrels. The
    // middle three files sit further back between the stone shoulders.
    const reveal = portal ? -0.14 : 0, pier = portal ? 0.34 : 0;
    let start = a;
    for (let k = 0; k < n; k++) {
      const t = x + (k - (n - 1) / 2) * step;
      const l = t - half, r = t + half;
      if (!portal) ashlar(start, l, 1.12, 5.48);
      ashlar(start, l, 6.38, 17.89, k ? reveal : pier);
      start = r;
      for (const y of [1.12, 6.38, 10.36, 14.34]) {
        if (portal && y < 2) continue;
        const h = y < 2 ? 5.04 : y + 2.81;
        const frame = reveal - 0.21;
        band(l, r, y, h, frame, silver, -0.58);
        const pane = (low, high) => glass.panel(point(l + 0.055), point(r - 0.055), low, high,
          FRONTAGE.tires, frame + 0.023, (j + k) % 3 ? FRONTAGE.glass : windows[2]);
        if (y < 2) {
          ashlar(l, r, h, 5.48);
          pane(y + 0.06, 3.44);
          band(l, r, 3.44, 3.86, -0.16, FRONTAGE.tires, frame);
          pane(3.86, h - 0.06);
        } else {
          pane(y + 0.06, h - 0.06);
          const end = y === 14.34 ? 17.89 : y + 3.98;
          band(l, r, h, end, reveal - 0.085, precast, -0.56);
          if (portal && k === 1) {
            // Three chevrons cut across the centre panel.
            for (const side of [-1, 1]) {
              const rib = u => rect(u - 0.047, u + 0.047, reveal, reveal - 0.09);
              for (const lift of [0.04, 0.37, 0.7]) {
                mass.loft(rib(t), rib(t + side * (half - 0.09)), h + lift, h + lift + 0.31, stone, { cap: true });
              }
            }
          } else {
            for (let m = 1; m <= 5; m++) {
              const u = l + m * (r - l) / 6;
              band(u - 0.078, u + 0.078, h, end, reveal - 0.026, stone, reveal - 0.09);
            }
          }
        }
        band(l, r, y - 0.085, y, reveal + 0.04, cornice, -0.42);
      }
    }
    if (!portal) ashlar(start, b, 1.12, 5.48);
    ashlar(start, b, 6.38, 17.89, pier);
    if (portal) {
      for (const t of [a, b - 0.22]) band(t, t + 0.22, 6.31, 20.56, 0.44, precast, 0.33);
      band(a, b, 20.56, 20.69, 0.48, cornice, -0.58);
      for (let k = -1; k <= 1; k++) {
        const t = x + k * 0.39;
        band(t - 0.136, t + 0.136, 17.84 + Math.abs(k) * 0.33, 20.84, 0.61, precast, 0.33);
      }
    } else {
      band(a, b, 6.17, 6.29, 0.14, cornice);
      for (const [y, depth] of [[19.04, 0.13], [19.38, 0.22], [19.76, 0.32]]) {
        band(a, b, y, y + 0.08, depth - 0.03, cornice, -0.24);
        band(a, b, y + 0.08, y + 0.22, depth, stone, -0.32);
      }
    }
  }
  // Fluted corner piers rise from the belt up to the cornice.
  for (let j = 0; j <= groups.length; j++) {
    if (front && (j === 2 || j === 3)) continue;
    const t = Math.max(0.32, Math.min(w - 0.32, j * pitch));
    for (let k = -2; k <= 2; k++) {
      const a = t + k * 0.13;
      band(a - 0.048, a + 0.048, 6.29, 19.04, 0.115, stone);
    }
  }
}

function entrance(mass, glass, f) {
  const { point, band, length } = f, mid = length / 2;
  const left = mid - pressEntry.half, right = mid + pressEntry.half;
  const doors = face(mass, point(left, -pressEntry.depth), point(right, -pressEntry.depth));
  for (const a of [left, right - 0.17]) {
    band(a, a + 0.17, 0, 5.48, 0.025, recess, -2.55);
  }
  for (const [a, b] of [[point(left + 0.17), point(left + 0.17, -pressEntry.depth)],
    [point(right - 0.17, -pressEntry.depth), point(right - 0.17)]]) {
    const reveal = face(mass, a, b);
    lights(glass, reveal, 0.04, reveal.length - 0.04, 0.13, 4.78, 2, slate);
    reveal.panel(0, reveal.length, 2.84, 3.06, slate, 0.11);
  }
  lights(glass, doors, 0.16, 4.52, 0.04, 2.54, 4, silver);
  doors.band(0, 4.68, 2.54, 2.86, 0.18, silver);
  doors.panel(0.16, 4.52, 2.86, 4.82, FRONTAGE.shop, 0.06, lintel);
  for (const t of [1.25, 2.31, 3.39]) doors.band(t - 0.046, t + 0.046, 0, 2.54, 0.12, silver);
  // The canopy is a hollow rim around a luminous coffered soffit.
  // Continue the stone returns into the deep door recess.
  band(left - 0.74, right + 0.74, 4.72, 5.72, 2.94, stone, 2.69);
  for (const a of [left - 0.74, right - 0.52]) band(a, a + 1.26, 4.72, 5.72, 2.69, stone, -0.04);
  for (const a of [left, right - 0.52]) band(a, a + 0.52, 4.72, 5.48, -0.04, stone, -pressEntry.depth);
  band(left - 0.78, right + 0.78, 5.72, 5.87, 3, slate, -0.58);
  band(left + 0.52, right - 0.52, 4.83, 5.72, 2.69, FRONTAGE.wainwrightBrick, -2.56);
  for (let i = 0; i <= 6; i++) {
    const d = 2.69 - i * 0.86;
    band(left + 0.52, right - 0.52, 4.72, 4.83, d, precast, d - 0.065);
  }
  for (let i = -2; i <= 2; i++) {
    const t = mid + i * 0.9;
    band(t - 0.031, t + 0.031, 4.71, 4.83, 2.69, precast, -pressEntry.depth);
  }
}

function roofRoom(mass, ring, base, top, tone) {
  mass.block(ring, { base, top, tone, roof: roofs[1] });
  around(mass, ring, ({ band, panel, length: w }) => {
    band(-0.11, w + 0.11, top - 0.16, top, 0.11, slate, -0.16);
    if (w < 5) return;
    panel(1, 3.2, top - 1.92, top - 0.63, recess, 0.033);
    for (let i = 0; i < 6; i++) band(1, 3.2, top - 1.86 + i * 0.2, top - 1.79 + i * 0.2, 0.09, roofs[1]);
  });
}

// The long blue elevation faces the pickup lane. Wide steel sash
// light the old press hall, with much smaller punched openings on
// the stair towers. See the two exterior views in the project gallery.
// https://themonumentcompanies.com/project/pilot-place/
function steelBays(mass, bricks, glass, outline, f, tone, height, count, floors, broad, entrance) {
  const { length: w, band, point } = f;
  const pitch = (w - 1.36) / count, rise = (height - 0.82) / floors;
  const depth = broad ? 0.38 : 0.23;
  const skin = (l, r, low, high) => brickFace(bricks, point(l), point(r), high, tone, low,
    { offset: l, rise: low });
  let start = 0;
  for (let j = 0; j < count; j++) {
    const x = 0.68 + (j + 0.5) * pitch;
    const half = entrance ? 2.04 : broad ? pitch * 0.393 : Math.min(0.84, pitch * 0.207);
    const l = x - half, r = x + half;
    skin(start, l, 0, height);
    const a = point(l, -depth), b = point(r, -depth);
    outline.push(point(l), a, b, point(r));
    const bay = face(mass, a, b);
    let lower = 0;
    for (let k = 0; k < floors; k++) {
      const door = entrance && k === 0;
      const clerestory = !broad && k === floors - 1 && floors === 4;
      const sill = door ? 0 : k * rise + (clerestory ? 1.91 : broad ? 0.86 : 1.08);
      const head = (k + 1) * rise - (broad ? 0.52 : 0.89);
      if (sill > lower) {
        band(l, r, lower, sill, 0, tone, -depth);
        skin(l, r, lower, sill);
        band(l - 0.054, r + 0.054, sill - 0.113, sill, 0.103, silver, -depth);
      }
      const n = door || broad ? 4 : 2;
      lights(glass, bay, 0, r - l, sill, head, n, recess, j + k);
      const split = door ? 2.55 : head - (clerestory ? 0.42 : 0.77);
      bay.band(0, r - l, split - 0.04, split + 0.04, 0.134, slate);
      for (let i = 1; i < n; i++) {
        const u = (r - l) * i / n;
        bay.band(u - 0.031, u + 0.031, sill, head, 0.115, slate);
      }
      lower = head;
    }
    band(l, r, lower, height, 0, tone, -depth);
    skin(l, r, lower, height);
    if (broad && j) {
      const t = x - pitch / 2;
      band(t - 0.075, t + 0.075, 0.19, height + 0.1, 0.143, slate);
      band(t - 0.19, t + 0.19, height - 0.4, height + 0.14, 0.25, recess);
    }
    start = r;
  }
  skin(start, w, 0, height);
}

// The two projecting survey corners mark the canopy's outer edge.
// Measure the piers and the traffic island from the wall behind it.
export function pressCanopy(mass, ring) {
  const wall = face(mass, ring[2], ring[5]);
  const reach = Math.hypot(ring[3][0] - ring[2][0], ring[3][1] - ring[2][1]);
  return { wall, reach, postDepth: reach - 0.72, posts: [0.64, wall.length - 0.64] };
}

function pickupRoof(mass, decks, ring) {
  const { wall: { length: w, band, rect }, reach, postDepth, posts } = pressCanopy(mass, ring);
  const fascia = FRONTAGE.tires;
  band(-0.21, w + 0.21, 4.16, 4.44, reach + 0.11, recess);
  band(-0.28, w + 0.28, 4.44, 5.29, reach + 0.18, fascia);
  band(-0.34, w + 0.34, 5.29, 5.38, reach + 0.24, slate);
  roofSheets(decks, rect(-0.11, w + 0.11, reach, -0.02), 5.408, 0, 1.35);
  for (const x of posts) {
    band(x - 0.38, x + 0.38, 0, 0.23, postDepth + 0.38, slate, postDepth - 0.38);
    band(x - 0.326, x + 0.326, 0.23, 4.16, postDepth + 0.326, fascia, postDepth - 0.326);
    band(x - 0.41, x + 0.41, 3.98, 4.16, reach, slate);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * reach / 8, b = (i + 1) * reach / 8;
    band(1.08, w - 1.08, 4.12, 4.17, b - 0.024, roofs[1], a + 0.024);
  }
}

// A single steel landing breaks the tall blank return above the
// lower roof. The diagonal brackets bear on the wall above the walk.
function stairLanding(mass, f) {
  const { band, rect } = f, x = f.length * 0.5;
  band(x - 0.86, x + 0.86, 12.48, 15.03, 0.047, recess);
  band(x - 1.26, x + 1.26, 12.36, 12.52, 1.68, slate);
  for (const t of [x - 1.14, x + 1.14]) {
    const shoe = d => rect(t - 0.062, t + 0.062, d + 0.09, d - 0.09);
    mass.loft(shoe(0.06), shoe(1.38), 10.94, 12.36, recess);
    band(t - 0.047, t + 0.047, 12.52, 13.62, 1.64, slate, 1.55);
    for (const h of [12.86, 13.22, 13.57]) band(t - 0.043, t + 0.043, h, h + 0.052, 1.63, slate);
  }
  for (const h of [12.86, 13.22, 13.57]) band(x - 1.18, x + 1.18, h, h + 0.052, 1.65, slate, 1.57);
}

// The high return has vertical metal panels above the low roof.
// Keep the narrow lights and the runs of extractors down at its foot.
function roofReturn(mass, glass, f) {
  const { band, length } = f, pitch = length / 14;
  for (let i = 0; i < 14; i++) {
    const a = i * pitch, b = a + pitch;
    band(a + 0.025, b - 0.025, 4.64, 16.1, 0.083, FRONTAGE.sky);
    if (i === 4 || i === 12) {
      const light = face(mass, f.point(a + 0.39, 0.083), f.point(b - 0.39, 0.083));
      lights(glass, light, 0, light.length, 5.39, 7.17, 1, recess);
      band(a + 0.32, b - 0.32, 5.28, 5.39, 0.24, silver);
    }
  }
  band(0, length, 16.06, 16.34, 0.16, silver);
}

function extractors(f, x, d, base, count) {
  for (let i = 0; i < count; i++) {
    const t = x + 1.68 * i;
    f.band(t - 0.74, t + 0.74, base, base + 0.17, d + 0.65, slate, d - 0.65);
    f.band(t - 0.64, t + 0.64, base + 0.17, base + 0.91, d + 0.52, silver, d - 0.52);
    f.band(t - 0.47, t + 0.47, base + 0.25, base + 0.81, d + 0.55, slate, d + 0.52);
    f.band(t - 0.39, t + 0.39, base + 0.91, base + 0.96, d + 0.39, recess, d - 0.39);
  }
}

function pressPlant(mass, bricks, glass, decks, p, front, west) {
  const blue = FRONTAGE.studioPaint[0], pale = officeGlass[2];
  const shoulder = mix(p[11], p[12], 0.79), east = mix(p[6], p[5], 0.16);
  const alongVoss = depth => mix(p[13], p[14], depth / 91.91);
  const dockStart = alongVoss(24.07), dockEnd = alongVoss(31.67), back = alongVoss(59.59);
  // Bridge the recessed lights with a continuous slab and folded parapet cap.
  // Each exposed bay run gives the count, storeys, wide sash and entry flags.
  function wing(ring, height, tone, returns, bays) {
    const outline = [];
    around(mass, ring, (f, i) => {
      outline.push(ring[i]);
      const base = returns[i] ?? 0;
      if (base >= height) return;
      const { point, length: w, band } = f;
      const [count, floors, broad, entry] = bays[i] ?? [];
      if (count) steelBays(mass, bricks, glass, outline, f, tone, height, count, floors, broad, entry);
      else brickFace(bricks, point(0), point(w), height, tone, base, { rise: base });
      band(0, w, height - 0.28, height + 0.32, 0.06, tone, -0.28);
      band(-0.11, w + 0.11, height + 0.32, height + 0.46, 0.16, slate, -0.36);
      if (!base && !entry) band(0, w, 0, 0.32, 0.07, slate);
    });
    mass.block(outline, { top: height - 0.3, tone, edges: false });
    mass.block(ring, { base: height - 0.3, top: height, tone, roof: roofs[1], soffit: true, edges: false });
    roofSheets(decks, ring, height + 0.03, 0, 1.38);
  }

  // Keep the street end solid above a single low opening. The taller
  // blade steps down twice towards the broad factory windows.
  const blade = [p[9], west, shoulder, east, p[6], mix(p[6], p[7], 0.61), mix(p[9], p[8], 0.55)];
  wing(blade, 18.37, blue, { 0: top, 2: 14.46 }, { 1: [3, 4], 3: [2, 4] });
  const stair = face(mass, blade[5], blade[6]), mid = stair.length / 2;
  lights(glass, stair, mid - 1.41, mid + 1.41, 0.86, 1.97, 2, slate);
  stair.band(mid - 1.5, mid + 1.5, 0.71, 0.86, 0.18, cornice);

  wing([east, shoulder, p[12], p[13], dockStart, p[5]], 14.46, blue,
    { 0: 18.37, 4: 17.5 }, { 1: [2, 3], 3: [5, 3, true], 5: [6, 3, true] });
  wing([p[5], dockStart, dockEnd, p[2]], 17.5, blue,
    { 0: 14.46, 2: 18.25 }, { 1: [2, 4], 3: [1, 4, false, true] });
  pickupRoof(mass, decks, p);

  // The low roof wraps around the end of the taller block. Step the
  // back wall in at the two mapped jogs above the single-storey bays.
  const cut = mix(p[0], back, 0.42), heel = mix(p[16], p[17], 0.56);
  wing([p[2], dockEnd, back, cut, p[0], p[1]], 18.25, blue,
    { 0: 17.5, 2: 16.34, 3: 4.62 }, { 1: [6, 4], 4: [2, 4], 5: [3, 4] });
  stairLanding(mass, face(mass, cut, p[0]));
  wing([cut, back, p[14], p[15], p[16], heel], 16.34, pale,
    { 0: 18.25, 5: 4.62 }, { 1: [6, 4], 2: [3, 4], 4: [2, 4] });
  wing([p[0], cut, heel, ...p.slice(17)], 4.62, pale,
    { 0: 18.25, 1: 16.34 }, { 2: [2, 1, true], 3: [2, 1, true], 5: [2, 1, true] });
  const rear = face(mass, heel, cut);
  roofReturn(mass, glass, rear);
  extractors(rear, 3.28, 1.33, 4.62, 3);
  extractors(rear, 15.62, 1.33, 4.62, 4);
  extractors(face(mass, p[5], east), 5.3, -4.36, 14.46, 4);
  extractors(face(mass, p[1], p[2]), 4.2, -13.72, 18.25, 5);
  extractors(rear, 7.1, -3.26, 16.34, 5);
  roofRoom(mass, front.rect(1.94, 9.34, -70.16, -80.25), 18.25, 21.12, blue);
  roofRoom(mass, front.rect(23, 34, -107.3, -119), 16.34, 18.48, pale);
}

export function pilotPlace(mass, bricks, limestone, glass, decks, { ring: p }) {
  const west = mix(p[11], p[12], 0.483);
  // Taper the return to leave the full diagonal public walk clear
  // where it turns off Brambleton towards the press entrance.
  const corner = mix(p[10], p[11], pressEntry.cornerCut);
  const office = [corner, p[11], west, p[9]];
  const f = face(mass, corner, p[11]), mid = f.length / 2;
  // Keep the silhouette on the mapped corners. Pull the core back to
  // clear the reveals and cut the threshold right through the plinth.
  const outer = [f.point(0.55, -0.52), f.point(f.length - 0.55, -0.52),
    mix(west, p[9], 0.016), mix(p[9], west, 0.016)];
  const { half, depth } = pressEntry;
  const notch = [f.point(mid - half, -0.52), f.point(mid - half, -depth),
    f.point(mid + half, -depth), f.point(mid + half, -0.52)];
  mass.block([outer[0], ...notch, ...outer.slice(1)], { top: 5.48, tone: recess, edges: false });
  mass.block(outer, { base: 5.48, top, tone: stone, roof: roofs[0], edges: false });
  stoneWall(mass, limestone, glass, f, [3, 3, 3, 3, 3], true);
  stoneWall(mass, limestone, glass, face(mass, p[11], west), [3, 4, 1], false);
  stoneWall(mass, limestone, glass, face(mass, p[9], corner), [1, 4, 3], false);
  entrance(mass, glass, f);
  // Broad setback penthouse and the narrow mast on the centre pier.
  roofSheets(decks, office, 19.88, 0);
  roofRoom(mass, f.rect(mid - 4.9, mid + 4.9, -4.3, -11.8), top, 23.1, stone);
  roofRoom(mass, f.rect(mid - 4.65, mid + 4.65, -11.8, -16.3), top, 22.35, precast);
  f.band(mid - 0.07, mid + 0.07, 19.85, 29.16, -0.26, silver, -0.4);
  pressPlant(mass, bricks, glass, decks, p, f, west);
}

// Cut the jambs into the footprint, then close the wall under the sills.
// Carry the bond through each spandrel without papering over the reveals.
function annexWall(mass, bricks, outline, a, b, tone, scale, openings) {
  const { point, length, band } = face(mass, a, b);
  const skin = (l, r, low, high) => brickFace(bricks, point(l), point(r), high, tone, low,
    { scale, offset: l, rise: low });
  const head = 3.72;
  let start = 0;
  outline.push(a);
  for (const [l, r, sill, depth, glaze, lintelHeight = head, splay = 0] of openings) {
    skin(start, l, 0, head);
    const left = point(l + splay, -depth), right = point(r - splay, -depth);
    outline.push(point(l), left, right, point(r));
    if (sill) {
      band(l, r, 0, sill, 0, tone, -depth);
      skin(l, r, 0, sill);
      band(l - 0.05, r + 0.05, sill - 0.11, sill, 0.12, cornice, -depth);
    }
    if (lintelHeight < head) {
      band(l, r, lintelHeight, head, 0, tone, -depth);
      skin(l, r, lintelHeight, head);
    }
    if (splay) {
      brickFace(bricks, point(l), left, lintelHeight, cornice, 0, { scale });
      brickFace(bricks, right, point(r), lintelHeight, cornice, 0, { scale });
    }
    glaze(face(mass, left, right), sill, lintelHeight);
    start = r;
  }
  skin(start, length, 0, head);
}

// The return on Magazine Lane is a storey taller than the workshop.
// Keep the footprint at grade, stepping the upper wall back above
// the blue roof. Group the steel sash between full-height brick piers.
function annexReturn(mass, bricks, glass, decks, p, cut) {
  const lower = [cut, p[3], p[4], p[5], p[0]];
  const lane = face(mass, p[0], cut);
  const upper = [lane.point(lane.length - 2.45), mix(p[4], p[5], .12), p[5], p[0]];
  const ledge = 4.96, roof = 8.38;
  mass.block(lower, { top: ledge, tone: stone, roof: roofs[1], edges: false });
  mass.block(upper, { base: ledge, top: roof, tone: stone, roof: roofs[1], edges: false });
  roofSheets(decks, [cut, p[3], p[4], upper[1], upper[0]], ledge + .03, 0);
  roofSheets(decks, upper, roof + .03, 0);

  function bays({ point, band, length }, bottom, top, n, door) {
    const pitch = (length - .88) / n;
    brickFace(bricks, point(0), point(length), top, stone, bottom, { rise: bottom });
    for (let j = 0; j < n; j++) {
      const a = .44 + pitch * j, l = a + .44, r = a + pitch - .44;
      const sill = j === door ? 0 : bottom + (bottom ? .57 : 1.12);
      const head = top - (bottom ? .52 : 1.23);
      // A continuous dark reveal beneath the soldier course holds
      // the outer casements, with the high transoms on a common line.
      const bay = face(mass, point(l, .04), point(r, .04));
      lights(glass, bay, 0, r - l, sill, head, 3, slate, j);
      band(l, r, head - .67, head - .58, .17, slate);
      for (const x of [l, r]) band(x - .048, x + .048, sill, head, .195, lintel);
      if (sill) band(l - .13, r + .13, sill - .14, sill, .23, cornice);
      else bay.band(0, r - l, 0, .23, .13, silver);
      band(l - .13, r + .13, head, head + .17, .21, cornice);
    }
    for (let k = 0; k <= n; k++) {
      const t = .44 + k * pitch;
      band(t - .31, t + .31, bottom, top, .21, stone);
      brickFace(bricks, point(t - .31, .21), point(t + .31, .21), top, stone, bottom, { rise: bottom });
    }
    band(0, length, top - .22, top, .26, lintel, -.25);
  }
  // Align the two floors along the lane and lot, leaving the short
  // shoulders at the step solid. The rear court has a loading entry.
  for (const [main, end] of [
    [face(mass, p[0], upper[0]), face(mass, upper[0], cut)],
    [face(mass, upper[1], p[5]), face(mass, p[4], upper[1])],
  ]) {
    bays(main, 0, ledge, 4);
    bays(main, ledge, roof, 4);
    brickFace(bricks, end.point(0), end.point(end.length), ledge, stone, 0, { scale: 1 });
    end.band(0, end.length, ledge - .22, ledge + .11, .26, lintel, -.27);
  }
  const back = face(mass, p[5], p[0]);
  bays(back, 0, ledge, 5, 2);
  bays(back, ledge, roof, 5);
  bays(face(mass, upper[0], upper[1]), ledge, roof, 5);

  // Return the high parapet round the two exposed corners. The plant
  // sits behind a lower bank of louvres, clear of the setback deck.
  around(mass, upper, ({ length, band }, i) => {
    const high = i === 0 ? roof + .68 : roof + .32;
    band(0, length, roof, high, .1, stone, -.32);
    band(-.07, length + .07, high, high + .14, .19, slate, -.37);
  });
  const bank = lane.rect(3.4, 12.8, -3.6, -16.8);
  mass.block(bank, { base: roof, top: 9.97, tone: slate, roof: roofs[1] });
  around(mass, bank, ({ length, band }) => {
    for (let j = 0; j < 6; j++) {
      const y = roof + .18 + j * .215;
      band(0, length, y, y + .096, .11, silver);
    }
    band(-.11, length + .11, 9.86, 10.03, .17, cornice, -.23);
  });
  const hood = lane.rect(4, 10.2, -4.22, -12.86);
  roofRoom(mass, hood, 9.46, 11.35, silver);
  roofSheets(decks, hood, 11.38, 0);
}

// Shared by the limestone jambs and the splayed pavement below.
export const annexEntry = { left: 11.24, right: 14.02, depth: 1.58, splay: .59 };

// The Brambleton annex has a single display bay at the lane end,
// a splayed doorway and two high picture windows towards the press.
export function pilotAnnex(mass, bricks, limestone, glass, decks, { ring: p }) {
  const { left, right, depth, splay } = annexEntry;
  const cut = mix(p[1], p[0], 0.6);
  const f = face(mass, p[1], p[2]);
  const { point, band, length: w } = f;
  const outline = [p[1], p[2], p[3], cut];
  const lower = [];
  const display = (bay, sill, head) => {
    lights(glass, bay, 0, bay.length, sill, head, 6, lintel, 2);
    bay.band(0, bay.length, 2.54, 2.63, 0.14, lintel);
    for (let j = 1; j < 6; j++) {
      const t = j * bay.length / 6;
      bay.band(t - 0.044, t + 0.044, sill, head, 0.15, lintel);
    }
  };
  const door = (bay, sill, head) => {
    lights(glass, bay, 0, bay.length, sill, head, 2, lintel, 1);
    bay.band(0, bay.length, 0, 0.24, 0.08, silver);
    bay.band(0, bay.length, 2.32, 2.41, 0.1, lintel);
    for (const x of [0, bay.length / 2, bay.length]) {
      bay.band(x - .042, x + .042, 0, 2.32, .14, silver);
    }
  };
  const picture = (bay, sill, head) => lights(glass, bay, 0, bay.length, sill, head, 1, recess, 1);
  annexWall(mass, limestone, lower, p[1], p[2], precast, 7, [
    [1.76, 10.14, 0.44, 0.56, display], [left, right, 0, depth, door, 3.32, splay],
    [15.1, 17.82, 1.76, 0.42, picture], [19.47, 21.96, 1.76, 0.42, picture],
  ]);
  for (const [a, b] of [[0, left], [right, w]]) {
    band(a, b, 0, 0.23, 0.046, slate);
    band(a, b, 0.23, 0.29, 0.065, FRONTAGE.patina);
  }
  // The high, narrow lights in the blue returns sit well back from
  // the stone corners. The coping drops behind the level street front.
  function blueWall(a, b, centres, west) {
    const side = face(mass, a, b);
    const holes = centres.map(t => [t - 0.56, t + 0.56, 2.05, 0.27, picture]);
    annexWall(mass, bricks, lower, a, b, officeGlass[2], 1, holes);
    // Carry the limestone around the corner into the blue brick.
    // The workshop lights sit in a lower band below the coping.
    const start = west ? 1.34 : 0, end = west ? side.length : side.length - 1.34;
    const [left, right] = west ? [0, start] : [end, side.length];
    side.band(left, right, .23, 5.93, .073, precast, -.46);
    brickFace(limestone, side.point(left, .073), side.point(right, .073), 5.93, precast, .23, { scale: 7 });
    side.band(left, right, 5.93, 6.04, .14, cornice, -.5);
    brickFace(bricks, side.point(start), side.point(end), 4.96, officeGlass[2], 3.72, { rise: 3.72, offset: start });
    side.band(start, end, 0, .31, .085, slate);
    side.band(start, end, 3.72, 3.91, .12, FRONTAGE.paint[4]);
    for (const t of centres) {
      const l = t - .86, r = t + .86;
      side.band(l, r, 1.76, 1.93, .16, cornice);
      for (const u of [l, r - .23]) {
        side.band(u, u + .23, 1.93, 3.72, .12, FRONTAGE.paint[4]);
      }
    }
    // Stop the metal cap at the inside edge of the stone parapet.
    side.band(start, end, 4.96, 5.19, 0, officeGlass[2], -0.29);
    side.band(start, end, 5.19, 5.3, 0.08, slate, -0.31);
  }
  blueWall(p[2], p[3], [5, 10, 15, 20], true);
  lower.push(p[3]);
  blueWall(cut, p[1], [3, 10, 17], false);
  mass.block(lower, { top: 3.72, tone: recess, edges: false });
  mass.block(outline, { base: 3.72, top: 4.96, tone: officeGlass[2], soffit: true, roof: roofs[1] });
  roofSheets(decks, outline, 4.99, 0);
  // A projecting stone head spans the display. Leave a shadow joint
  // at the transoms and fold the deeper centre bay over the entry.
  band(0, w, 3.72, 3.87, .075, slate, -.59);
  const l = left - .45, r = right + .45;
  for (const [a, b, depth, height] of [[0, l, .2, 5.93], [l, r, .39, 6.27], [r, w, .2, 5.93]]) {
    band(a, b, 3.87, height, depth, precast, -.45);
    brickFace(limestone, point(a, depth), point(b, depth), height, precast, 3.87, { scale: 7, offset: a, rise: 3.87 });
    band(a, b, 3.87, 4.01, depth + .07, cornice);
    band(a, b, height, height + .11, depth + .06, cornice, -.45);
  }
  for (const a of [l, right]) {
    band(a, a + .45, .29, 3.87, .19, precast);
    brickFace(limestone, point(a, .19), point(a + .45, .19), 3.87, precast, .29, { scale: 7, offset: a, rise: .29 });
  }

  annexReturn(mass, bricks, glass, decks, p, cut);
}
