/**
 * Builds the ladder shelf in the game room: a beech A-frame, 0.75 wide, 1.90 high and 0.45 deep at
 * the foot, its five shelves getting shallower toward the top, with the games kit on it: paddle
 * cases, ping-pong balls, a dartboard and darts, board games. The open side is the front (+Z).
 *
 * Usage (from the repo root): node tools/assets/office/build_ladder_shelf.mjs [out.glb]
 */
import { THREE, box, column, cyl, disc, lathe, place, profile, prop, random, span } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/ladder_shelf.glb';

const W = 0.375; // half the width
const H = 1.9;
const LEG = { wide: 0.03, deep: 0.04, top: H - 0.02 };
/** How far forward of the middle the frame's front edge is at a height (the back mirrors it). */
const front = (y) => 0.225 - 0.135 * (y / H);
const INNER = W - LEG.wide; // between the legs
const SHELVES = [0.14, 0.52, 0.9, 1.28, 1.66]; // the top of each board

const WOOD = { frame: '#dcb98a', board: '#e6c79a', rail: '#d6b07f' };
const BLACK = '#18181b';

const p = prop('ladder_shelf');

// The frame: two legs a side, leaning in to meet a cap board.
for (const side of [-1, 1]) {
  const [x0, x1] = [side * INNER, side * W];
  const [f0, f1] = [front(0), front(LEG.top)];
  p.add('satin', WOOD.frame, profile([[f0 - LEG.deep, 0], [f0, 0], [f1, LEG.top], [f1 - LEG.deep, LEG.top]], x0, x1, 0.003));
  p.add('satin', WOOD.frame, profile([[-f0, 0], [-f0 + LEG.deep, 0], [-f1 + LEG.deep, LEG.top], [-f1, LEG.top]], x0, x1, 0.003));
}
p.add('satin', WOOD.board, span([-W, LEG.top, -front(LEG.top) - 0.004], [W, H, front(LEG.top) + 0.004], 0.003));
// The shelves: a board between the legs, a rail along the back and one down each side.
for (const y of SHELVES) {
  const z = front(y);
  p.add('satin', WOOD.board, span([-INNER, y - 0.02, -z], [INNER, y, z], 0.002));
  p.add('satin', WOOD.rail, span([-INNER, y, -z], [INNER, y + 0.11, -z + 0.014], 0.002));
  for (const side of [-1, 1]) p.add('satin', WOOD.rail, span([side * (INNER + 0.002), y - 0.05, -z + 0.035], [side * (W - 0.002), y, z - 0.035]));
}

// Bottom shelf: a hard case and a cardboard box.
{
  const y = SHELVES[0];
  p.add('satin', BLACK, box(0.3, 0.075, 0.24, 0.012).translate(-0.16, y + 0.0375, 0));
  p.add('satin', '#2b2b30', box(0.09, 0.012, 0.014, 0.003).translate(-0.16, y + 0.048, 0.124));
  for (const x of [-0.25, -0.07]) p.add('metal', '#b9bcc0', box(0.022, 0.02, 0.005).translate(x, y + 0.04, 0.1215));
  p.add('matte', '#b88d5c', box(0.24, 0.17, 0.22, 0.003), { at: place([0.19, y + 0.085, -0.01], 8) });
  p.add('satin', '#dccdaa', box(0.05, 0.0012, 0.221), { at: place([0.19, y + 0.1706, -0.01], 8) });
}

// Second shelf: two paddle cases, one on the other, and a tray of balls.
{
  const y = SHELVES[1];
  // A case from above: the round head of the paddle at the origin, its handle off to +x.
  const mouth = Math.asin(0.024 / 0.088);
  const outline = [[0.185, -0.024], [0.185, 0.024]];
  for (let i = 0; i <= 20; i++) {
    const a = mouth + (i / 20) * (Math.PI * 2 - 2 * mouth);
    outline.push([Math.cos(a) * 0.088, Math.sin(a) * 0.088]);
  }
  p.add('satin', BLACK, column(outline, 0, 0.036, 0.009, 2), { at: place([-0.2, y, 0], 20), crease: 50 });
  p.add('satin', '#202024', column(outline, 0, 0.036, 0.009, 2), { at: place([-0.185, y + 0.036, 0.012], -14), crease: 50 });
  p.add('satin', '#d6423a', box(0.05, 0.001, 0.018), { at: place([-0.185, y + 0.0725, 0.012], -14) }); // its label

  const tray = [0.2, y, 0];
  p.add('satin', '#2f6fb5', box(0.16, 0.008, 0.16).translate(tray[0], y + 0.004, 0));
  for (const [dx, dz, w, d] of [[0, 0.078, 0.16, 0.004], [0, -0.078, 0.16, 0.004], [0.078, 0, 0.004, 0.16], [-0.078, 0, 0.004, 0.16]]) {
    p.add('satin', '#2f6fb5', box(w, 0.03, d).translate(tray[0] + dx, y + 0.015, dz));
  }
  // The balls, heaped three layers high (40 mm, as they are).
  const rnd = random(5);
  const R = 0.02;
  [3, 2, 1].forEach((n, layer) => {
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < n; k++) {
        const jitter = () => (rnd() - 0.5) * 0.003;
        const at = [tray[0] + (i - (n - 1) / 2) * 0.0405 + jitter(), y + 0.008 + R + layer * R * Math.SQRT2, (k - (n - 1) / 2) * 0.0405 + jitter()];
        p.add('satin', rnd() < 0.22 ? '#f39a2b' : '#f4f2ec', new THREE.IcosahedronGeometry(R, 1).translate(...at), { crease: 60 });
      }
    }
  });
}

