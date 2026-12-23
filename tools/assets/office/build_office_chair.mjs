/**
 * Builds the task chair at every desk (`office_chair_mesh.glb`): a black one with a mesh back, on
 * a five-spoke base with casters. 0.735 wide over the base, 0.694 deep, 1.05 to the top of the
 * back; the seat faces +Z and its cushion is 0.508 off the floor, which is where people sit.
 *
 * It's one finish, so one mesh: there are sixty of these on the floor.
 *
 * Usage (from the repo root): node tools/assets/office/build_office_chair.mjs [out.glb]
 */
import { THREE, box, column, extrude, hull, lathe, profile, prop, rod, roundRect, sheet } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/office_chair_mesh.glb';
const SIZE = [0.735, 1.05, 0.694];

const PLASTIC = '#151618';
const FABRIC = '#1b1c1e';
const MESH = '#42474a';
const PAD = '#1c1d20';
const STEEL = '#303236';
const WHEEL = '#0d0e0f';

const AXIS = 0.033; // the column stands this far in front of the middle of the footprint
const rad = THREE.MathUtils.degToRad;
/** A value read off a table of [at, value] rows, straight lines between them. */
function along(table, t) {
  const i = Math.max(1, table.findIndex(([at]) => at >= t) === -1 ? table.length - 1 : table.findIndex(([at]) => at >= t));
  const [[t0, a], [t1, b]] = [table[i - 1], table[i]];
  return a + ((b - a) * (t - t0)) / (t1 - t0);
}

const p = prop('office_chair_mesh', { matte: { roughness: 0.72 } });

// ---- The base: five spokes, a twin-wheel caster under the end of each. One spoke points
// straight back. A caster trails behind its pivot, and the way each has swung sets the footprint.
const REACH = 0.33; // from the column to a caster's pivot
const WHEEL_R = 0.03;
// [the spoke's angle round from straight back, the way its caster trails (0 = forwards), how far]
const SPOKES = [[0, 180, 0.02], [72, 90, 0.0237], [-72, -90, 0.0237], [144, 0, 0.017], [-144, 0, 0.017]];
for (const [angle, swing, trail] of SPOKES) {
  const [sx, sz] = [Math.sin(rad(angle)), -Math.cos(rad(angle))]; // the way the spoke points
  const [tx, tz] = [Math.sin(rad(swing)), Math.cos(rad(swing))]; // the way the caster trails
  const [px, pz] = [sx * REACH, AXIS + sz * REACH];
  // The spoke, deep at the hub and slim at the tip. Its top slopes down to the caster.
  const end = (r, top, w, h) => [[-1, 0], [1, 0], [1, -1], [-1, -1]].map(([side, down]) => [sx * r - sz * side * (w / 2), top + down * h, AXIS + sz * r + sx * side * (w / 2)]);
  p.add('matte', PLASTIC, hull([...end(0.03, 0.165, 0.056, 0.05), ...end(REACH + 0.016, 0.105, 0.036, 0.032)]));
  // The wheels (one drum, for the pair) and the hood over them.
  const turn = new THREE.Matrix4().makeRotationY(rad(swing));
  p.add('matte', WHEEL, new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.046, 8).rotateZ(Math.PI / 2).applyMatrix4(turn).translate(px + tx * trail, WHEEL_R, pz + tz * trail), { crease: 50 });
  p.add('matte', PLASTIC, box(0.026, 0.02, 0.054, 0.004).applyMatrix4(turn).translate(px + tx * (trail / 2 + 0.004), 0.063, pz + tz * (trail / 2 + 0.004)));
}
// The hub, the column's sleeve, and the gas lift coming out of the top of it.
p.add('matte', PLASTIC, lathe([[0, 0.1], [0.052, 0.1], [0.052, 0.15], [0.034, 0.172], [0.029, 0.3], [0, 0.3]], 10).translate(0, 0, AXIS), { crease: 50 });
p.add('matte', STEEL, lathe([[0, 0.29], [0.021, 0.29], [0.021, 0.37], [0, 0.37]], 8).translate(0, 0, AXIS), { crease: 50 });

// ---- Under the seat: the tilt mechanism and its lever.
p.add('matte', PLASTIC, box(0.17, 0.05, 0.2, 0.008).translate(0, 0.375, AXIS + 0.02));
p.add('matte', PLASTIC, rod([-0.07, 0.372, AXIS + 0.06], [-0.262, 0.366, AXIS + 0.075], 0.007, 5), { crease: 80 });
p.add('matte', PLASTIC, box(0.04, 0.012, 0.03, 0.003).translate(-0.268, 0.366, AXIS + 0.076));

