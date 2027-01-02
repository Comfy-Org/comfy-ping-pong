import { curvedBands, curvedDisplay, shopHead, shutter } from './BoulevardShops.js';
import { endGable, factoryLight, monitorLight, shopJoinery, yardBay } from './BoulevardTrim.js';
import { FRONTAGE } from '../materials.js';
import { distantFront, edgeFrame } from './Frontage.js';
import { brickFace, canopy, face, lights, sash, windowBay } from './StreetFront.js';
import { boulevardDoors, chapelLight, curvedCourse, display, loadingBay, shopHeight, steelSash, workshopLayout } from './SouthShops.js';
import {
  boulevardSash, courtGable, courtGutter, courtOutlet, courtSash, rainPipe, rowEntry, screenPair,
} from './SouthRows.js';
import { setback, stairDirection, stairEntry } from './SouthStairs.js';
import { rowDoors } from './YoungTerrace.js';

const { bronze, slate, stone, cornice, lintel, precast, masonry, recess, patina, windows, sky } = FRONTAGE;
const courtPaint = [slate, patina, bronze, FRONTAGE.stationBrick];

// Some retained OSM outlines extend past the survey circle. Fit the
// bays between its intersections with each wall, allowing for the trim.
export function interval(a, b) {
  const { length, point } = edgeFrame(a, b);
  if (length < 0.38) return;
  const mid = (a[0] * (a[0] - b[0]) + a[1] * (a[1] - b[1])) / length;
  const reach = Math.sqrt(Math.max(0, 619.45 ** 2 - Math.hypot(...point(mid)) ** 2));
  const start = Math.max(0, mid - reach), end = Math.min(length, mid + reach);
  if (end - start < 0.38) return;
  return { start, end, length, point };
}

function span(mass, a, b) {
  const run = interval(a, b);
  if (!run) return;
  const { point, start, end } = run;
  return { ...run, wall: face(mass, point(start), point(end)) };
}

// Both halves of each pair open onto the same branch off the court
// walk. The hoods span the landing without columns in the walking line.
function pair(mass, glass, f, x, seed) {
  const { panel, band, rect, point } = f;
  const paint = courtPaint[seed % courtPaint.length];
  rowEntry(mass, f, x, true, paint);
  band(x - 1.49, x + 1.49, 0, 0.065, 0.44, cornice);
  band(x - 1.48, x + 1.48, 2.51, 2.66, 0.19, precast);
  band(x - 0.11, x + 0.11, 0.07, 2.51, 0.12, lintel);
  for (const sign of [-1, 1]) {
    const t = x + sign * 0.69;
    panel(t - 0.58, t + 0.58, 0.05, 2.51, lintel, 0.065);
    panel(t - 0.5, t + 0.5, 0.06, 2.46, paint, 0.083);
    panel(t - 0.42, t + 0.42, 1.02, 2.33, precast, 0.094);
    glass.panel(point(t - 0.38), point(t + 0.38), 1.06, 2.29, windows[seed % 3], 0.105, sky);
  }
  band(x - 1.65, x + 1.65, 2.66, 2.77, 1.13, lintel);
  band(x - 1.69, x + 1.69, 2.77, 2.81, 1.17, slate);
  mass.loft(rect(x - 1.69, x + 1.69, 1.17, 0), rect(x - 0.83, x + 0.83, 0.14, 0),
    2.81, 3.38, slate, { cap: true });
  // The folded seams run straight down the front slope between the hips.
  for (const u of [x - 0.62, x, x + 0.62]) {
    const fold = d => rect(u - 0.017, u + 0.017, d + 0.028, d - 0.012);
    mass.loft(fold(1.17), fold(0.14), 2.81, 3.38, windows[1]);
  }
}

// The short boulevard rows have a stair at each end. Keep the
// original eaves and door axes while cutting both storeys back
// behind the brick piers, as on the adjacent Nicholson courts.
export function boulevardWalls(mass, glass, bricks, walls, tone, top, id) {
  const outline = [];
  const shell = { bricks, outline, tone };
  walls.forEach((a, i) => {
    const wall = face(mass, a, walls[(i + 1) % walls.length]);
    outline.push(a);
    if (i % 2) rowWall(mass, glass, { wall, start: 0, length: wall.length }, i, top, id, shell);
    else stairFront(mass, glass, wall, stairDirection(id), shell, top);
  });
  mass.block(outline, { top, tone, roof: slate, edges: false });
}

