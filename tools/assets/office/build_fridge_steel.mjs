/**
 * Builds the kitchen's steel fridge: two doors over a freezer drawer, 0.90 wide, 1.78 high and
 * 0.75 deep, lit inside and stocked with what an office keeps in one. The doors are the front (+Z).
 *
 * Three pieces are nodes of their own, for the game to move: `door`, the left-hand door, which
 * turns about its hinge (its origin; -Y opens it); `drink`, the bottle of water you take out (its
 * origin is under its middle); and `cap`, that bottle's cap, which comes off to drink from it.
 *
 * Usage (from the repo root): node tools/assets/office/build_fridge_steel.mjs [out.glb]
 */
import { cyl, disc, lathe, prop, random, rod, span } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/fridge_steel.glb';

const W = 0.45; // half the width
const H = 1.78;
const BACK = -0.375;
const CABINET = { front: 0.3, wall: 0.04, kick: 0.06, divide: 0.655 };
const DOORS = { back: 0.303, front: 0.35, bottom: 0.615, top: 1.775, gap: 0.004 };
const DRAWER = { bottom: 0.075, top: 0.605 };
// The bar handles stand off the doors: the front of them is the front of the fridge.
const HANDLE = { z: 0.364, r: 0.011, from: 0.79, to: 1.53, x: 0.042 };
// The clear space inside, and the shelves in it. The doors' bins come in as far as `bins`, so
// nothing on a shelf stands further forward than that.
const INSIDE = { x: 0.4, back: -0.325, front: 0.3, floor: 0.665, top: 1.73, bins: 0.205 };
const SHELVES = [0.905, 1.19, 1.47];
const BINS = [0.76, 1.07, 1.38];

const STEEL = '#c3c6ca';
const SIDES = '#85888d';
const LINER = '#eef0f1';
const DARK = '#1b1c1e';

const p = prop('fridge_steel', { steel: { roughness: 0.36, metalness: 0.25 }, glass: { opacity: 0.4 } });

// The cabinet: two sides the full height, with the freezer between them as one block and the
// fridge above it a back and a top, in grey paint (only the doors are steel, as on most of them).
for (const side of [-1, 1]) p.add('satin', SIDES, span([side * (W - CABINET.wall), CABINET.kick, BACK], [side * W, H, CABINET.front], 0.004));
p.add('satin', SIDES, span([-W + CABINET.wall, CABINET.kick, BACK], [W - CABINET.wall, CABINET.divide, CABINET.front]));
p.add('satin', SIDES, span([-W + CABINET.wall, CABINET.divide, BACK], [W - CABINET.wall, H - CABINET.wall, BACK + CABINET.wall]));
p.add('satin', SIDES, span([-W + CABINET.wall, H - CABINET.wall, BACK], [W - CABINET.wall, H, CABINET.front], 0.004));
// What it stands on: the plinth, set back, with the grille the compressor breathes through.
p.add('satin', DARK, span([-W + 0.02, 0, BACK + 0.02], [W - 0.02, CABINET.kick, 0.26]));
for (let i = 0; i < 3; i++) p.add('satin', '#3a3c40', span([-0.36, 0.014 + i * 0.014, 0.259], [0.36, 0.02 + i * 0.014, 0.264]));

// Its white lining, and the light in the roof of it.
{
  const { x, back, front, floor, top } = INSIDE;
  p.add('satin', LINER, span([-x - 0.01, floor - 0.01, back - 0.01], [x + 0.01, floor, front]));
  p.add('satin', LINER, span([-x - 0.01, top, back - 0.01], [x + 0.01, top + 0.01, front]));
  p.add('satin', LINER, span([-x - 0.01, floor, back - 0.01], [x + 0.01, top, back]));
  for (const side of [-1, 1]) p.add('satin', LINER, span([side * x, floor, back], [side * (x + 0.01), top, front]));
  p.add('glow', '#ffffff', span([-0.3, top - 0.008, 0.06], [0.3, top - 0.002, 0.14]));
  for (const side of [-1, 1]) p.add('glow', '#ffffff', span([side * (x - 0.003), floor + 0.3, 0.24], [side * (x - 0.009), top - 0.06, 0.27]));
}

