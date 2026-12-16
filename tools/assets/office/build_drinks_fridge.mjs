/**
 * Builds the glass-door drinks fridge in the game room: a black cabinet, 0.60 wide, 1.80 high and
 * 0.60 deep, lit inside and stocked with cans and bottles. The door is the front (+Z).
 *
 * Two pieces are nodes of their own, for the game to move: `door`, which turns about its hinge
 * (its origin; -Y opens it), and `drink`, the can you take out (its origin is under its middle).
 *
 * Usage (from the repo root): node tools/assets/office/build_drinks_fridge.mjs [out.glb]
 */
import { column, cyl, disc, lathe, prop, random, rod, roundRect, span } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/drinks_fridge.glb';

const W = 0.3; // half the width
const H = 1.8;
const BACK = -0.3;
const CABINET = { front: 0.218, wall: 0.036, floor: 0.12, corner: 0.02 };
const DOOR = { back: 0.222, front: 0.268, bottom: 0.125, top: 1.795, stile: 0.05, rail: 0.06, kick: 0.09 };
// What's inside: the clear space, and the rows of drinks from the bottom up, each with the
// height it's given (the top row gets what's left).
const INSIDE = { x: 0.26, back: -0.26, front: 0.214, floor: 0.159, top: 1.756 };
const ROWS = [['big', 0.345], ['small', 0.265], ['can', 0.19], ['small', 0.265], ['can', 0.19], ['can', 0.19], ['can']];

const BLACK = '#0b0c0e';
const LINER = '#939c99';
const STEEL = '#c3c6ca';

const p = prop('drinks_fridge', { glass: { opacity: 0.77, roughness: 0.105 } });

// The cabinet: floor, three walls and top in one black shell, rounded at the back corners.
const plan = roundRect(-W, BACK, W, CABINET.front, [CABINET.corner, CABINET.corner, 0, 0]);
const inner = [W - CABINET.wall, BACK + CABINET.wall];
const walls = [...plan.slice(0, -1), [inner[0], CABINET.front], [inner[0], inner[1]], [-inner[0], inner[1]], [-inner[0], CABINET.front], plan.at(-1)];
p.add('gloss', BLACK, column(plan, CABINET.floor, CABINET.floor + 0.035, 0.003));
p.add('gloss', BLACK, column(walls, CABINET.floor + 0.035, H - 0.04));
p.add('gloss', BLACK, column(plan, H - 0.04, H, 0.003));
// Its white lining.
{
  const { x, back, front, floor, top } = INSIDE;
  p.add('satin', LINER, span([-x - 0.01, floor - 0.01, back - 0.01], [x + 0.01, floor, front]));
  p.add('satin', LINER, span([-x - 0.01, top, back - 0.01], [x + 0.01, top + 0.01, front]));
  p.add('satin', LINER, span([-x - 0.01, floor, back - 0.01], [x + 0.01, top, back]));
  for (const side of [-1, 1]) p.add('satin', LINER, span([side * x, floor, back], [side * (x + 0.01), top, front]));
  // The lights: a strip up each side behind the door frame, and one across the top.
  for (const side of [-1, 1]) p.add('glow', '#ffffff', span([side * (x - 0.004), floor + 0.04, front - 0.016], [side * (x - 0.012), top - 0.04, front - 0.006]));
  p.add('glow', '#ffffff', span([-x + 0.03, top - 0.008, front - 0.03], [x - 0.03, top - 0.002, front - 0.012]));
}

// The base it stands on: the compressor housing with its grille, set back under the door, on four feet.
p.add('satin', '#111214', span([-W + 0.004, 0.018, BACK + 0.006], [W - 0.004, CABINET.floor, 0.2], 0.003));
for (let i = 0; i < 5; i++) p.add('satin', '#2b2d31', span([-0.23, 0.036 + i * 0.015, 0.199], [0.23, 0.043 + i * 0.015, 0.205]));
for (const x of [-0.24, 0.24]) for (const z of [-0.25, 0.16]) p.add('satin', '#111214', cyl(0.018, 0.02, 8).translate(x, 0, z));

