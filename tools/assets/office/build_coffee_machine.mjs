/**
 * Builds the bean-to-cup coffee machine on the kitchen worktop: a graphite body 0.28 wide with a
 * cup bay under the brewing head, a hopper of beans on top and a tube of paper cups on its right.
 * The front is +Z.
 *
 * Four pieces are nodes of their own, for the game to find and move: `cup`, the paper cup under
 * the spout (its origin is under its middle); `coffee`, the top of the coffee in it (a disc as
 * wide as the cup's floor, lying on it); `button`, which starts a cup (it goes in along -Z); and
 * `spout`, whose origin is where the coffee comes out.
 *
 * Usage (from the repo root): node tools/assets/office/build_coffee_machine.mjs [out.glb]
 */
import { cyl, disc, lathe, profile, prop, span } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/coffee_machine.glb';

const W = 0.14; // half the body's width
const H = 0.42; // the top of the body
const BACK = -0.21;
const TRAY = { front: 0.19, top: 0.032, grille: 0.036 };
const BAY = { back: 0.045, top: 0.275 }; // where the cup stands: its back wall and the underside of the head
const HEAD = { front: 0.175 };
const SPOUT = { y: 0.215, z: 0.118 };
/** The paper cup (m): how tall, how wide at the foot and the lip, and how thick its floor is. */
export const CUP = { height: 0.092, foot: 0.0265, lip: 0.0365, floor: 0.006, wall: 0.001 };
const TUBE = { x: 0.195, z: -0.02, r: 0.046, bottom: 0.07, top: 0.39 };

const GRAPHITE = '#33363b';
const BLACK = '#0b0c0e';
// (Brushed steel, as paint: there's little in the kitchen for real metal to reflect, and it goes black.)
const STEEL = '#b9bcc1';
const PAPER = '#f4f1ea';

const p = prop('coffee_machine', { glass: { opacity: 0.32 } });

// The body, from the side: the drip tray out in front, the cup bay, and the head over it.
const side = [
  [BACK, 0], [TRAY.front, 0], [TRAY.front, TRAY.top], [BAY.back, TRAY.top], [BAY.back, BAY.top],
  [HEAD.front - 0.01, BAY.top], [HEAD.front, BAY.top + 0.025], [HEAD.front, H - 0.02], [HEAD.front - 0.015, H], [BACK, H],
];
p.add('satin', GRAPHITE, profile(side, -W, W, 0.004));
// Brushed steel behind the cup, and the grille it stands on.
p.add('satin', STEEL, span([-W + 0.015, TRAY.top + 0.008, BAY.back], [W - 0.015, BAY.top - 0.005, BAY.back + 0.003]));
for (let i = 0; i < 9; i++) {
  const z = 0.058 + i * 0.0145;
  p.add('satin', STEEL, span([-W + 0.02, TRAY.top, z], [W - 0.02, TRAY.grille, z + 0.007]));
}
for (const x of [-W + 0.016, W - 0.016]) p.add('satin', STEEL, span([x - 0.004, TRAY.top, 0.054], [x + 0.004, TRAY.grille, 0.185]));

// The head's face: a dark touch screen with three choices lit on it, and the light over the cup.
p.add('gloss', BLACK, span([-W + 0.01, BAY.top + 0.03, HEAD.front], [W - 0.01, H - 0.022, HEAD.front + 0.003], 0.001));
p.add('gloss', '#0d1a26', span([-0.112, 0.322, HEAD.front + 0.003], [0.03, 0.388, HEAD.front + 0.0045]));
for (const x of [-0.088, -0.041, 0.006]) p.add('glow', '#ffffff', span([x - 0.011, 0.344, HEAD.front + 0.0045], [x + 0.011, 0.366, HEAD.front + 0.0052]));
p.add('glow', '#ffffff', span([-0.08, BAY.top - 0.0025, 0.09], [0.08, BAY.top, 0.1]));

