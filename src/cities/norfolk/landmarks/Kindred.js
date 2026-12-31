import { WALK } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { balcony, brickFace, face, lights } from './StreetFront.js';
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
  const red = reunion ? masonry[2] : masonry[0];
  // Finish, tint, projection above the walk and parapet height.
  const bays = {
    porch: [formwork, recess, 0, 13.95],
    entry: [formwork, recess, 0, 14.5],
    corner: [formwork, slate, 0.96, 14.18],
    panel: [formwork, reunion ? slate : lintel, 0.38, 14.18],
    buff: [brick, masonry[3], 0.62, 14.38],
    brick: [brick, red, 0.62, reunion ? 14.94 : 14.38],
  };
  let start = 0;
  for (const [end, type, count = 1] of groups) {
    const stop = end || f.length;
    const porch = type === 'porch', entry = type === 'entry', corner = type === 'corner';
    const panel = type === 'panel' || corner;
    const [wall, tone, depth, top] = bays[type];
    const upper = !reunion && type === 'brick' ? 10.4 : top;
    const section = d => face(mass, f.point(start, d), f.point(stop, d));
    const grade = section(0), high = depth ? section(depth) : grade;
    const skin = (parts, y, h, d, color) => brickFace(parts, f.point(start, d), f.point(stop, d), h, color, y, { rise: y });

    if (depth) f.band(start, stop, 3.68, upper, depth, tone, -0.04);
    skin(wall, 0, 3.68, 0, tone);
    skin(wall, 3.68, upper, depth, tone);
    if (upper < top) {
      f.band(start, stop, upper, top, depth, lintel, -0.04);
      skin(formwork, upper, top, depth, lintel);
    }
    // Extend the parapets back over the roof so the changing heights
    // read in profile from the transit concourse as well as along Wood.
    f.band(start, stop, 13.86, top, depth ? -0.01 : 0, tone, -1.26);
    const eave = corner || upper < top ? 0.8 : 0.16;
    f.band(start, stop, top, top + 0.17, depth + eave, tires, -1.28);
    f.band(start, stop, top + 0.17, top + 0.24, depth + eave, roofs[2], -1.28);
    if (reunion && !porch) f.band(start, stop, 3.62, 3.81, depth + 0.08, panel ? tires : lintel);
    if (!entry && !(porch && detailBay)) f.band(start, stop, 0.02, 0.39, 0.078, recess);

    const pitch = (stop - start) / count;
    if (corner && reunion) {
      for (const y of [3.73, 7.06, 10.39]) high.band(0, stop - start, y - 0.12, y + 0.06, 0.24, tires);
    }
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * pitch;
      const width = Math.min(pitch - 0.82, corner ? 3.55 : reunion ? 3.16 : 2.07);
      detailBay?.(grade, high, x, pitch, width, type);
      for (let storey = 0; storey < 4; storey++) {
        const y = storey ? 3.73 + (storey - 1) * 3.33 : 0;
        const facade = storey ? high : grade;
        const seed = Math.floor(start) + i * 5 + storey;
        if (!storey && (entry || corner)) {
          lights(glass, facade, x - pitch / 2 + 0.23, x + pitch / 2 - 0.23, entry ? 0.05 : 0.43, 3.48, 4, tires, seed);
          facade.band(x - pitch / 2, x + pitch / 2, 3.28, 3.51, entry ? 2.12 : 1.1, slate);
          continue;
        }
        const l = x - width / 2, r = x + width / 2;
        const sill = y + (porch || corner || entry ? 0.16 : storey ? 0.7 : 0.98);
        const head = y + (storey ? 2.68 : 3.04);
        const panes = width > 2.8 ? 3 : 2;
        facade.panel(l - 0.09, r + 0.09, sill - 0.08, head + 0.09, panel && reunion ? silver : tires, 0.034);
        lights(glass, facade, l, r, sill, head, panes, tires, seed);
        facade.panel(l, r, sill + 0.61, sill + 0.68, tires, 0.089);
        if (storey && porch) balcony(f, start + x, pitch - 0.32, y, 1.18);
      }
    }
    start = stop;
  }
}