// The door: a black frame round the glass, hinged on the left, with a bar handle on the right.
{
  const { back, front, bottom, top, stile, rail, kick } = DOOR;
  const door = p.part('door', [-W, 0, (back + front) / 2]);
  for (const side of [-1, 1]) door.add('gloss', BLACK, span([side * (W - stile), bottom, back], [side * W, top, front], 0.004));
  door.add('gloss', BLACK, span([-W + stile, top - rail, back], [W - stile, top, front], 0.004));
  door.add('gloss', BLACK, span([-W + stile, bottom, back], [W - stile, bottom + kick, front], 0.004));
  door.add('glass', '#232d30', span([-W + stile - 0.004, bottom + kick - 0.004, 0.243], [W - stile + 0.004, top - rail + 0.004, 0.249]));
  // The two small cream slips on the left stay on the glass as it swings.
  // Only the blocks of ink on the upper slip resolve in the walkthrough.
  for(const y of [1.435,1.337])
    door.add('matte','#dbcba1',span([-.209,y,.251],[-.125,y+.090,.253]));
  for(const [i,width] of [.043,.058,.049,.032].entries())
    door.add('matte','#847c67',span([-.197,1.509-.012*i,.2532],[-.197+width,1.514-.012*i,.254]));
  const x = W - stile / 2;
  door.add('metal', STEEL, rod([x, 0.82, 0.29], [x, 1.27, 0.29], 0.01, 10));
  for (const y of [0.86, 1.23]) door.add('metal', STEEL, rod([x, y, front - 0.002], [x, y, 0.29], 0.007, 8));
}

// The drinks. Each kind is turned from a profile of [radius, height] points, in bands of colour
// from the bottom up; a `plain` one, for the rows nobody sees the front of, has fewer of both.
const DRINKS = {
  can: {
    across: 7, pitch: 0.072, deep: 3,
    flavours: [['#c8161d', '#f3f3f3'], ['#2f9e47', '#f4d23a'], ['#1d5fbf', '#f3f3f3'], ['#f28c1c', '#fff4dc'], ['#e9e9ea', '#1d5fbf'], ['#19191b', '#7bd23c'], ['#f4cf2f', '#2f9e47'], ['#7fd0c8', '#f3f3f3']],
    make([body, band], plain) {
      const sides = plain ? 6 : 8;
      const turned = plain
        ? [['satin', body, [[0.033, 0], [0.033, 0.106]]]]
        : [['satin', body, [[0.033, 0], [0.033, 0.04]]], ['satin', band, [[0.033, 0.04], [0.033, 0.076]]], ['satin', body, [[0.033, 0.076], [0.033, 0.106]]]];
      turned.push(['metal', STEEL, [[0.033, 0.106], [0.0275, 0.122]]]);
      return { sides, turned, lid: ['metal', STEEL, 0.0275, 0.1205] };
    },
  },
  small: {
    across: 7, pitch: 0.072, deep: 2,
    flavours: [['#2b120c', '#c8161d', '#c8161d'], ['#f29a1f', '#1d5fbf', '#f28c1c'], ['#3aa64e', '#f4d23a', '#2f9e47'], ['#cfe6f3', '#1d5fbf', '#1d5fbf'], ['#b4641f', '#f4cf2f', '#f4cf2f'], ['#f0a3b6', '#f3f3f3', '#e2557c']],
    make([liquid, label, cap], plain) {
      const sides = plain ? 6 : 8;
      const turned = plain
        ? [['gloss', liquid, [[0.032, 0], [0.032, 0.06]]], ['satin', label, [[0.0325, 0.06], [0.0325, 0.125]]], ['gloss', liquid, [[0.032, 0.125], [0.014, 0.185], [0.013, 0.2]]]]
        : [['gloss', liquid, [[0.029, 0], [0.032, 0.008], [0.032, 0.06]]], ['satin', label, [[0.0325, 0.06], [0.0325, 0.125]]], ['gloss', liquid, [[0.032, 0.125], [0.03, 0.145], [0.014, 0.185], [0.013, 0.2]]]];
      turned.push(['satin', cap, [[0.015, 0.198], [0.015, 0.215]]]);
      return { sides, turned, lid: ['satin', cap, 0.015, 0.215] };
    },
  },
  big: {
    across: 5, pitch: 0.099, deep: 2,
    flavours: [['#2b120c', '#c8161d', '#c8161d'], ['#3aa64e', '#f4d23a', '#2f9e47'], ['#f29a1f', '#f3f3f3', '#f28c1c'], ['#cfe6f3', '#1d5fbf', '#1d5fbf']],
    make([liquid, label, cap], plain) {
      const sides = plain ? 6 : 10;
      const turned = plain
        ? [['gloss', liquid, [[0.045, 0], [0.045, 0.1]]], ['satin', label, [[0.0455, 0.1], [0.0455, 0.19]]], ['gloss', liquid, [[0.045, 0.19], [0.016, 0.275], [0.015, 0.285]]]]
        : [['gloss', liquid, [[0.04, 0], [0.045, 0.012], [0.045, 0.1]]], ['satin', label, [[0.0455, 0.1], [0.0455, 0.19]]], ['gloss', liquid, [[0.045, 0.19], [0.042, 0.215], [0.017, 0.272], [0.015, 0.285]]]];
      turned.push(['satin', cap, [[0.0175, 0.283], [0.0175, 0.302]]]);
      return { sides, turned, lid: ['satin', cap, 0.0175, 0.302] };
    },
  },
};