// Keep solid corners between the stair and the first window. The
// upper lights have different widths and sills from the lower pairs,
// so fit the brick courses separately above the porch lintel.
function boulevardBrick({ point, length: w, band }, { bricks, outline, tone }, openings, depth, top, corner = depth + 0.02) {
  outline.push(point(corner), point(corner, -depth), point(w - corner, -depth), point(w - corner));
  const lay = (l, r, base, high) => {
    band(Math.max(l, corner), Math.min(r, w - corner), base, high, 0, tone, -depth);
    brickFace(bricks, point(l), point(r), high, tone, base, { offset: w - r, rise: base });
  };
  let plinth = 0;
  for (const { l, r, sill, head } of openings) {
    if (sill) continue;
    band(plinth, l, 0, 0.38, 0.047, masonry[2]);
    for (const [a, b] of [[point(l), point(l, -depth)], [point(r, -depth), point(r)]]) {
      brickFace(bricks, a, b, head, tone, 0, { offset: 0 });
    }
    plinth = r;
  }
  band(plinth, w, 0, 0.38, 0.047, masonry[2]);
  for (const [low, high] of [[0, 2.66], [2.66, top]]) {
    let last = 0;
    for (const { l, r, sill, head } of openings) {
      if (sill < low || head > high) continue;
      lay(last, l, low, high);
      if (sill > low) lay(l, r, low, sill);
      if (head < high) lay(l, r, head, high);
      last = r;
    }
    lay(last, w, low, high);
  }
}

// The Nicholson street ends and both boulevard landings share a
// screened upper doorway. Only the side clear of the flight has a
// lower sash. Keep the wider Nicholson corner clear of the 0.42 m
// returns in the adjoining porch walls.
export function stairFront(mass, glass, f, direction, shell, top, nicholson = false) {
  const { length: w, point, band, panel } = f;
  const depth = 0.34, mid = w / 2;
  const back = face(mass, point(0, -depth), point(w, -depth));
  const door = stairEntry(mass, glass, f, back, direction);
  const openings = [door];
  band(door.l, door.r, door.sill - 0.07, door.sill + 0.008, 0, precast, -depth);
  const [width, h, lower, upper] = nicholson ? [1.91, 1.21, 1.16, 4.13] : [1.92, 1.08, 1.26, 4.19];
  for (const sign of [-1, 1]) {
    const x = w * (0.5 + sign * 0.307);
    const l = x - width / 2, r = x + width / 2;
    for (const y of sign === direction ? [lower, upper] : [upper]) {
      openings.push({ l, r, sill: y, head: y + h });
      sash(glass, back, x, width, y, y + h, 2);
      boulevardSash(back, x, y, width, h);
      courtSash(back, f, x, y, width, h);
      band(l - 0.08, r + 0.08, y - 0.13, y + 0.012, 0.17, cornice, -depth);
      band(l - 0.1, r + 0.1, y + h - 0.01, y + h + 0.14, 0.045, masonry[2], -depth);
    }
  }
  boulevardBrick(f, shell, openings.sort((a, b) => a.l - b.l), depth, top, nicholson ? 0.48 : depth + 0.02);
  for (const { l, r, sill, head } of openings) {
    brickFace(shell.bricks, point(l), point(l, -depth), head, shell.tone, sill, { rise: sill });
    brickFace(shell.bricks, point(r, -depth), point(r), head, shell.tone, sill, { rise: sill });
  }
  // Sloped blades under the gable, just above the landing hood.
  band(mid - 0.48, mid + 0.48, top + 0.17, top + 0.59, 0.092, lintel);
  panel(mid - 0.4, mid + 0.4, top + 0.23, top + 0.53, recess, 0.105);
  const blade = d => f.rect(mid - 0.39, mid + 0.39, d, d - 0.035);
  for (const y of [0.23, 0.33, 0.43]) mass.loft(blade(0.18), blade(0.119), top + y, top + y + 0.088, precast);
}

