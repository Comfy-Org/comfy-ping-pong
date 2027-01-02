import { WALK } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { airBank } from './EastRoofs.js';
import { STREET } from './Podium.js';
import {
  reunionBrick, reunionCorner, reunionEntry, reunionHead,
  reunionPanelDepth, reunionPanels, reunionPanelTop, reunionReturn,
} from './Reunion.js';
import { balcony, brickFace, face, lights } from './StreetFront.js';
import { originFronts } from './WoodCorner.js';
import { roofSheets } from './parts.js';

const { slate, lintel, masonry, recess, silver, roofs, tires, precast } = FRONTAGE;

const reunionId = 1390753082;
export const isKindred = id => id === reunionId || id === 1390753080;

export function kindredFootprint({ id, ring }) {
  // The surveyed lot line overlaps the Wood Street walk. Set the
  // walls and the camera collision strips behind its southern edge.
  if (id === reunionId) {
    return ring.map(([x, z], i) => i < 2 ? [x + 0.51, z + 1.78] : [x, z]);
  }
  // Cut both wings of Origin Circle where they continue beyond the map.
  const cut = (a, b) => {
    const x = WALK.maxX - 1;
    return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  };
  const [u, v] = ring[9], [x, z] = ring[10];
  return [cut(ring[0], ring[1]), ...ring.slice(1, 9), [u + 0.12, v + 0.64], [x, z + 1.06], cut(ring[10], ring[11])];
}

// Widths run in metres around the OSM outline. The brick piers stand
// forward of the balcony stacks. Keep their ground floors on the lot line.
export function kindredElevation({ mass, brick, formwork }, glass, a, b, reunion, groups, detailBay) {
  const f = face(mass, a, b);
  // Finish, tint, projection above the walk and parapet height.
  const bays = {
    porch: [formwork, recess, 0, 13.95],
    entry: [formwork, recess, 0, 14.5],
    panel: reunion ? [formwork, slate, reunionPanelDepth, reunionPanelTop] : [formwork, lintel, 0.38, 14.18],
    buff: [brick, masonry[3], 0.62, 14.38],
    brick: [brick, masonry[0], 0.62, 14.38],
  };
  let start = 0;
  for (const [end, type, count = 1] of groups) {
    const stop = end || f.length;
    // The glazed corner and the two inset portals span complete bays.
    if (reunion && (type === 'corner' || type === 'entry')) {
      start = stop;
      continue;
    }
    if (reunion && type === 'brick') {
      reunionBrick(mass, brick, glass, face(mass, f.point(start), f.point(stop)), count);
      start = stop;
      continue;
    }
    const porch = type === 'porch', entry = type === 'entry';
    const metal = reunion && type === 'panel';
    const [wall, tone, depth, top] = bays[type];
    const upper = type === 'brick' ? 10.4 : top;
    const section = d => face(mass, f.point(start, d), f.point(stop, d));
    const grade = section(0), high = depth ? section(depth) : grade;
    const skin = (parts, y, h, d, color) => brickFace(parts, f.point(start, d), f.point(stop, d), h, color, y, { rise: y });

    const pitch = (stop - start) / count;
    const width = Math.min(pitch - 0.82, reunion ? 3.16 : 2.07);
    skin(reunion ? brick : wall, 0, 3.68, 0, reunion ? masonry[2] : tone);
    if (metal) {
      reunionPanels(mass, formwork, glass, grade, count, width, Math.floor(start));
    } else {
      if (depth) f.band(start, stop, 3.68, upper, depth, tone, -0.04);
      skin(wall, 3.68, upper, depth, tone);
    }
    if (upper < top) {
      f.band(start, stop, upper, top, depth, lintel, -0.04);
      skin(formwork, upper, top, depth, lintel);
    }
    // Extend the parapets back over the roof so the changing heights
    // read in profile from the transit concourse as well as along Wood.
    f.band(start, stop, 13.86, top, depth ? -0.01 : 0, tone, -1.26);
    const eave = reunion && porch ? 1.43 : upper < top ? 0.8 : 0.16;
    f.band(start, stop, top, top + 0.17, depth + eave, tires, -1.28);
    f.band(start, stop, top + 0.17, top + 0.24, depth + eave, roofs[2], -1.28);
    if (reunion) {
      f.band(start, stop, 3.53, 3.7, depth + 0.09, lintel);
      if (porch) {
        // A pale soffit runs out from the recessed doors to a folded
        // metal fascia, lower than the coping on the two flanking piers.
        f.band(start, stop, 13.53, 13.63, 1.45, lintel);
        f.band(start, stop, 13.63, top, 1.47, slate);
      }
    }
    if (!entry && !(porch && detailBay)) f.band(start, stop, 0.02, 0.39, 0.078, recess);

    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * pitch;
      detailBay?.(grade, high, x, pitch, width, type);
      for (let storey = 0; storey < (metal ? 1 : 4); storey++) {
        const y = storey ? 3.73 + (storey - 1) * 3.33 : 0;
        const facade = storey ? high : grade;
        const seed = Math.floor(start) + i * 5 + storey;
        if (!storey && entry) {
          lights(glass, facade, x - pitch / 2 + 0.23, x + pitch / 2 - 0.23, 0.05, 3.48, 4, tires, seed);
          facade.band(x - pitch / 2, x + pitch / 2, 3.28, 3.51, 2.12, slate);
          continue;
        }
        const l = x - width / 2, r = x + width / 2;
        const sill = y + (porch || entry ? 0.16 : storey ? 0.7 : 0.98);
        const head = y + (storey ? 2.68 : 3.04);
        const panes = width > 2.8 ? 3 : 2;
        facade.panel(l - 0.09, r + 0.09, sill - 0.08, head + 0.09, metal ? silver : tires, 0.034);
        lights(glass, facade, l, r, sill, head, panes, tires, seed);
        facade.panel(l, r, sill + 0.61, sill + 0.68, tires, 0.089);
        if (reunion && !porch) {
          facade.band(l - 0.08, r + 0.08, sill - 0.1, sill, 0.15, precast);
          if (metal && !i) facade.panel(0, stop - start, head + 0.1, head + 0.17, silver, 0.048);
        }
        if (storey && porch) {
          balcony(f, start + x, pitch - 0.32, y, 1.18);
          if (reunion) f.band(start + 0.08, stop - 0.08, y - 0.2, y, 1.32, slate, 1.26);
        }
      }
    }
    start = stop;
  }
}