// The button that starts a cup: a steel ring with a light in it.
{
  const at = [0.085, 0.355, HEAD.front + 0.003];
  const button = p.part('button', at);
  button.add('satin', STEEL, cyl(0.017, 0.005, 16).rotateX(Math.PI / 2).translate(at[0], at[1], at[2] - 0.0025 + 0.005));
  button.add('glow', '#ffffff', cyl(0.0105, 0.006, 14).rotateX(Math.PI / 2).translate(at[0], at[1], at[2] - 0.003 + 0.006));
}

// Where the coffee comes out: a steel block under the head, with two nozzles.
p.add('satin', STEEL, span([-0.045, 0.236, SPOUT.z - 0.035], [0.045, BAY.top, SPOUT.z + 0.035], 0.004));
{
  const spout = p.part('spout', [0, SPOUT.y, SPOUT.z]);
  for (const x of [-0.011, 0.011]) spout.add('satin', STEEL, cyl(0.0045, 0.022, 8).translate(x, SPOUT.y, SPOUT.z));
}

// The hopper on top: smoked plastic, half full of beans, under a black lid.
p.add('matte', '#3a2212', span([-0.094, H, -0.184], [0.094, H + 0.034, -0.036], 0.004));
p.add('glass', '#2a1c14', span([-0.1, H, -0.19], [0.1, H + 0.055, -0.03]));
p.add('satin', BLACK, span([-0.105, H + 0.055, -0.195], [0.105, H + 0.067, -0.025], 0.003));

// The cup dispenser on its right: a clear tube of stacked cups, held off the side by a bracket.
{
  const { x, z, r, bottom, top } = TUBE;
  p.add('satin', GRAPHITE, span([W, 0.12, z - 0.03], [x - r + 0.004, 0.34, z + 0.03], 0.003));
  p.add('satin', STEEL, cyl(r + 0.003, 0.018, 14).translate(x, bottom - 0.004, z));
  p.add('satin', STEEL, cyl(r + 0.003, 0.012, 14).translate(x, top, z));
  p.add('glass', '#dfe9ee', lathe([[r, bottom + 0.014], [r, top]], 14).translate(x, 0, z));
  // The cups: the bottom one whole, and above it the rims of the ones nested into it.
  const first = bottom + 0.006;
  p.add('satin', PAPER, lathe([[CUP.foot, 0], [CUP.lip, CUP.height]], 12).translate(x, first, z), { crease: 65 });
  p.add('satin', PAPER, disc(CUP.foot, 12).rotateX(Math.PI).translate(x, first, z));
  const rims = Math.floor((top - 0.012 - (first + CUP.height)) / 0.013);
  p.add('satin', '#e6e2d9', cyl(CUP.lip - 0.002, rims * 0.013, 12).translate(x, first + CUP.height, z));
  for (let k = 0; k <= rims; k++) p.add('satin', PAPER, cyl(CUP.lip + 0.0012, 0.004, 12).translate(x, first + CUP.height - 0.002 + k * 0.013, z));
}

// The cup under the spout: white paper with a card sleeve, open at the top.
const stand = [0, TRAY.grille, SPOUT.z];
{
  const { height, foot, lip, floor, wall } = CUP;
  const cup = p.part('cup', stand);
  const wide = (y) => foot + (lip - foot) * (y / height);
  const shell = [[0, 0], [foot, 0], [lip, height - 0.002], [lip + 0.0015, height - 0.001], [lip, height], [lip - wall, height - 0.002], [foot - wall, floor], [0, floor]];
  cup.add('satin', PAPER, lathe(shell, 16).translate(...stand), { crease: 50 });
  cup.add('matte', '#b08557', lathe([[wide(0.026) + 0.0003, 0.026], [wide(0.028) + 0.001, 0.028], [wide(0.066) + 0.001, 0.066], [wide(0.068) + 0.0003, 0.068]], 16).translate(...stand), { crease: 50 });
  // The coffee: its surface, lying on the cup's floor until the cup is filled.
  const level = [stand[0], stand[1] + floor + 0.001, stand[2]];
  p.part('coffee', level).add('gloss', '#3b2010', disc(foot - wall, 16).translate(...level));
}

await p.save(OUT, { size: [0.383, 0.487, 0.4] });