function rowWall(mass, glass, detail, i, top, id, shell) {
  const seed = id + i;
  const { wall: f, start, end, length } = detail;
  const { length: w, band, panel, point } = f;
  const boulevard = !!shell, depth = boulevard ? 0.34 : 0;
  const back = boulevard ? face(mass, point(0, -depth), point(w, -depth)) : f;
  const openings = [];
  const light = (t, y, width, h) => {
    const x = t - start, half = width / 2;
    if (x < half + 0.15 || x > w - half - 0.15) return;
    sash(glass, back, x, width, y, y + h, seed + Math.floor(t));
    if (width > 1) courtSash(back, f, x, y, width, h);
    if (boulevard) {
      openings.push({ l: x - half, r: x + half, sill: y, head: y + h });
      boulevardSash(back, x, y, width, h);
      band(x - half, x + half, y - 0.074, y, 0.15, lintel, -depth);
    }
    panel(x - half - 0.1, x + half + 0.1, y + h + 0.07, y + h + 0.24, masonry[2], 0.085);
    band(x - half - 0.12, x + half + 0.12, y - 0.17, y - 0.045, 0.18, cornice);
  };
  if (!boulevard) panel(0, w, 0.32, 0.43, stone, 0.045);
  if (i % 2) {
    band(0, w, top - 0.28, top - 0.1, 0.24, lintel);
    band(0, w, top - 0.1, top + (boulevard ? -0.05 : 0.04), 0.33, bronze, -0.15);
    // The paired landings stay at their original stations even though
    // the brick stops short of the two flights. Fit the outer windows
    // in the remaining space between each door and the new corner.
    const inset = boulevard ? setback : 0;
    const doors = rowDoors(length + 2 * inset).map(u => u - inset);
    const pitch = (length + 2 * inset) / doors.length;
    if (boulevard) courtGutter(mass, f, top);
    for (let i = 0; i <= doors.length; i++) {
      const a = 0.23 + i * (length - 0.46) / doors.length - start;
      if (a <= 0.13 || a >= w - 0.13) continue;
      if (boulevard) courtOutlet(mass, f, a, top);
      else rainPipe(f, a, top);
    }
    for (const [j, t] of doors.entries()) {
      const x = t - start;
      if (x > 1.7 && x < w - 1.7 && [-1.7, 1.7].every(d => Math.hypot(...f.point(x + d, 1.2)) < 620)) {
        pair(mass, glass, back, x, seed + j);
        if (boulevard) {
          openings.push({ l: x - 1.49, r: x + 1.49, sill: 0, head: 2.66 });
          screenPair(mass, back, x);
          band(x - 1.49, x + 1.49, 0, 0.065, 0.44, cornice, 0.44 - depth);
          band(x - 1.54, x + 1.54, 2.51, 2.66, 0.12, precast, -depth);
        }
      }
      for (const side of [-1, 1]) {
        if (boulevard) {
          const gap = side < 0 ? t : length - t;
          const u = t + side * Math.min(pitch * 0.32, gap - 1.33);
          light(u, 0.93, 1.81, 1.44);
          light(u, 3.91, 1.73, 1.51);
          light(t + side * 0.89, 4.06, 0.91, 1.36);
          continue;
        }
        light(t + side * pitch * 0.32, 0.99, 1.88, 1.63);
        light(t + side * pitch * 0.32, 4.26, 1.64, 1.65);
        light(t + side * 0.89, 4.37, 0.97, 1.48);
      }
    }
  } else {
    for (const u of [0.245, 0.755]) {
      light(length * u, 1.03, 1.68, 1.56);
      light(length * u, 4.23, 1.68, 1.56);
    }
    if (!start && end === length) courtGable(mass, f, top);
  }
  if (boulevard) boulevardBrick(f, shell, openings.sort((a, b) => a.l - b.l), depth, top);
}

// Entrance wall first, then the shop returns. Service doors face the
// parking courts and the short, stepped workshop ends.
const shopFronts = new Map([
  [407401841, [9, 10]], [407401734, [16, 3, 7]], [407402634, [0, 3]],
  [407402631, [10, 1, 5, 9]], [407402789, [6]], [407401767, [5, 6]],
  [407403058, [2]], [407402639, [2, 3]], [407403049, [0]],
  [407247287, [1]], [407246516, [0, 3]],
]);
const loading = new Map([
  [407401841, boulevardDoors], [407402634, [4]], [407402631, [11]],
  [407403164, [1, 2]], [407401767, [2]], [407403049, [2, 3]],
]);