// A lower stair head sits behind the parapet on the rear wing.
function crowns(mass, decks, { rect }) {
  // One broad eave folds round the diagonal face over the crossing.
  const cap = [[381.73, 8.15], [394.36, 6.17], [394.46, 20.98],
    [391.75, 21.02], [382.99, 16.42]];
  mass.block(cap, { base: 14.39, top: 14.72, tone: tires, soffit: true });
  roofSheets(decks, cap, 14.74, 0);
  const stair = rect(14, 20.4, -5.1, -10.6);
  mass.block(stair, { base: 13.88, top: 15.75, tone: slate, roof: roofs[2] });
  roofSheets(decks, stair, 15.77, 0);
}

// The pale single-ply roof continues across the cut between the
// street block and the three wings surrounding the parking court.
export function originDeck(decks, ring, axis = 0) {
  roofSheets(decks, ring, 13.92, axis, 2.38);
}

// Virginia Housing property profiles for Reunion Senior Living (Sykes
// study, p.87) and Origin Circle (Kindred study, p.143).
export function kindred(shops, building, glass, decks, shadows) {
  const { mass } = shops;
  const reunion = building.id === reunionId;
  const ring = kindredFootprint(building);
  // Keep the collision ring and roof continuous across the two landings.
  const portals = [];
  if (reunion) {
    for (const [i, x] of [[0, 20.24], [4, 21.86]]) {
      portals[i] = reunionEntry(mass, glass, face(mass, ring[i], ring[i + 1]), x);
    }
  }
  const walls = reunion ? ring.flatMap((p, i) => [p, ...(portals[i]?.inset ?? [])])
    : originFronts(shops, glass, ring);
  mass.block(walls, { top: 13.9, tone: slate, roof: roofs[1], edges: false });
  if (reunion) roofSheets(decks, ring, 13.92, 0, 1.85);
  else originDeck(decks, ring, 9);
  // Each group ends at a distance along this edge (0 for the far
  // corner), with a finish and the number of window bays to fit.
  const side = (i, ...groups) => {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const [x, z] = a, [u, v] = b;
    shadows.pad((x + u) / 2, STREET, (z + v) / 2, Math.hypot(u - x, v - z),
      0.18, Math.atan2(z - v, u - x), 0.58);
    if (groups.length) kindredElevation(shops, glass, a, b, reunion, groups);
  };
  if (reunion) {
    const corner = reunionCorner(mass, glass, decks, ring);
    const wood = portals[0], rear = portals[4];
    side(0, [corner.wood, 'corner'], [14.36, 'brick'], [wood.left, 'porch'], [wood.right, 'entry'],
      [29.4, 'brick'], [32.7, 'porch'], [39.3, 'brick'], [0, 'panel']);
    side(1, [7.5, 'panel', 2], [12.6, 'brick'], [16, 'porch'], [25.6, 'brick'], [29, 'porch'], [0, 'brick']);
    side(2, [5.9, 'panel'], [0, 'brick']);
    side(3, [8.6, 'brick'], [12.4, 'porch'], [0, 'panel', 2]);
    side(4, [8.2, 'brick'], [11.36, 'porch'], [rear.left, 'brick'], [rear.right, 'entry'],
      [32.1, 'brick'], [35.3, 'porch'], [43.6, 'brick'], [0, 'panel']);
    side(5, [8, 'panel', 2], [11.8, 'porch'], [0, 'brick', 2]);
    side(6, [10, 'brick'], [0, 'panel']);
    side(7, [8.2, 'panel', 2], [0, 'brick', 2]);
    side(8, [9, 'brick'], [13, 'porch'], [0, 'panel', 2]);
    side(9, [corner.drive, 'brick'], [0, 'corner']);
    // Match the two folded panel corners across the block.
    for (const i of [1, 5]) reunionReturn(shops, ring, i, reunionPanelTop, true);
    // Both ends of the service court turn through solid brick.
    reunionReturn(shops, ring, 3, 14.42);
    reunionReturn(shops, ring, 6, 14.68);
    const front = face(mass, ring[0], ring[1]);
    reunionHead(mass, decks, front);
    // Low paired units sit back from the parapets on both wings.
    for (const x of [16, 33]) airBank(mass, front, x, 5.6, 13.92, 2);
    airBank(mass, face(mass, ring[4], ring[5]), 12.6, 8.2, 13.92, 2);
  } else {
    side(0, [0, 'brick', 2]);
    // The recessed fronts already have walls. Retain their ground shadows.
    for (let i = 1; i < 10; i++) side(i);
    side(10, [8.4, 'brick', 2], [0, 'buff', 2]);
    crowns(mass, decks, face(mass, ring[9], ring[10]));
  }
}