// The high glazed corner and its oversailing roof at the west end of
// Reunion. A lower stair head sits behind the parapet on the rear wing.
function crowns(mass, glass, decks, f, reunion) {
  const { rect } = f;
  if (reunion) {
    const tower = rect(0.2, 7.72, -0.29, -7.4);
    mass.block(tower, { base: 13.88, top: 16.48, tone: slate });
    tower.forEach((a, i) => {
      const side = face(mass, a, tower[(i + 1) % tower.length]);
      lights(glass, side, 0.32, side.length - 0.32, 14.48, 16.23, 5, silver, i);
    });
    f.band(-1.05, 8.66, 16.48, 16.69, 1.14, precast, -8.6);
    f.band(-1.06, 8.67, 16.69, 16.92, 1.15, slate, -8.61);
    roofSheets(decks, rect(-1.06, 8.67, 1.15, -8.61), 16.94, 0);
  } else {
    // One broad eave folds round the diagonal face over the crossing.
    const cap = [[381.73, 8.15], [394.36, 6.17], [394.46, 20.98],
      [391.75, 21.02], [382.99, 16.42]];
    mass.block(cap, { base: 14.39, top: 14.72, tone: tires, soffit: true });
    roofSheets(decks, cap, 14.74, 0);
  }
  const stair = reunion ? rect(30, 37, -40, -45.8) : rect(14, 20.4, -5.1, -10.6);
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
  mass.block(ring, { top: 13.9, tone: slate, roof: roofs[1], edges: false });
  if (reunion) roofSheets(decks, ring, 13.92, 0);
  else originDeck(decks, ring, 9);
  // Each group ends at a distance along this edge (0 for the far
  // corner), with a finish and the number of window bays to fit.
  const side = (i, ...groups) => {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const [x, z] = a, [u, v] = b;
    shadows.pad((x + u) / 2, STREET, (z + v) / 2, Math.hypot(u - x, v - z),
      0.18, Math.atan2(z - v, u - x), 0.58);
    kindredElevation(shops, glass, a, b, reunion, groups);
  };
  if (reunion) {
    side(0, [7.8, 'corner', 2], [17, 'brick', 2], [20.4, 'porch'], [26, 'entry'], [33.4, 'panel', 2], [0, 'brick', 2]);
    side(1, [7.5, 'panel', 2], [12.6, 'brick'], [16, 'porch'], [25.6, 'brick', 2], [29, 'porch'], [0, 'brick', 2]);
    side(2, [5.9, 'panel'], [0, 'brick']);
    side(3, [8.6, 'brick', 2], [12.4, 'porch'], [0, 'panel', 2]);
    side(4, [9.1, 'brick', 2], [16.8, 'panel', 2], [20.5, 'porch'], [26.5, 'entry'],
      [36.4, 'brick', 2], [39.8, 'porch'], [0, 'panel', 2]);
    side(5, [8, 'panel', 2], [11.8, 'porch'], [0, 'brick', 3]);
    side(6, [10, 'brick', 2], [0, 'panel']);
    side(7, [8.2, 'panel', 2], [0, 'brick', 3]);
    side(8, [9, 'brick', 2], [13, 'porch'], [0, 'panel', 2]);
    side(9, [4.9, 'brick'], [0, 'corner', 2]);
    crowns(mass, glass, decks, face(mass, ring[0], ring[1]), true);
  } else {
    side(0, [0, 'brick', 2]);
    side(1, [3.4, 'panel'], [11.6, 'brick', 2], [15.3, 'porch'], [23.4, 'panel', 2],
      [27, 'porch'], [36.9, 'buff', 2], [41, 'entry'], [0, 'buff', 2]);
    side(2, [7.5, 'buff', 2], [10.9, 'porch'], [0, 'panel']);
    side(3, [0, 'entry']);
    side(4, [0, 'brick', 2]);
    side(5, [0, 'panel']);
    side(6, [0, 'porch']);
    side(7, [5.7, 'brick'], [0, 'panel']);
    side(8, [3.1, 'panel'], [0, 'brick']);
    side(9, [3.1, 'panel'], [11.3, 'brick', 2], [15, 'porch'], [23.2, 'panel', 2], [26.8, 'porch'], [0, 'panel']);
    side(10, [8.4, 'brick', 2], [0, 'buff', 2]);
    crowns(mass, glass, decks, face(mass, ring[9], ring[10]), false);
  }
}