const glazedWorkshops = new Set([407401841, 407403164, 407401734, 407401767, 407402639, 407403049]);
const shopCount = width => Math.max(1, Math.round(width / 4.7));

// Paving uses the same centre bay, including the cut return at Salter.
// Only the first face has a door. The return keeps a full run of glass.
export function shopEntry({ ring, id }, side = 0) {
  const i = shopFronts.get(id)[side];
  const { point, start, end } = interval(ring[i], ring[(i + 1) % ring.length]);
  const n = shopCount(end - start), pitch = (end - start) / n;
  const x = side === 0 ? start + (Math.floor(n / 2) + 0.5) * pitch : null;
  return { edge: i, point, start, end, pitch, x };
}

// One long shop crosses the southern cutoff. Test both ends of each
// added bay, allowing for the projecting trim, including on the roof.
function southBay(f, x, half) {
  return Math.max(f.point(x - half)[1], f.point(x + half)[1]) < -355.45;
}

export function storefront(mass, glass, f, top, id, main, inset) {
  const { length: w, band } = f;
  const n = shopCount(w), pitch = w / n;
  const loopFront = id === 407402789 && main;
  const frame = loopFront || id === 407402631 || id % 2 === 0 ? bronze : slate;
  const high = shopHeight(top);
  const rounded = id === 407401734;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch, entry = main && j === Math.floor(n / 2);
    const l = x - pitch / 2 + 0.26, r = x + pitch / 2 - 0.26;
    const panes = Math.max(2, Math.round((r - l) / 1.26));
    if (southBay(f, x, pitch / 2)) {
      display(mass, f, id, l, r, high, frame, panes, entry, inset);
      if ((id === 407401767 && !entry) || loopFront ||
        [407403049, 407403058, 407402634, 407402639, 407401841, 407246516, 407247287].includes(id)) {
        shopJoinery(mass, f, l, r, high, frame, panes, entry, inset);
      }
      if ([407401734, 407402631, 407402634, 407402789, 407401767, 407402639, 407401841].includes(id)) {
        // On the setback corner only the lamps and corbels belong
        // on the projecting head. Leave the jambs behind the walk.
        shopHead(mass, inset?.headWall ?? f, x, pitch, top, id, entry && !inset?.headWall);
      }
    }
    if (entry && !inset) {
      const half = Math.min(0.97, (r - l) / 2);
      lights(glass, f, x - half, x + half, 0.055, high - 0.63, 2, frame, id);
      f.panel(x - 0.055, x + 0.055, 0.055, high - 0.63, frame, 0.105);
      if (x - half - l > 0.2) {
        lights(glass, f, l, x - half, 0.48, high - 0.63, 1, frame, id + 1);
        lights(glass, f, x + half, r, 0.48, high - 0.63, 1, frame, id + 1);
      }
    } else if (!entry) lights(glass, inset?.displayWall ?? f, l, r, 0.52, high - 0.63, panes, frame, id + j);
    lights(glass, f, l, r, high - 0.63, high, panes, frame, id + j + 2);
    band(l, r, high - 0.69, high - 0.56, 0.13, frame);
    if (entry && !rounded) {
      if (!inset) band(l, r, 0, 0.085, 0.22, precast);
      if (Math.hypot(...f.point(x, 0)) < 617) {
        canopy(mass, f, l - 0.16, r + 0.16, high - 0.29, high + 0.36, 1.23, id % 3 ? patina : slate);
      }
    } else if (!entry && !inset?.displayWall) band(l - 0.08, r + 0.08, 0.38, 0.54, 0.19, lintel);
    if (j) band(l - 0.45, l - 0.07, 0, high + 0.12, 0.16, rounded ? precast : masonry[2]);
  }
  band(0, w, high + 0.02, high + 0.21, 0.23, cornice);
  // The workshop and the inset corner shop build these with the masonry.
  if (top > 7 && id !== 407402639 && !inset) {
    const bays = Math.round(w / 3.14);
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * w / bays, width = w / bays * 0.69;
      windowBay(f, x, width, 4.74, top - 5.86, j, 0, 3);
      if (southBay(f, x, width / 2 + 0.11)) steelSash(f, x, width, 4.74, top - 5.86);
    }
  }
}