// The freezer drawer, with its bar handle across.
p.add('steel', STEEL, span([-W, DRAWER.bottom, DOORS.back], [W, DRAWER.top, DOORS.front], 0.004));
p.add('steel', '#d4d6d9', rod([-0.37, 0.525, HANDLE.z], [0.37, 0.525, HANDLE.z], HANDLE.r, 10));
for (const x of [-0.33, 0.33]) p.add('steel', '#d4d6d9', rod([x, 0.525, DOORS.front - 0.002], [x, 0.525, HANDLE.z], 0.008, 8));

// What's kept in the bins and on the shelves. Each is turned from a profile of [radius, height]
// points in bands of colour, from the bottom up, and finished with a flat lid.
const turned = (into, at, sides, bands, lid) => {
  for (const [finish, hex, profile] of bands) into.add(finish, hex, lathe(profile, sides).translate(...at), { crease: 65 });
  if (lid) into.add(lid[0], lid[1], disc(lid[2], sides).translate(at[0], at[1] + lid[3], at[2]));
};
const KEPT = {
  // A half-litre of water: as wide as a can where it's held (the label), so the hand fits both.
  water: () => [
    [['gloss', '#cfe6f3', [[0.029, 0], [0.032, 0.008], [0.032, 0.06]]], ['satin', '#1d5fbf', [[0.0325, 0.06], [0.0325, 0.125]]], ['gloss', '#cfe6f3', [[0.032, 0.125], [0.03, 0.145], [0.014, 0.185], [0.013, 0.2]]]],
    ['gloss', '#b9d6e6', 0.013, 0.2],
  ],
  cap: () => [[['satin', '#1d5fbf', [[0.015, 0.198], [0.015, 0.215]]]], ['satin', '#1d5fbf', 0.015, 0.215]],
  can: (body, band) => [
    [['satin', body, [[0.033, 0], [0.033, 0.04]]], ['satin', band, [[0.033, 0.04], [0.033, 0.076]]], ['satin', body, [[0.033, 0.076], [0.033, 0.106]]], ['steel', STEEL, [[0.033, 0.106], [0.0275, 0.122]]]],
    ['steel', STEEL, 0.0275, 0.1205],
  ],
  // Sauce, dressing, juice: a bottle with a label and a cap.
  bottle: (liquid, label, cap, r = 0.03, h = 0.2) => [
    [['gloss', liquid, [[r, 0], [r, h * 0.3]]], ['satin', label, [[r + 0.0005, h * 0.3], [r + 0.0005, h * 0.62]]], ['gloss', liquid, [[r, h * 0.62], [r * 0.45, h * 0.88], [r * 0.45, h * 0.93]]], ['satin', cap, [[r * 0.52, h * 0.92], [r * 0.52, h]]]],
    ['satin', cap, r * 0.52, h],
  ],
  jar: (inside, lid, r = 0.034, h = 0.1) => [
    [['gloss', inside, [[r, 0], [r, h * 0.82]]], ['satin', lid, [[r + 0.002, h * 0.82], [r + 0.002, h]]]],
    ['satin', lid, r + 0.002, h],
  ],
};
/** Something round and roughly `r` across, for the salad drawers. */
const lump = (r) => lathe([[0, 0], [r * 0.75, r * 0.3], [r, r], [r * 0.75, r * 1.7], [0, r * 2]], 6);
/** A carton: a box with a folded top. */
const carton = (into, [x, y, z], [w, h, d], body, top) => {
  into.add('satin', body, span([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], 0.003));
  into.add('satin', top, span([x - w / 2 + 0.004, y + h, z - 0.004], [x + w / 2 - 0.004, y + h + 0.02, z + 0.004]));
};