// ---- The seat: a hard pan, and the cushion on it (rounder at the front, under the knees).
const SEAT = { top: 0.508, half: 0.255, back: -0.17, front: 0.322 };
p.add('matte', PLASTIC, column(roundRect(-SEAT.half + 0.01, SEAT.back + 0.01, SEAT.half - 0.01, SEAT.front - 0.022, 0.07, 2), 0.405, 0.45, 0.012));
p.add('matte', FABRIC, column(roundRect(-SEAT.half, SEAT.back, SEAT.half, SEAT.front, [0.06, 0.06, 0.09, 0.09], 3), 0.43, SEAT.top, 0.028, 3));

// ---- The arms: a post up from under the seat each side, a pad on top.
for (const side of [-1, 1]) {
  const post = [[0.2, 0.4], [0.28, 0.4], [0.295, 0.415], [0.295, 0.655], [0.268, 0.655], [0.268, 0.435], [0.2, 0.435]];
  p.add('matte', PLASTIC, extrude(post.map(([x, y]) => [side * x, y]), 0.02, 0.08));
  const [x0, x1] = [side * 0.265, side * 0.328].sort((a, b) => a - b);
  p.add('matte', PAD, column(roundRect(x0, -0.03, x1, 0.227, 0.02, 1), 0.652, 0.684, 0.008));
}

// ---- The back: a frame that leans back and wraps round you, mesh stretched across it, and
// the Y-shaped brace behind the mesh that shows through it.
// (wrap: how far forward the edges come, 0.243 out from the middle. corners: how round, bottom and top.)
const BACK = { bottom: 0.53, top: 1.044, wrap: 0.05, frame: 0.026, corners: [0.05, 0.08] };
// [height, where the front of the back is, in the middle]
const LEAN = [[0.5, -0.155], [0.55, -0.142], [0.6, -0.134], [0.7, -0.135], [0.8, -0.158], [0.9, -0.187], [1, -0.214], [1.1, -0.246]];
// [how far up the back (0 to 1), how wide it is there]
// The aisle frame shows a narrower waist below the shoulder of the back.
const WIDTH = [[0,.44],[.20,.449],[.46,.415],[.73,.473],[.90,.488],[1,.46]];
const TALL = BACK.top - BACK.bottom;
/** How much narrower a round corner of radius `r` makes the back, `d` from its top or bottom edge. */
const round = (r, d) => (d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0);
/** A point on the back: `u` across it and `v` up it (0 to 1), `behind` its middle surface. */
function back(u, v, behind = 0) {
  const across=2*u-1;
  const dip=.019*Math.max(0,(v-.76)/.24)*(1-across*across);
  const y=BACK.bottom+v*TALL-dip;
  const half = along(WIDTH, v) / 2 - round(BACK.corners[0], v * TALL) - round(BACK.corners[1], (1 - v) * TALL);
  const x = (2 * u - 1) * half;
  return [x, y, along(LEAN, y) - BACK.frame / 2 + BACK.wrap * (x / 0.243) ** 2 - behind];
}
/** A piece of the back between two corners in (u, v). */
function patch([u0, v0], [u1, v1], cols, rows, thick, behind = 0) {
  return sheet((u, v) => back(u0 + u * (u1 - u0), v0 + v * (v1 - v0), behind), cols, rows, thick);
}
// Rounded rim, slight central dip and a shallow bow in the lumbar brace
// follow the raised-desk chair in the 0:43 walkthrough frame.
const low=.065, high=.944, edge=.048;
p.add('matte',MESH,patch([edge*.85,low*.8],[1-edge*.85,high+.012],9,10,.004));
p.add('matte',PLASTIC,patch([0,0],[1,low],8,3,BACK.frame));
p.add('matte',PLASTIC,patch([0,high],[1,1],10,3,BACK.frame));
for(const u of [0,1-edge])
  p.add('matte',PLASTIC,patch([u,low],[u+edge,high],1,12,BACK.frame));
const braceDepth=.013;
p.add('matte',PLASTIC,sheet((s,t)=>{
  const half=.055+.040*Math.pow(t,2);
  return back(.5+(2*s-1)*half,.045+.48*t,braceDepth);
},2,5,.014));
for(const side of [-1,1]){
  const arm=(s,t)=>back(.5+side*(.060+.406*s),.50+.165*s**1.7+(t-.5)*(.047-.015*s),braceDepth);
  p.add('matte',PLASTIC,sheet(arm,7,1,.016));
}
// The spine that carries the back: out from the mechanism, and up behind the cushion to the brace.
p.add('matte', PLASTIC, profile([[-0.05, 0.36], [-0.19, 0.36], [-0.228, 0.39], [-0.187, 0.64], [-0.152, 0.64], [-0.192, 0.41], [-0.05, 0.4]], -0.035, 0.035));

await p.save(OUT, { size: SIZE });