function workshop(mass, glass, wall, top, doors, id, f = wall) {
  const { panel } = f;
  const { count, pitch, half, head: h } = workshopLayout(wall.length, top, doors);
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * pitch;
    if (doors && pitch > 3.32) {
      if (id === 407401841 || southBay(f, x, half + 0.18)) {
        loadingBay(f, x, half, h, wall);
        if ([407401841, 407402631, 407402634, 407403049, 407401767, 407403164].includes(id)) shutter(f, x, half, h);
      }
      panel(x - half, x + half, 0.03, h, bronze, 0.06);
      panel(x - half + 0.12, x + half - 0.12, 0.06, h - 0.12, cornice, 0.08);
      for (let y = 0.59; y < h - 0.29; y += 0.53) panel(x - half + 0.12, x + half - 0.12, y, y + 0.04, slate, 0.1);
      for (const sign of [-1, 1]) {
        const c = x + sign * half * 0.43;
        panel(c - half * 0.36, c + half * 0.36, 1.21, 1.57, recess, 0.11, windows[1]);
      }
      wall.band(x - half - 0.14, x + half + 0.14, h, h + 0.21, 0.2, precast);
    } else if (glazedWorkshops.has(id)) {
      yardBay(mass, glass, f, x, pitch, top, j);
    } else {
      const y = Math.min(1.64, top * 0.38);
      const height = Math.min(1.76, top - y - 0.89);
      windowBay(f, x, pitch * 0.68, y, height, j, 0, 3);
      if (southBay(f, x, pitch / 2)) steelSash(f, x, pitch * 0.68, y, height);
      if (top > 7) windowBay(f, x, pitch * 0.68, 4.78, top - 5.76, j + 1, 0, 3);
    }
    if (j) wall.band(j * pitch - 0.14, j * pitch + 0.14, 0.16, top - 0.35, 0.15, masonry[2]);
  }
}

function chapelWindows(mass, f) {
  const w = f.length;
  const n = Math.max(1, Math.round(w / 3.42));
  for (let j = 0; j < n; j++) {
    const x = w / n * (j + 0.5), r = Math.min(w / n * 0.27, 0.81);
    chapelLight(mass, f, x, r);
  }
}

export function southFronts(mass, glass, ring, id, top, row, entry) {
  const runs = ring.map((p, i) => span(mass, p, ring[(i + 1) % ring.length]));
  runs.forEach((detail, i) => {
    if (!detail) return;
    if (row) return rowWall(mass, glass, detail, i, top, id);
    const mitre = id === 407402634 || id === 407403164 || id === 407401734 ||
      id === 407246516 || id === 407403058 || id === 407402639;
    const f = mitre ? { ...detail.wall, band: curvedBands(mass, runs, i) } : detail.wall;
    const { length: w, band } = f;
    if (id === 407403049 && (i === 0 || i === 2)) endGable(mass, f, top);
    if (id === 407401734) {
      curvedCourse(f, entry?.displays[i]);
      curvedDisplay(glass, f, i);
      // Continuous contrasting courses wrap the curved shop corners.
      band(0, w, 3.77, 4.04, 0.34, patina);
    }
    if (id === 407403164) {
      // Carry the coping around the higher lane faces and step it
      // down to the parking side. Leave a dark flashing line below.
      const lip = top + (i === 1 || i === 2 ? 0.51 : 0.18);
      band(0, w, top - 0.22, lip, 0, masonry[2], -0.26);
      band(0, w, lip, lip + 0.058, 0.086, bronze, -0.3);
      band(0, w, lip + 0.058, lip + 0.18, 0.142, precast, -0.34);
    } else {
      band(0, w, top - 0.44, top - 0.18, 0.18, cornice);
      band(0, w, top - 0.17, id === 407403058 ? top : top + 0.09, 0.28, lintel, -0.21);
    }
    if (id === 407403058) band(0, w, top - 0.224, top - 0.17, 0.239, bronze);
    if (entry?.windows?.includes(i)) return;
    // The Granby return already has recessed steel lights between its piers.
    if (w < 2.45 || (id === 407402634 && i === 2)) return;
    const fronts = shopFronts.get(id);
    if (id === 407246519) {
      if (!entry.cuts[i]) chapelWindows(mass, f);
    } else if (fronts?.includes(i)) {
      const inset = entry?.displays?.[i] ?? (entry?.edge === i ? entry : null);
      storefront(mass, glass, f, top, id, fronts[0] === i, inset);
    } else {
      const back = entry?.loading?.[i] ?? (entry?.edge === i ? entry.back : undefined);
      workshop(mass, glass, f, top, loading.get(id)?.includes(i), id, back);
    }
  });
  // Keep the distant treatment only on the outer portions of cut faces.
  if (runs.some(s => !s || s.start || s.end < s.length)) {
    distantFront(mass, { ring, id, top }, 0, (i, j) => {
      const s = runs[i];
      if (!s) return false;
      const bay = s.length / Math.round(s.length / 5.5);
      return (j + 1) * bay > s.start && j * bay < s.end;
    });
  }
}