// A door: the steel face with its handle, the white inside of it, and three bins. `side` is -1
// for the left-hand one, which opens, and 1 for the right, which stays shut.
const door = (into, side, kept) => {
  const { back, front, bottom, top, gap } = DOORS;
  const [inner, outer] = [side * (gap / 2), side * W];
  into.add('steel', STEEL, span([inner, bottom, back], [outer, top, front], 0.004));
  const x = side * HANDLE.x;
  into.add('steel', '#d4d6d9', rod([x, HANDLE.from, HANDLE.z], [x, HANDLE.to, HANDLE.z], HANDLE.r, 10));
  for (const y of [HANDLE.from + 0.05, HANDLE.to - 0.05]) into.add('steel', '#d4d6d9', rod([x, y, front - 0.002], [x, y, HANDLE.z], 0.008, 8));
  // The inside: a raised panel that fits the opening, and the seal round it.
  into.add('satin', LINER, span([side * 0.03, bottom + 0.05, 0.288], [side * (W - 0.055), top - 0.05, back]));
  into.add('satin', '#5a5d62', span([side * 0.012, bottom + 0.03, back - 0.004], [side * (W - 0.035), top - 0.03, back]));
  // The bins, kept clear of the hinge so they swing out without catching the cabinet's side.
  const [x0, x1] = [side * 0.05, side * 0.36];
  BINS.forEach((y, i) => {
    into.add('satin', LINER, span([x0, y, INSIDE.bins + 0.005], [x1, y + 0.008, 0.288]));
    into.add('glass', '#dfe9ee', span([x0, y, INSIDE.bins + 0.005], [x1, y + 0.075, INSIDE.bins + 0.011]));
    for (const end of [x0, x1]) into.add('glass', '#dfe9ee', span([end - 0.003, y, INSIDE.bins + 0.011], [end + 0.003, y + 0.075, 0.288]));
    kept[i].forEach((made, k) => made && turned(into, [x0 + ((x1 - x0) * (k + 0.5)) / kept[i].length, y + 0.008, 0.25], 6, ...made));
  });
};

const { bottle, jar, can, water, cap } = KEPT;
door(p.part('door', [-W, 0, (DOORS.back + DOORS.front) / 2]), -1, [
  [bottle('#f4f1e6', '#2f6fbf', '#2f6fbf', 0.034, 0.23), bottle('#f29a1f', '#f3f3f3', '#2f9e47', 0.034, 0.23), bottle('#f4f1e6', '#c8161d', '#c8161d', 0.034, 0.23)],
  [bottle('#b3261e', '#f3f3f3', '#f3f3f3', 0.026, 0.19), bottle('#e0b13a', '#f4d23a', '#c8161d', 0.026, 0.17), null, bottle('#3b2313', '#e9dcc0', '#19191b', 0.024, 0.2)],
  [jar('#7a1f2b', '#c8161d'), jar('#d9a43a', '#f3f3f3'), jar('#5e7d2b', '#2f9e47', 0.03, 0.12), null],
]);
door(p, 1, [
  [bottle('#f4f1e6', '#2f9e47', '#2f9e47', 0.034, 0.23), null, bottle('#7a3b12', '#f3f3f3', '#19191b', 0.034, 0.23)],
  [bottle('#e9e2c8', '#2f6fbf', '#f3f3f3', 0.026, 0.19), bottle('#9a2f1a', '#19191b', '#c8161d', 0.024, 0.16), null],
  [jar('#e9dcc0', '#1d5fbf'), null, jar('#3b2313', '#f4cf2f', 0.03, 0.09)],
]);

// The shelves, each with a pale trim along its front edge.
for (const y of SHELVES) {
  p.add('satin', '#dfe5e8', span([-INSIDE.x, y - 0.008, INSIDE.back], [INSIDE.x, y, INSIDE.bins - 0.012]));
  p.add('satin', '#f6f7f8', span([-INSIDE.x, y - 0.014, INSIDE.bins - 0.012], [INSIDE.x, y + 0.002, INSIDE.bins - 0.004]));
}

// Under the bottom shelf, the two salad drawers: clear fronts, with something green behind them.
const rnd = random(23);
for (const side of [-1, 1]) {
  const [x0, x1] = [side * 0.008, side * (INSIDE.x - 0.004)];
  p.add('glass', '#dfe9ee', span([x0, INSIDE.floor + 0.004, INSIDE.bins - 0.03], [x1, SHELVES[0] - 0.02, INSIDE.bins - 0.022]));
  p.add('satin', '#f6f7f8', span([x0, SHELVES[0] - 0.045, INSIDE.bins - 0.022], [x1, SHELVES[0] - 0.02, INSIDE.bins - 0.012]));
  const greens = side < 0 ? [['#4f8f2f', 0.07], ['#6fae3a', 0.06], ['#e2572b', 0.04], ['#e2572b', 0.04], ['#3f7a2a', 0.065]] : [['#f28c1c', 0.042], ['#f28c1c', 0.042], ['#f4cf2f', 0.04], ['#c8161d', 0.045], ['#c8161d', 0.045], ['#f28c1c', 0.042]];
  greens.forEach(([hex, r], k) => {
    const x = side * (0.06 + ((INSIDE.x - 0.12) * k) / (greens.length - 1));
    p.add('satin', hex, lump(r).translate(x, INSIDE.floor, 0.02 + rnd() * 0.1), { crease: 70 });
  });
}