// The can that gets taken: at the front of this row (from the bottom) and column (from the left).
const TAKE = { row: 4, col: 5 };
let drink = null;

const rnd = random(17);
let y = INSIDE.floor;
ROWS.forEach(([kind, height], row) => {
  if (row > 0) {
    // A shelf, with the rail along its front edge that the price tags clip to.
    p.add('satin', '#d6d9dc', span([-INSIDE.x, y - 0.012, INSIDE.back], [INSIDE.x, y, INSIDE.front - 0.012]));
    p.add('satin', '#f6f7f8', span([-INSIDE.x, y - 0.024, INSIDE.front - 0.012], [INSIDE.x, y + 0.004, INSIDE.front - 0.006]));
  }
  const { across, pitch, deep, flavours, make } = DRINKS[kind];
  // One flavour to a column, front to back, the way a shop faces them up; here and there the one
  // at the front has been taken.
  const first = Math.floor(rnd() * flavours.length);
  for (let col = 0; col < across; col++) {
    const flavour = flavours[(first + Math.floor(col * 0.75 + rnd() * 0.5)) % flavours.length];
    const taken = rnd() < 0.13;
    for (let k = taken ? 1 : 0; k < deep; k++) {
      const { sides, turned, lid } = make(flavour, k > 0 && !taken);
      const at = [(col - (across - 1) / 2) * pitch, y, INSIDE.front - 0.022 - pitch / 2 - k * pitch];
      const into = row === TAKE.row && col === TAKE.col && k === 0 ? (drink = p.part('drink', at)) : p;
      for (const [finish, hex, profile] of turned) into.add(finish, hex, lathe(profile, sides).translate(...at), { crease: 65 });
      into.add(lid[0], lid[1], disc(lid[2], sides).translate(at[0], at[1] + lid[3], at[2]));
    }
  }
  y += height ?? 0;
});

if (!drink) throw new Error('drinks_fridge: no can at the front of the row and column in TAKE');
await p.save(OUT, { size: [0.6, 1.8, 0.6] });