// The five steel lights above the four shop bays sit between projecting
// piers. Carry the running bond around the cheeks below the coping.
export function shopMonitor(mass, glass, bricks, f, base, top, tone, count, cuts) {
  const { point, band, length } = f;
  const pitch = length / count, depth = 0.21;
  for (let j = 0; j <= count; j++) {
    const u = j * pitch, l = Math.max(0, u - 0.24), r = Math.min(length, u + 0.24);
    const a = point(l, depth), b = point(r, depth);
    band(l, r, base, top - 0.26, depth, tone);
    brickFace(bricks, point(l), a, top - 0.26, tone, base, { offset: length - l });
    brickFace(bricks, a, b, top - 0.26, tone, base, { offset: length - r });
    brickFace(bricks, b, point(r), top - 0.26, tone, base, { offset: length - r - depth });
    band(l, r, base + 0.03, base + 0.18, 0.245, lintel);
    if (j === count) break;
    const x = u + pitch / 2, width = pitch - 0.76;
    if (cuts) cuts.push(...monitorLight(mass, glass, bricks, f, x, width, base, top, tone, j));
    else factoryLight(mass, glass, f, x, width, base + 0.34, top - base - 0.86, j, true);
  }
}

export function upperLights(mass, glass, ring, base, top, id, bricks, tone, cuts) {
  const stepped = id === 407402631 || id === 407401767;
  const piers = !!cuts || stepped;
  ring.forEach((p, i) => {
    cuts?.push(p);
    const f = span(mass, p, ring[(i + 1) % ring.length])?.wall;
    if (!f) return;
    const { length: w, band } = f;
    band(0, w, top - 0.26, top, 0.22, lintel, -0.14);
    if (piers) {
      // The rectangular monitors have piers on every face.
      // Turn each projecting corner once, including the sill course.
      band(-0.21, 0, base, top - 0.26, 0.21, tone);
      band(-0.245, 0, base + 0.03, base + 0.18, 0.245, lintel);
      band(-0.22, 0, top - 0.26, top, 0.22, lintel);
      if (!stepped) band(-0.28, 0, top, top + 0.15, 0.28, slate);
      brickFace(bricks, f.point(-0.21, 0.21), f.point(0, 0.21), top - 0.26, tone, base, { offset: w });
      brickFace(bricks, f.point(-0.21), f.point(-0.21, 0.21), top - 0.26, tone, base, { offset: 0 });
    }
    // Close the gap between the coping and the raised roof deck.
    if (!stepped) band(0, w, top, top + 0.15, 0.28, slate, -0.18);
    if (w < 2.4) return;
    const n = Math.max(1, Math.round(w / 3.89));
    if (piers) return shopMonitor(mass, glass, bricks, f, base, top, tone, n, cuts);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n, width = w / n - 0.56, h = top - base - 0.86;
      if (glazedWorkshops.has(id)) {
        factoryLight(mass, glass, f, x, width, base + 0.34, h, j, true);
        continue;
      }
      windowBay(f, x, width, base + 0.34, h, j, 0.02, 3);
      if (southBay(f, x, width / 2 + 0.11)) steelSash(f, x, width, base + 0.34, h);
    }
  });
}