// On the bottom shelf: lunches in boxes on the left, a cake box and a pan on the right.
{
  const y = SHELVES[0];
  [['#2f9e47', -0.3, 0.06, 0], ['#1d5fbf', -0.3, 0.06, 0.062], ['#c8161d', -0.13, 0.05, 0], ['#f28c1c', -0.13, 0.06, 0.052], ['#7fd0c8', -0.13, 0.05, 0.114]].forEach(([lid, x, h, up]) => {
    p.add('glass', '#e8eef0', span([x - 0.075, y + up, -0.02], [x + 0.075, y + up + h - 0.008, 0.15], 0.004));
    p.add('satin', lid, span([x - 0.078, y + up + h - 0.008, -0.023], [x + 0.078, y + up + h, 0.153], 0.003));
  });
  p.add('satin', '#f1e4d2', span([0.05, y, -0.1], [0.33, y + 0.09, 0.16], 0.003));
  p.add('satin', '#d9537f', span([0.05, y + 0.04, 0.1605], [0.33, y + 0.05, 0.162]));
  p.add('satin', '#2a2c30', cyl(0.085, 0.09, 12).translate(-0.24, y, -0.2));
  p.add('satin', '#3a3c40', cyl(0.088, 0.008, 12).translate(-0.24, y + 0.09, -0.2));
}

// On the middle shelf: the water, on the left where the door opens on it, and milk and juice.
let drink = null;
{
  const y = SHELVES[1];
  const TAKE = 2; // which of the four at the front gets taken, from the left
  for (let col = 0; col < 4; col++) {
    for (let k = 0; k < 2; k++) {
      const at = [-0.335 + col * 0.075, y, 0.155 - k * 0.075];
      const taken = col === TAKE && k === 0;
      turned(taken ? (drink = p.part('drink', at)) : p, at, k ? 6 : 8, ...water());
      turned(taken ? p.part('cap', at) : p, at, k ? 6 : 8, ...cap());
    }
  }
  carton(p, [0.08, y, 0.1], [0.07, 0.195, 0.07], '#f3f3f3', '#1d5fbf');
  carton(p, [0.16, y, 0.1], [0.07, 0.195, 0.07], '#f3f3f3', '#1d5fbf');
  carton(p, [0.25, y, 0.09], [0.075, 0.21, 0.075], '#f28c1c', '#2f9e47');
  carton(p, [0.335, y, 0.09], [0.075, 0.21, 0.075], '#7fbf4a', '#f3f3f3');
  turned(p, [0.12, y, -0.05], 8, ...bottle('#f29a1f', '#f3f3f3', '#f28c1c', 0.045, 0.25));
  turned(p, [0.28, y, -0.08], 8, ...bottle('#f4f1e6', '#2f6fbf', '#2f6fbf', 0.045, 0.25));
}

// On the top shelf: cans of fizzy water, jars and a box of eggs.
{
  const y = SHELVES[2];
  const flavours = [['#e9e9ea', '#1d5fbf'], ['#e9e9ea', '#2f9e47'], ['#e9e9ea', '#e0457b'], ['#e9e9ea', '#f28c1c']];
  for (let col = 0; col < 4; col++) for (let k = 0; k < 2; k++) turned(p, [-0.335 + col * 0.075, y, 0.155 - k * 0.075], k ? 6 : 8, ...can(...flavours[col]));
  turned(p, [0.07, y, 0.12], 8, ...jar('#7a1f2b', '#f3f3f3', 0.038, 0.11));
  turned(p, [0.16, y, 0.13], 8, ...jar('#e9dcc0', '#c8161d', 0.036, 0.09));
  turned(p, [0.11, y, 0.02], 8, ...jar('#5e7d2b', '#19191b', 0.04, 0.13));
  p.add('satin', '#c9b79a', span([0.22, y, 0.0], [0.37, y + 0.065, 0.16], 0.008));
  p.add('satin', '#b8a586', span([0.22, y + 0.03, -0.001], [0.37, y + 0.034, 0.161]));
}

if (!drink) throw new Error('fridge_steel: no bottle to take');
await p.save(OUT, { size: [0.9, 1.78, 0.75] });