// Third shelf: a dartboard leaning back, a box with three darts standing in it, two more lying loose.
{
  const y = SHELVES[2];
  // The board, face on at the origin. Real proportions: the playing area is 170 mm out from the
  // bull, the triple ring at 99–107, the board itself 225.5.
  const k = 0.17 / 225.5;
  const lean = place([-0.15, y + 0.1722, -0.05], 0, -14);
  const face = (hex, geo, lift = 1) => p.add('matte', hex, geo.translate(0, 0, 0.0004 * lift), { at: lean });
  p.add('matte', '#151516', new THREE.CylinderGeometry(0.17, 0.17, 0.03, 40).rotateX(Math.PI / 2).translate(0, 0, -0.015), { at: lean });
  for (let i = 0; i < 20; i++) {
    const from = Math.PI / 2 - (i + 0.5) * (Math.PI / 10);
    const wedge = (r0, r1) => new THREE.RingGeometry(r0 * k, r1 * k, 2, 1, from, Math.PI / 10);
    const [single, ring] = i % 2 ? ['#e8dcbc', '#1f8a4c'] : ['#1c1c1d', '#c4222b'];
    face(single, wedge(15.9, 99));
    face(ring, wedge(99, 107));
    face(single, wedge(107, 162));
    face(ring, wedge(162, 170));
    // (Where the number goes, out on the black.)
    face('#e9e6dc', new THREE.RingGeometry(188 * k, 206 * k, 1, 1, from + Math.PI / 20 - 0.035, 0.07));
  }
  face('#1f8a4c', new THREE.RingGeometry(6.35 * k, 15.9 * k, 12, 1));
  face('#c4222b', new THREE.CircleGeometry(6.35 * k, 12));

  // A dart, point down at the origin: point, barrel, shaft and four flights.
  const dart = (flight, at) => {
    p.add('metal', '#c9ccd0', cyl(0.0012, 0.026, 5), { at, crease: 80 });
    p.add('metal', '#8d9096', cyl(0.0036, 0.05, 6).translate(0, 0.025, 0), { at, crease: 80 });
    p.add('satin', '#1b1b1c', cyl(0.0018, 0.04, 5).translate(0, 0.075, 0), { at, crease: 80 });
    for (const turn of [0, Math.PI / 2]) p.add('satin', flight, box(0.028, 0.034, 0.0008).rotateY(turn).translate(0, 0.123, 0), { at });
  };
  p.add('satin', '#e9a9c4', box(0.17, 0.05, 0.075, 0.003), { at: place([0.19, y + 0.025, 0.02], -6) });
  p.add('matte', '#1d1d1f', box(0.15, 0.004, 0.055), { at: place([0.19, y + 0.05, 0.02], -6) });
  [['#2f7fd6', -0.045], ['#39b36b', 0], ['#2f7fd6', 0.045]].forEach(([flight, dx], i) => dart(flight, place([0.19 + dx, y + 0.034, 0.02 + dx * 0.105], 20 * i, 0)));
  dart('#d6423a', place([0, y + 0.0005, 0.1], 80, 83.4));
  dart('#39b36b', place([0.1, y + 0.0005, 0.145], -95, 83.4));
}

// Fourth shelf: a bottle, and board games.
{
  const y = SHELVES[3];
  p.add('gloss', '#bfe0a8', lathe([[0.027, 0], [0.03, 0.006], [0.03, 0.11], [0.014, 0.145], [0.013, 0.155]], 10).translate(-0.285, y, 0), { crease: 60 });
  p.add('satin', '#f4f4f2', cyl(0.015, 0.018, 10).translate(-0.285, y + 0.153, 0), { crease: 50 });
  p.add('satin', '#2b3a8c', box(0.2, 0.04, 0.14, 0.003), { at: place([-0.11, y + 0.02, 0], 5) });
  p.add('satin', '#f0d23c', box(0.17, 0.075, 0.12, 0.003), { at: place([-0.115, y + 0.0775, 0], -4) });
  p.add('satin', '#d6423a', box(0.06, 0.022, 0.001).translate(0.03, 0, 0.0605), { at: place([-0.115, y + 0.0775, 0], -4) });
  p.add('satin', '#7cc7e8', box(0.26, 0.045, 0.19, 0.003), { at: place([0.17, y + 0.0225, 0], -7) });
  p.add('satin', '#e4533f', disc(0.035, 16).translate(0.17, y + 0.0456, 0));
}

// Top shelf: two more.
{
  const y = SHELVES[4];
  p.add('satin', '#eba04e', box(0.36, 0.05, 0.19, 0.003).translate(0, y + 0.025, 0));
  p.add('satin', '#f6ecd8', box(0.13, 0.022, 0.001).translate(-0.07, y + 0.025, 0.0955));
  p.add('satin', '#cf4d44', box(0.34, 0.055, 0.18, 0.003), { at: place([0.01, y + 0.0775, 0], 3) });
  p.add('satin', '#f6ecd8', box(0.11, 0.024, 0.001).translate(0.06, 0, 0.0905), { at: place([0.01, y + 0.0775, 0], 3) });
}

await p.save(OUT, { size: [0.75, 1.9, 0.45] });
